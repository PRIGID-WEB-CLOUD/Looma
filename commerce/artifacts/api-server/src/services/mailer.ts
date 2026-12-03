import { db, appSettingsTable, storesTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { buildTenantUrl } from "@workspace/tenant-routing";
import fs from "fs";
import path from "path";
import { decryptCredential, isEncryptedCredential } from "./credentialVault";
import { getFirestoreServiceAuth } from "./firestoreSyncWorker";
import { normalizeEmail } from "../lib/notifications";
import { isCloudflareWorkerRuntime } from "../lib/runtime";
import { sendViaSmtpTransport } from "./smtpTransport";

type Email = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  storeId?: string;
};

export interface SendEmailResult {
  ok: boolean;
  channel: "smtp" | "firestore" | "none";
  to: string;
  queued?: boolean;
  messageId?: string;
  docPath?: string;
  deliveryState?: string;
  error?: string;
}

// Load Firebase Config for Firestore REST API fallback metadata (Node.js only)
let firebaseConfig: any = null;

if (!isCloudflareWorkerRuntime()) {
  try {
    const possiblePaths = [
      path.resolve(process.cwd(), "../../firebase-applet-config.json"),
      path.resolve(process.cwd(), "firebase-applet-config.json"),
      path.resolve(process.cwd(), "../firebase-applet-config.json"),
      "/firebase-applet-config.json"
    ];

    for (const configPath of possiblePaths) {
      if (fs.existsSync(configPath)) {
        firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));
        break;
      }
    }

    if (firebaseConfig) {
      console.log("[Email Service] Loaded Firebase configuration for Firestore REST API on backend.");
    } else {
      console.warn("[Email Service] No firebase-applet-config.json found; relying on SMTP or env Firebase credentials.");
    }
  } catch (e) {
    console.error("[Email Service] Failed to read Firebase config:", e);
  }
}

export async function getSmtpConfig(storeId?: string) {
  try {
    const rows = storeId
      ? await db.select().from(appSettingsTable).where(eq(appSettingsTable.storeId, storeId))
      : [];
    const settings = Object.fromEntries(rows.map((row) => [row.key, row.value]));

    const host = settings.smtp_host || process.env.SMTP_HOST || "";
    const port = Number(settings.smtp_port || process.env.SMTP_PORT || 587);
    const user = settings.smtp_user || process.env.SMTP_USER || "";
    let pass = settings.smtp_pass || process.env.SMTP_PASS || "";
    const secure = settings.smtp_secure !== undefined
      ? settings.smtp_secure === "true" || port === 465
      : process.env.SMTP_SECURE === "true" || port === 465;

    if (pass && isEncryptedCredential(pass)) {
      try { pass = decryptCredential(pass); } catch {}
    }

    const isConfigured = Boolean(host && user && pass);
    return { host, port, user, pass, secure, isConfigured };
  } catch {
    return { host: "", port: 587, user: "", pass: "", secure: false, isConfigured: false };
  }
}

async function verifyFirestoreMailDocStatus(
  docName: string,
  headers: Record<string, string>,
  apiKey?: string
): Promise<{ state: string; error?: string }> {
  const qs = !headers.Authorization && apiKey ? `?key=${encodeURIComponent(apiKey)}` : "";
  const docUrl = `https://firestore.googleapis.com/v1/${docName}${qs}`;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
    try {
      const checkRes = await fetch(docUrl, {
        method: "GET",
        headers,
        signal: AbortSignal.timeout(3000),
      });
      if (!checkRes.ok) {
        return { state: "PENDING" };
      }
      const docJson = (await checkRes.json()) as any;
      const deliveryFields = docJson?.fields?.delivery?.mapValue?.fields;
      const state = String(deliveryFields?.state?.stringValue || "PENDING").toUpperCase();
      const errMsg = deliveryFields?.error?.stringValue;
      if (state === "SUCCESS" || state === "ERROR") {
        return { state, error: errMsg };
      }
    } catch {
      // Transient check failure while extension processes asynchronously
    }
  }
  return { state: "PENDING" };
}

