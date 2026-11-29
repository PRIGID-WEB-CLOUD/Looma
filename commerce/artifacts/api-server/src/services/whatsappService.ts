import { db, appSettingsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { getChannelCredentials, addEvent } from "../routes/channels";
import { countryCodeToCallingCode, normalizeWhatsAppPhone } from "../lib/notifications";

// ── WhatsApp System Template Builders ─────────────────────────────────────

export function renderWhatsAppSystemMessage(options: {
  badge: string;
  storeName?: string;
  tagline?: string;
  recipientName?: string;
  bodyText: string;
  actionUrl?: string;
  footerNotice?: string;
}): string {
  const brand = options.storeName || "Boutique";
  const tagline = options.tagline || "Private Client Services";
  const header = `*[${brand.toUpperCase()} | ${options.badge.toUpperCase()}]*\n_${tagline}_`;
  const greeting = options.recipientName ? `Dear *${options.recipientName}*,\n\n` : "";
  const action = options.actionUrl ? `\n\n*Access Portal:*\n${options.actionUrl}` : "";
  const footer = `\n\n_${options.footerNotice || `${brand} Concierge Services`}_`;

  return `${header}\n\n${greeting}${options.bodyText}${action}${footer}`;
}

// ── Specialized Notification Builders ─────────────────────────────────────

export function buildWhatsAppOtpMessage(options: { code: string; expiresMinutes?: number; storeName?: string }): string {
  const brand = options.storeName || "Boutique";
  return renderWhatsAppSystemMessage({
    badge: "SECURITY VERIFICATION",
    storeName: brand,
    tagline: "Executive Security Desk",
    bodyText: `Your single-use sign-in verification code is:\n\n*${options.code}*\n\nThis code expires in *${options.expiresMinutes ?? 10} minutes*. Never share this code with anyone.`,
    footerNotice: `${brand} Security Desk`,
  });
}

export function buildWhatsAppPasswordResetMessage(options: { recipientName?: string; resetUrl: string; storeName?: string }): string {
  const brand = options.storeName || "Boutique";
  return renderWhatsAppSystemMessage({
    badge: "PASSWORD RESET",
    storeName: brand,
    tagline: "Account Security Notification",
    recipientName: options.recipientName,
    bodyText: `We received a request to reset the password for your ${brand} account.\n\nUse the link below to specify your new password (expires in *60 minutes*).`,
    actionUrl: options.resetUrl,
    footerNotice: `${brand} Security Desk`,
  });
}

export function buildWhatsAppWelcomeMessage(options: { recipientName?: string; storeUrl: string; storeName?: string }): string {
  const brand = options.storeName || "Boutique";
  return renderWhatsAppSystemMessage({
    badge: "PRIVATE CLIENT CLUB",
    storeName: brand,
    recipientName: options.recipientName || "Valued Member",
    bodyText: `Welcome to ${brand}! Your private client account is active.\nEnjoy complimentary express delivery, private lookbook access, and dedicated concierge support.`,
    actionUrl: options.storeUrl,
  });
}

export function buildWhatsAppOrderConfirmationMessage(options: {
  orderId: string;
  recipientName: string;
  total: number;
  itemSummary: string;
  orderUrl: string;
  storeName?: string;
}): string {
  const shortId = options.orderId.slice(0, 8).toUpperCase();
  return renderWhatsAppSystemMessage({
    badge: "ORDER CONFIRMED",
    storeName: options.storeName,
    recipientName: options.recipientName,
    bodyText: `Thank you for your order *#${shortId}* totaling *$${options.total.toLocaleString()}*.\nWe are preparing your items with care.\n\n*Order Details:*\n• Order ID: #${shortId}\n• Items: ${options.itemSummary}\n• Total Paid: $${options.total.toLocaleString()}`,
    actionUrl: options.orderUrl,
  });
}

export function buildWhatsAppOrderStatusUpdateMessage(options: {
  orderId: string;
  recipientName: string;
  status: string;
  orderUrl: string;
  storeName?: string;
}): string {
  const shortId = options.orderId.slice(0, 8).toUpperCase();
  return renderWhatsAppSystemMessage({
    badge: "ORDER STATUS UPDATE",
    storeName: options.storeName,
    recipientName: options.recipientName,
    bodyText: `Your order *#${shortId}* status has been updated to:\n\n*${options.status.toUpperCase()}*`,
    actionUrl: options.orderUrl,
  });
}

export function buildWhatsAppLowStockAlertMessage(options: {
  itemCount: number;
  threshold: number;
  itemList: string;
  adminUrl: string;
  storeName?: string;
}): string {
  const brand = options.storeName || "Boutique";
  return renderWhatsAppSystemMessage({
    badge: "INVENTORY ALERT",
    storeName: brand,
    tagline: "Admin System Warning",
    bodyText: `Attention Admin,\n\n*${options.itemCount} item(s)* have fallen below your stock threshold of *${options.threshold} units*:\n\n${options.itemList}`,
    actionUrl: options.adminUrl,
    footerNotice: `${brand} Automated System`,
  });
}

// ── Dispatcher Functions ───────────────────────────────────────────────────

export interface SendWhatsAppResult {
  ok: boolean;
  to?: string;
  messageId?: string;
  skippedReason?: string;
  error?: string;
}

export async function dispatchWhatsAppNotification(
  toPhoneNumber: string,
  textContent: string,
  storeId: string
): Promise<SendWhatsAppResult> {
  if (!toPhoneNumber || !storeId) {
    return { ok: false, skippedReason: "MISSING_INPUT", error: "Recipient phone number and storeId are required." };
  }

  let defaultCallingCode: string | undefined;
  try {
    const [countryRow] = await db
      .select({ value: appSettingsTable.value })
      .from(appSettingsTable)
      .where(and(eq(appSettingsTable.storeId, storeId), eq(appSettingsTable.key, "store_country_code")))
      .limit(1);
    defaultCallingCode = countryCodeToCallingCode(countryRow?.value);
  } catch {
    defaultCallingCode = undefined;
  }

  const normalized = normalizeWhatsAppPhone(toPhoneNumber, { defaultCallingCode });
  if (!normalized) {
    console.warn(
      `[WhatsApp Service] [Store: ${storeId}] Rejected invalid WhatsApp recipient "${toPhoneNumber}". Expected international E.164 phone number.`
    );
    return {
      ok: false,
      skippedReason: "INVALID_PHONE",
      error: `Invalid WhatsApp recipient phone number: "${toPhoneNumber}". Expected E.164 format (e.g. +14155552671).`,
    };
  }

  const creds = await getChannelCredentials("whatsapp", storeId);
  const phoneNumberId = creds["phone_number_id"];
  const token = creds["system_access_token"];

  if (!phoneNumberId || !token) {
    console.warn(`[WhatsApp Service] [Store: ${storeId}] Skipped send to ${normalized.e164}: WhatsApp Cloud API credentials are not configured.`);
    return {
      ok: false,
      to: normalized.e164,
      skippedReason: "WHATSAPP_NOT_CONFIGURED",
      error: "WhatsApp Cloud API Phone Number ID or System Access Token is not configured for this store.",
    };
  }

  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: normalized.waDigits,
        type: "text",
        text: { preview_url: false, body: textContent },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json()) as Record<string, any>;
    if (res.ok && !data.error) {
      const messageId = Array.isArray(data.messages) ? data.messages[0]?.id : undefined;
      console.log(`[WhatsApp Service] [Store: ${storeId}] Sent to ${normalized.e164} (messageId=${messageId || "n/a"})`);
      await addEvent("whatsapp", `Notification sent to ${normalized.e164}`, textContent.slice(0, 60) + "…", "sync", storeId);
      return { ok: true, to: normalized.e164, messageId };
    }
    const errMsg = data.error?.error_user_msg || data.error?.message || `HTTP ${res.status}`;
    console.error(`[WhatsApp Service] [Store: ${storeId}] Graph API rejected send to ${normalized.e164}: ${errMsg}`);
    return { ok: false, to: normalized.e164, error: errMsg };
  } catch (err: any) {
    const errMsg = err?.message || String(err);
    console.error(`[WhatsApp Send Error] [Store: ${storeId}] to ${normalized.e164}:`, errMsg);
    return { ok: false, to: normalized.e164, error: errMsg };
  }
}

export async function sendWhatsAppNotification(toPhoneNumber: string, textContent: string, storeId: string): Promise<boolean> {
  const result = await dispatchWhatsAppNotification(toPhoneNumber, textContent, storeId);
  return result.ok;
}