export async function sendEmail(email: Email): Promise<SendEmailResult> {
  const storeId = email.storeId || "";
  const normalizedTo = normalizeEmail(email.to);
  if (!normalizedTo) {
    const error = `Invalid recipient email address: "${email.to}"`;
    console.error(`[Email Service] [Store: ${storeId}] Rejected invalid recipient: ${email.to}`);
    return { ok: false, channel: "none", to: String(email.to || ""), error };
  }

  const fromAddress = storeId ? await getConfiguredSender(storeId) : "noreply@prigidcommerce.com";
  const smtp = await getSmtpConfig(storeId || undefined);
  const brand = (storeId ? await loadBrandingCache(storeId) : null) || getBranding(storeId || undefined);
  let smtpFailureReason = "";

  if (smtp.isConfigured || (isCloudflareWorkerRuntime() && Boolean(process.env.RESEND_API_KEY))) {
    try {
      const info = await sendViaSmtpTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        user: smtp.user,
        pass: smtp.pass,
        from: `"${brand.store_name}" <${fromAddress}>`,
        to: normalizedTo,
        subject: email.subject,
        text: email.text,
        html: email.html || email.text,
      });

      if (!info.ok) {
        smtpFailureReason = info.error || "Email transport failed.";
        console.error(`[Email Service SMTP] [Store: ${storeId}] ${smtpFailureReason}`);
      } else {
        console.log(
          `[Email Service SMTP] Successfully dispatched email for ${storeId} via SMTP/HTTP (${smtp.host || "resend"}) to: ${normalizedTo} (messageId=${info.messageId || "n/a"})`
        );
        return {
          ok: true,
          channel: "smtp",
          to: normalizedTo,
          queued: false,
          messageId: info.messageId,
          deliveryState: "SENT",
        };
      }
    } catch (smtpErr: any) {
      smtpFailureReason = smtpErr?.message || String(smtpErr);
      console.error(`[Email Service SMTP Error] Failed sending for ${storeId} via SMTP:`, smtpFailureReason);
    }
  }

  const fsAuth = await getFirestoreServiceAuth();
  const projectId = fsAuth.projectId || firebaseConfig?.projectId || "";
  const databaseId = fsAuth.databaseId || firebaseConfig?.firestoreDatabaseId || "(default)";
  const apiKey = process.env.FIREBASE_API_KEY || firebaseConfig?.apiKey || "";

  if (projectId && (fsAuth.accessToken || apiKey)) {
    try {
      const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        projectId
      )}/databases/${encodeURIComponent(databaseId)}/documents/mail`;
      const url = fsAuth.accessToken ? baseUrl : `${baseUrl}?key=${encodeURIComponent(apiKey)}`;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(fsAuth.accessToken ? { Authorization: `Bearer ${fsAuth.accessToken}` } : {}),
      };

      const payload = {
        fields: {
          to: { stringValue: normalizedTo },
          from: { stringValue: `"${brand.store_name}" <${fromAddress}>` },
          storeId: { stringValue: storeId },
          message: {
            mapValue: {
              fields: {
                subject: { stringValue: email.subject },
                text: { stringValue: email.text },
                ...(email.html ? { html: { stringValue: email.html } } : {})
              }
            }
          },
          delivery: {
            mapValue: {
              fields: {
                startTime: { timestampValue: new Date().toISOString() },
                state: { stringValue: "PENDING" }
              }
            }
          }
        }
      };

      const response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(6000),
      });

      if (!response.ok) {
        const errText = await response.text();
        const errMsg = `Firestore /mail write failed (HTTP ${response.status}): ${errText}`;
        console.error(`[Email Service REST] [Store: ${storeId}] ${errMsg}`);
        return {
          ok: false,
          channel: "firestore",
          to: normalizedTo,
          error: errMsg,
        };
      }

      const resData = (await response.json()) as any;
      const docName = String(resData.name || "");
      const status = docName
        ? await verifyFirestoreMailDocStatus(docName, headers, apiKey)
        : { state: "PENDING" };

      if (status.state === "ERROR") {
        const errMsg = status.error || "Firestore Trigger Email extension reported delivery ERROR.";
        console.error(`[Email Service REST] [Store: ${storeId}] Mail doc ${docName} failed delivery: ${errMsg}`);
        return {
          ok: false,
          channel: "firestore",
          to: normalizedTo,
          docPath: docName,
          deliveryState: "ERROR",
          error: errMsg,
        };
      }

      console.log(
        `[Email Service REST] Created Firestore mail document for ${storeId}: "${docName}" (to=${normalizedTo}, state=${status.state})`
      );
      return {
        ok: true,
        channel: "firestore",
        to: normalizedTo,
        queued: status.state !== "SUCCESS",
        docPath: docName,
        deliveryState: status.state,
      };
    } catch (error: any) {
      const errMsg = error?.message || String(error);
      console.error(`[Email Service REST] Failed to write email for ${storeId} document to Firestore collection:`, errMsg);
      return {
        ok: false,
        channel: "firestore",
        to: normalizedTo,
        error: smtpFailureReason ? `${smtpFailureReason}; Firestore fallback failed: ${errMsg}` : errMsg,
      };
    }
  }

  const unconfiguredMsg = smtpFailureReason
    ? `SMTP delivery failed (${smtpFailureReason}) and Firebase Firestore mail queue is not configured.`
    : "No live email delivery provider is configured. Configure SMTP settings in Settings -> Email or FIREBASE_SERVICE_ACCOUNT_JSON on the backend.";
  console.warn(`[Email Service] [Store: ${storeId}] Delivery skipped/failed for ${normalizedTo}: ${unconfiguredMsg}`);
  return {
    ok: false,
    channel: "none",
    to: normalizedTo,
    error: unconfiguredMsg,
  };
}

export async function getConfiguredSender(storeId: string): Promise<string> {
  const rows = await db
    .select({ key: appSettingsTable.key, value: appSettingsTable.value })
    .from(appSettingsTable)
    .where(eq(appSettingsTable.storeId, storeId));
  const settings = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const candidate = normalizeEmail(settings.sender_email) || normalizeEmail(settings.store_email);
  if (candidate) return candidate;

  const [store] = await db.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1);
  if (store?.slug) return `noreply@${store.slug}.prigidcommerce.com`;
  return "noreply@prigidcommerce.com";
}

export async function getStoreUrl(storeId: string): Promise<string> {
  try {
    // 1. Check storesTable for custom domain or slug
    const [store] = await db.select()
      .from(storesTable)
      .where(eq(storesTable.id, storeId))
      .limit(1);

    if (store) {
      return buildTenantUrl({
        slug: store.slug,
        customDomain: store.customDomain,
        path: "/",
      });
    }
  } catch (error) {
    console.error(`[Store URL Resolution] Failed to lookup store ${storeId}:`, error);
  }

  // 2. Fallback to settings table
  const [row] = await db.select({ value: appSettingsTable.value })
    .from(appSettingsTable)
    .where(and(eq(appSettingsTable.key, "store_url"), eq(appSettingsTable.storeId, storeId)))
    .limit(1);

  // 3. Fallback to general environment variables
  const raw = row?.value || process.env.PUBLIC_APP_URL || process.env.APP_URL || "https://prigidcommerce.com";
  const appUrl = raw.split(",")[0].trim().replace(/\/$/, "");
  return /^https?:\/\//i.test(appUrl) ? appUrl : `https://${appUrl}`;
}

// ── Unified Multi-Tenant System Template Engine ──────────────────────────────

let cachedBranding: Record<string, any> = {};

const NEUTRAL_BRANDING = {
  store_name: "Boutique",
  brand_primary_color: "#006c49",
  brand_logo_url: "",
  brand_typography: "Georgia, serif",
  brand_tagline: "Private Client & Curated Commerce",
  brand_valet_instructions: "Complimentary arrival service is available at our main entrance.",
  brand_hospitality_notes: "Personalized private client consultation available upon arrival.",
};

export async function loadBrandingCache(storeId?: string): Promise<any> {
  if (!storeId) return null;
  try {
    const [[store], rows] = await Promise.all([
      db.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1),
      db.select().from(appSettingsTable).where(eq(appSettingsTable.storeId, storeId)),
    ]);
    const s = Object.fromEntries(rows.map((row) => [row.key, row.value]));
    cachedBranding[storeId] = {
      store_name: s.store_name || store?.name || "Boutique",
      brand_primary_color: s.brand_primary_color || "#006c49",
      brand_logo_url: s.brand_logo_url || "",
      brand_typography: s.brand_typography || "Georgia, serif",
      brand_tagline: s.brand_tagline || NEUTRAL_BRANDING.brand_tagline,
      brand_valet_instructions: s.brand_valet_instructions || NEUTRAL_BRANDING.brand_valet_instructions,
      brand_hospitality_notes: s.brand_hospitality_notes || NEUTRAL_BRANDING.brand_hospitality_notes,
    };
  } catch (error) {
    cachedBranding[storeId] = { ...NEUTRAL_BRANDING };
  }
  return cachedBranding[storeId];
}

export function getBranding(storeId?: string): any {
  if (!storeId || !cachedBranding[storeId]) {
    return { ...NEUTRAL_BRANDING };
  }
  return cachedBranding[storeId];
}

export function renderSystemEmail(options: {
  title: string;
  preheader?: string;
  badge?: string;
  contentHtml: string;
  actionButton?: { text: string; url: string };
  footerNotice?: string;
  storeId?: string;
  storeName?: string;
}): string {
  const brand = getBranding(options.storeId);
  const storeName = options.storeName || brand.store_name;
  const primaryColor = brand.brand_primary_color;
  const logoUrl = brand.brand_logo_url;
  const typography = brand.brand_typography;

  const badgeHtml = options.badge
    ? `<div style="display:inline-block; padding:4px 12px; background:#F1F5F9; border:1px solid #CBD5E1; border-radius:100px; font-size:10px; font-weight:700; letter-spacing:1.5px; color:#475569; text-transform:uppercase; margin-bottom:16px;">${options.badge}</div>`
    : "";

  const buttonHtml = options.actionButton
    ? `<div style="margin-top:28px; text-align:center;">
        <a href="${options.actionButton.url}" target="_blank" style="display:inline-block; padding:14px 28px; background:${primaryColor}; color:#FFFFFF; text-decoration:none; font-size:11px; font-weight:700; letter-spacing:2px; text-transform:uppercase; border-radius:8px; box-shadow:0 4px 12px rgba(15,23,42,0.15); border:1px solid ${primaryColor};">
          ${options.actionButton.text}
        </a>
       </div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${options.title}</title>
</head>
<body style="margin:0; padding:0; background-color:#F8FAFC; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#334155; -webkit-font-smoothing:antialiased;">
  ${options.preheader ? `<div style="display:none; font-size:1px; color:#F8FAFC; line-height:1px; max-height:0px; max-width:0px; opacity:0; overflow:hidden;">${options.preheader}</div>` : ""}
  
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#F8FAFC; padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width:580px; background-color:#FFFFFF; border-radius:16px; border:1px solid #E2E8F0; box-shadow:0 10px 25px -5px rgba(15,23,42,0.05); overflow:hidden;">
          
          <!-- Header Bar -->
          <tr>
            <td align="center" style="background-color:${primaryColor}; padding:28px 24px; border-bottom:3px solid #C5A880;">
              ${logoUrl 
                ? `<img src="${logoUrl}" alt="${storeName}" style="max-height:48px; object-fit:contain; border:0; display:block;" />`
                : `<span style="font-family:${typography}; font-size:20px; font-weight:700; letter-spacing:4px; color:#FFFFFF; text-transform:uppercase; text-decoration:none; display:block;">
                    ${storeName}
                  </span>`
              }
              <span style="font-size:9px; font-weight:600; letter-spacing:3px; color:#C5A880; text-transform:uppercase; display:block; margin-top:4px;">
                ${String(brand.brand_tagline || "PRIVATE CLIENT SERVICES").toUpperCase()}
              </span>
            </td>
          </tr>

          <!-- Main Content Body -->
          <tr>
            <td style="padding:36px 32px;">
              ${badgeHtml}
              <h1 style="font-family:${typography}; font-size:22px; font-weight:600; color:#0F172A; margin:0 0 16px 0; line-height:1.3;">
                ${options.title}
              </h1>
              
              <div style="font-size:14px; line-height:1.6; color:#475569;">
                ${options.contentHtml}
              </div>

              ${buttonHtml}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="background-color:#F8FAFC; padding:20px 24px; border-top:1px solid #E2E8F0; font-size:11px; color:#94A3B8; line-height:1.5;">
              <p style="margin:0 0 6px 0; font-weight:600; color:#64748B;">${storeName.toUpperCase()} CONCIERGE SERVICES</p>
              <p style="margin:0;">${options.footerNotice || `This is an official system notification regarding your ${storeName} account.`}</p>
              <p style="margin:8px 0 0 0; font-size:10px; color:#CBD5E1;">© ${new Date().getFullYear()} ${storeName}. All rights reserved.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ── Notification Builders ────────────────────────────────────────────────────

export function buildOtpEmail(options: { code: string; expiresMinutes?: number; storeId?: string; storeName?: string }): { subject: string; text: string; html: string } {
  const storeName = options.storeName || getBranding(options.storeId).store_name;
  const code = options.code;
  const mins = options.expiresMinutes ?? 10;
  const subject = `Your ${storeName} seller sign-in code`;
  const text = `Your ${storeName} seller sign-in code is ${code}. It expires in ${mins} minutes.`;
  const html = renderSystemEmail({
    title: "Executive Sign-In Verification",
    badge: "2FA SECURITY CODE",
    preheader: `Your sign-in verification code is ${code}`,
    storeId: options.storeId,
    storeName,
    contentHtml: `
      <p style="margin-top:0;">Please enter the single-use verification code below to authorize your access to the ${storeName} Executive Dashboard:</p>
      <div style="text-align:center; margin:24px 0; background-color:#F8FAFC; border:2px dashed #CBD5E1; border-radius:12px; padding:20px;">
        <span style="font-family:Monaco, Consolas, 'Courier New', monospace; font-size:32px; font-weight:800; letter-spacing:10px; color:#0F172A; display:inline-block;">${code}</span>
      </div>
      <p style="margin-bottom:0; font-size:12px; color:#64748B;">This code is valid for <strong>${mins} minutes</strong>. If you did not request this verification code, please ignore this email or contact security.</p>
    `,
  });
  return { subject, text, html };
}

export function buildPasswordResetEmail(options: { name?: string; resetUrl: string; expiresMinutes?: number; storeId?: string; storeName?: string }): { subject: string; text: string; html: string } {
  const storeName = options.storeName || getBranding(options.storeId).store_name;
  const greeting = options.name ? `Dear ${options.name},` : "Hello,";
  const mins = options.expiresMinutes ?? 60;
  const subject = `Reset your ${storeName} password`;
  const text = `Reset your ${storeName} password using this link: ${options.resetUrl}. This link expires in ${mins} minutes.`;
  const html = renderSystemEmail({
    title: "Password Reset Request",
    badge: "ACCOUNT SECURITY",
    preheader: `Instructions to reset your ${storeName} password`,
    storeId: options.storeId,
    storeName,
    contentHtml: `
      <p style="margin-top:0;">${greeting}</p>
      <p>We received a request to reset the password associated with your ${storeName} account.</p>
      <p>Click the button below to specify your new password. For security, this link will expire in <strong>${mins} minutes</strong>.</p>
    `,
    actionButton: { text: "Reset Password", url: options.resetUrl },
    footerNotice: "If you did not request a password reset, your account is safe and no further action is required.",
  });
  return { subject, text, html };
}

export function buildWelcomeEmail(options: { name?: string; email: string; storeUrl: string; storeId?: string; storeName?: string }): { subject: string; text: string; html: string } {
  const storeName = options.storeName || getBranding(options.storeId).store_name;
  const greeting = options.name ? `Dear ${options.name}` : "Valued Member";
  const subject = `Welcome to ${storeName}`;
  const text = `Welcome to ${storeName}, ${options.name || options.email}! Your private account is active. Explore our collections at ${options.storeUrl}.`;
  const html = renderSystemEmail({
    title: "Welcome to the Private Client Club",
    badge: "MEMBERSHIP CONFIRMED",
    preheader: `Your ${storeName} account has been activated`,
    storeId: options.storeId,
    storeName,
    contentHtml: `
      <p style="margin-top:0;">${greeting},</p>
      <p>Thank you for joining ${storeName}. Your private client account has been created successfully.</p>
      <p>As a member, you will enjoy seamless checkout, order tracking, wishlist synchronization, and exclusive early access to seasonal lookbooks.</p>
    `,
    actionButton: { text: "Explore Collections", url: options.storeUrl },
  });
  return { subject, text, html };
}

export function buildOrderConfirmationEmail(options: {
  orderId: string;
  customerName: string;
  items: Array<{ name: string; qty: number; price: number }>;
  total: number;
  storeUrl: string;
  storeId?: string;
  storeName?: string;
  currency?: string;
  paymentMethod?: string;
  paymentReference?: string;
}): { subject: string; text: string; html: string } {
  const storeName = options.storeName || getBranding(options.storeId).store_name;
  const currency = (options.currency || "USD").toUpperCase();
  const isOffline = options.paymentMethod === "cod" || options.paymentMethod === "wallet";
  const paymentIntro = isOffline
    ? options.paymentMethod === "cod"
      ? "Your Cash on Delivery order has been recorded and sent to the seller for confirmation. Payment will be collected upon delivery."
      : "Your Direct Invoice order has been recorded. The seller will confirm payment and shipping details shortly."
    : "We have received your payment and are currently preparing your items.";
  const totalLabel = isOffline ? "Amount Due:" : "Total Paid:";
  const refHtml = options.paymentReference
    ? `<p style="font-size:12px; color:#64748B; margin-top:4px;">Payment Reference: <strong style="font-family:monospace; color:#0F172A;">${options.paymentReference}</strong></p>`
    : "";

  const subject = `${storeName} Order Confirmation #${options.orderId.slice(0, 8).toUpperCase()}`;
  const text = `Dear ${options.customerName}, thank you for your order #${options.orderId} totaling ${currency} ${options.total.toLocaleString()}. ${paymentIntro}`;

  const itemsHtml = options.items.map(item => `
    <tr>
      <td style="padding:10px 0; border-bottom:1px solid #F1F5F9; font-size:13px; color:#1E293B; font-weight:600;">${item.name}</td>
      <td style="padding:10px 0; border-bottom:1px solid #F1F5F9; font-size:13px; color:#64748B; text-align:center;">x${item.qty}</td>
      <td style="padding:10px 0; border-bottom:1px solid #F1F5F9; font-size:13px; color:#0F172A; font-weight:700; text-align:right;">${currency} ${(item.price * item.qty).toLocaleString()}</td>
    </tr>
  `).join("");

  const html = renderSystemEmail({
    title: `Order Confirmation #${options.orderId.slice(0, 8).toUpperCase()}`,
    badge: isOffline ? "ORDER RECEIVED" : "ORDER CONFIRMED",
    preheader: `Thank you for your order of ${currency} ${options.total.toLocaleString()}`,
    storeId: options.storeId,
    storeName,
    contentHtml: `
      <p style="margin-top:0;">Dear ${options.customerName},</p>
      <p>Thank you for your order with ${storeName}. ${paymentIntro}</p>
      ${refHtml}
      
      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin:20px 0; border-collapse:collapse;">
        <thead>
          <tr style="border-bottom:2px solid #E2E8F0;">
            <th align="left" style="padding:8px 0; font-size:10px; font-weight:700; letter-spacing:1px; text-transform:uppercase; color:#64748B;">Item</th>
            <th align="center" style="padding:8px 0; font-size:10px; font-weight:700; letter-spacing:1px; text-transform:uppercase; color:#64748B;">Qty</th>
            <th align="right" style="padding:8px 0; font-size:10px; font-weight:700; letter-spacing:1px; text-transform:uppercase; color:#64748B;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="2" align="right" style="padding:12px 0; font-size:14px; font-weight:700; color:#0F172A;">${totalLabel}</td>
            <td align="right" style="padding:12px 0; font-size:16px; font-weight:800; color:#0F172A;">${currency} ${options.total.toLocaleString()}</td>
          </tr>
        </tfoot>
      </table>
    `,
    actionButton: { text: "View Order History", url: `${options.storeUrl}/marketplace` },
  });

  return { subject, text, html };
}

export function buildOrderStatusUpdateEmail(options: {
  orderId: string;
  customerName: string;
  status: string;
  storeUrl: string;
  storeId?: string;
  storeName?: string;
}): { subject: string; text: string; html: string } {
  const storeName = options.storeName || getBranding(options.storeId).store_name;
  const subject = `Update on ${storeName} Order #${options.orderId.slice(0, 8).toUpperCase()}`;
  const text = `Dear ${options.customerName}, your order #${options.orderId} status has been updated to: ${options.status}.`;
  
  const html = renderSystemEmail({
    title: `Order Status: ${options.status}`,
    badge: "ORDER UPDATE",
    preheader: `Your order #${options.orderId} status is now ${options.status}`,
    storeId: options.storeId,
    storeName,
    contentHtml: `
      <p style="margin-top:0;">Dear ${options.customerName},</p>
      <p>We are writing to update you on the progress of your order <strong>#${options.orderId.slice(0, 8).toUpperCase()}</strong>.</p>
      
      <div style="text-align:center; margin:24px 0; background-color:#F8FAFC; border:1px solid #CBD5E1; border-radius:12px; padding:16px;">
        <span style="font-size:11px; font-weight:700; letter-spacing:2px; text-transform:uppercase; color:#64748B; display:block; margin-bottom:4px;">Current Status</span>
        <span style="font-size:20px; font-weight:800; color:#0F172A; text-transform:uppercase;">${options.status}</span>
      </div>

      <p>You can review your complete order details anytime in your account portal.</p>
    `,
    actionButton: { text: "Track Order Status", url: `${options.storeUrl}/marketplace` },
  });

  return { subject, text, html };
}

export function buildOrderRefundEmail(options: {
  orderId: string;
  customerName: string;
  refundAmountCents: number;
  currency: string;
  reason?: string;
  isPartial?: boolean;
  refundReference?: string;
  storeUrl: string;
  storeId?: string;
  storeName?: string;
}): { subject: string; text: string; html: string } {
  const storeName = options.storeName || getBranding(options.storeId).store_name;
  const currency = (options.currency || "USD").toUpperCase();
  const formattedAmount = `${currency} ${(options.refundAmountCents / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const kindLabel = options.isPartial ? "Partial Refund" : "Full Refund";
  const subject = `${storeName} ${kindLabel} Issued — Order #${options.orderId.slice(0, 8).toUpperCase()}`;
  const text = `Dear ${options.customerName}, a ${kindLabel.toLowerCase()} of ${formattedAmount} has been issued for your order #${options.orderId}.${options.reason ? ` Reason: ${options.reason}.` : ""} Funds typically appear back on your original payment method within 3–10 business days.`;

  const html = renderSystemEmail({
    title: `${kindLabel} Processed`,
    badge: "REFUND ISSUED",
    preheader: `${formattedAmount} refunded for order #${options.orderId.slice(0, 8).toUpperCase()}`,
    storeId: options.storeId,
    storeName,
    contentHtml: `
      <p style="margin-top:0;">Dear ${options.customerName},</p>
      <p>A <strong>${kindLabel.toLowerCase()}</strong> has been processed for your order <strong>#${options.orderId.slice(0, 8).toUpperCase()}</strong> with ${storeName}.</p>
      <div style="text-align:center; margin:20px 0; background-color:#F8FAFC; border:1px solid #CBD5E1; border-radius:12px; padding:16px;">
        <span style="font-size:11px; font-weight:700; letter-spacing:2px; text-transform:uppercase; color:#64748B; display:block; margin-bottom:4px;">Refund Amount</span>
        <span style="font-size:22px; font-weight:800; color:#0F172A;">${formattedAmount}</span>
        ${options.refundReference ? `<span style="display:block; margin-top:6px; font-size:11px; font-family:monospace; color:#64748B;">Ref: ${options.refundReference}</span>` : ""}
      </div>
      ${options.reason ? `<p><strong>Reason:</strong> ${options.reason}</p>` : ""}
      <p>Depending on your card issuer or payment provider, funds typically settle back to your original payment method within 3–10 business days.</p>
    `,
    actionButton: { text: "View Orders", url: `${options.storeUrl}/marketplace` },
  });

  return { subject, text, html };
}

export function buildLowStockAlertEmail(options: {
  products: Array<{ name: string; stock: number }>;
  threshold: number;
  adminUrl: string;
  storeId?: string;
  storeName?: string;
}): { subject: string; text: string; html: string } {
  const storeName = options.storeName || getBranding(options.storeId).store_name;
  const count = options.products.length;
  const subject = `[${storeName}] INVENTORY ALERT: ${count} item(s) below threshold (${options.threshold})`;
  const text = `Attention: ${count} product(s) in ${storeName} have fallen to or below ${options.threshold} units in stock.`;

  const rowsHtml = options.products.map(p => `
    <tr>
      <td style="padding:10px 0; border-bottom:1px solid #F1F5F9; font-size:13px; color:#0F172A; font-weight:600;">${p.name}</td>
      <td style="padding:10px 0; border-bottom:1px solid #F1F5F9; font-size:13px; color:#DC2626; font-weight:800; text-align:right;">${p.stock} left</td>
    </tr>
  `).join("");

  const html = renderSystemEmail({
    title: "Low Inventory Warning",
    badge: "ADMIN INVENTORY ALERT",
    preheader: `Alert: ${count} product(s) below ${options.threshold} units`,
    storeId: options.storeId,
    storeName,
    contentHtml: `
      <p style="margin-top:0;">Attention Inventory Manager,</p>
      <p>The following active product(s) in <strong>${storeName}</strong> have reached or fallen below your configured threshold of <strong>${options.threshold} units</strong>:</p>

      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin:20px 0; border-collapse:collapse;">
        <thead>
          <tr style="border-bottom:2px solid #E2E8F0;">
            <th align="left" style="padding:8px 0; font-size:10px; font-weight:700; letter-spacing:1px; text-transform:uppercase; color:#64748B;">Product Name</th>
            <th align="right" style="padding:8px 0; font-size:10px; font-weight:700; letter-spacing:1px; text-transform:uppercase; color:#64748B;">Current Stock</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    `,
    actionButton: { text: "Manage Inventory", url: `${options.adminUrl}/seller/products` },
  });

  return { subject, text, html };
}

export function buildNewsletterWelcomeEmail(options: { email: string; storeUrl: string; storeId?: string; storeName?: string }): { subject: string; text: string; html: string } {
  const storeName = options.storeName || getBranding(options.storeId).store_name;
  const subject = `Welcome to ${storeName} Insiders`;
  const text = `Thank you for subscribing to ${storeName} updates! Visit ${options.storeUrl} to explore new arrivals.`;

  const html = renderSystemEmail({
    title: `Welcome to ${storeName} Insiders`,
    badge: "NEWSLETTER SUBSCRIPTION",
    preheader: `Thank you for subscribing to ${storeName} updates`,
    storeId: options.storeId,
    storeName,
    contentHtml: `
      <p style="margin-top:0;">Thank you for subscribing,</p>
      <p>You are now on the insider list for ${storeName}. You will be the first to receive notifications regarding private collection launches, runway previews, and seasonal sales.</p>
    `,
    actionButton: { text: "Explore New Arrivals", url: options.storeUrl },
  });

  return { subject, text, html };
}
