import { Router, type Response } from "express";
import { z } from "zod";
import { and, desc, eq, inArray } from "drizzle-orm";
import { randomBytes, randomUUID } from "node:crypto";
import {
  db,
  storesTable,
  appSettingsTable,
  paymentProviderConnectionsTable,
  paymentTransactionsTable,
  paymentAuditLogsTable,
  financialLedgerEntriesTable,
  productsTable,
  productVariantsTable,
  couponsTable,
  storeCartItemsTable,
} from "@workspace/db";
import { requireAdmin, getSessionUser } from "../middleware/requireAdmin";
import { verifyFirebaseIdToken } from "../services/firebaseAuth";
import { paymentService } from "../services/payments";
import {
  computeServerShippingCents,
  escapeHtml,
  safeInlineJson,
  sanitizeOAuthReturnUrl,
} from "../services/payments/paymentSecurity";
import { encryptCredential } from "../services/credentialVault";
import { eventBus } from "../lib/eventBus";
import { type TenantRequest } from "../middleware/tenantContext";
import { createRateLimiter, extractClientIp } from "../middleware/rateLimit";
import { getOutboxStatus, retryDeadLetterOutbox } from "../services/firestoreSyncWorker";
import { dispatchOrderConfirmationNotifications } from "../services/orderNotifications";

const router = Router();

const initializeRateLimiter = createRateLimiter({
  bucket: "payments_initialize",
  windowMs: 5 * 60 * 1000,
  maxRequests: 15,
  message: "Too many checkout attempts. Please wait a few minutes and try again.",
  keyGenerator: (req) => `${(req as TenantRequest).storeId || "default"}:${extractClientIp(req)}`,
});

const verifyRateLimiter = createRateLimiter({
  bucket: "payments_verify",
  windowMs: 5 * 60 * 1000,
  maxRequests: 30,
  message: "Too many payment verification attempts. Please wait a moment and try again.",
  keyGenerator: (req) => `${(req as TenantRequest).storeId || "default"}:${extractClientIp(req)}`,
});

const refundRateLimiter = createRateLimiter({
  bucket: "payments_refund",
  windowMs: 15 * 60 * 1000,
  maxRequests: 20,
  message: "Too many refund requests in a short window. Please wait before trying again.",
  keyGenerator: (req) => `${(req as TenantRequest).storeId || "default"}:${(req as TenantRequest).adminUser?.id || extractClientIp(req)}`,
});

const providerParamSchema = z.enum(["stripe", "paystack", "flutterwave", "loomapay"]);

const manualConnectSchema = z.object({
  accountId: z.string().trim().optional(),
  accountName: z.string().trim().optional(),
  accountEmail: z.string().trim().email().optional(),
  accessToken: z.string().trim().min(1, "Secret key / Access token is required"),
  refreshToken: z.string().trim().optional(),
  publishableKey: z.string().trim().optional(),
  webhookSecret: z.string().trim().optional(),
  livemode: z.boolean().default(false),
});

const checkoutAddressSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().min(1).max(500).optional(),
  line1: z.string().trim().max(500).optional(),
  line2: z.string().trim().max(500).optional(),
  city: z.string().trim().max(120).optional(),
  state: z.string().trim().max(120).optional(),
  province: z.string().trim().max(120).optional(),
  postalCode: z.string().trim().max(40).optional(),
  postCode: z.string().trim().max(40).optional(),
  country: z.string().trim().max(120).optional(),
  countryCode: z.string().trim().max(10).optional(),
});

const initializePaymentSchema = z.object({
  customerName: z.string().trim().min(1).max(120),
  customerEmail: z.string().trim().toLowerCase().email(),
  customerPhone: z.string().trim().max(40).optional(),
  provider: providerParamSchema.optional(),
  currency: z.string().trim().max(10).optional(),
  exchangeRate: z.number().positive().optional(),
  shippingCents: z.number().int().min(0).max(500000).optional(),
  couponCode: z.string().trim().max(64).optional(),
  note: z.string().trim().max(500).optional(),
  shippingAddress: z.union([z.string().trim().min(5).max(1000), checkoutAddressSchema]),
  billingAddress: checkoutAddressSchema.optional(),
  callbackUrl: z.string().url().max(1000),
  cancelUrl: z.string().url().max(1000).optional(),
});

const refundSchema = z.object({
  reference: z.string().trim().min(1),
  amount: z.number().int().positive().optional(),
  reason: z.string().trim().max(255).optional(),
});

const codPolicySchema = z.object({
  enabled: z.boolean(),
  walletEnabled: z.boolean().default(true),
  maxOrderCents: z.number().int().min(0).max(100_000_000),
  maxPendingPerBuyer: z.number().int().min(1).max(20),
  allowedCountries: z.array(z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/)).max(100).default([]),
  expiryHours: z.number().int().min(1).max(336).default(48),
});

const reconcileLedgerSchema = z.object({
  settlementStatus: z.enum(["PENDING", "SETTLED", "FAILED", "DISPUTED"]).optional(),
  reconciliationStatus: z.enum(["UNRECONCILED", "RECONCILED", "DISCREPANCY"]).optional(),
});

function getClientIp(req: TenantRequest): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") return forwarded.split(",")[0].trim();
  return req.socket?.remoteAddress || "127.0.0.1";
}

function addressSnapshot(value: string | Record<string, any>) {
  return typeof value === "string" ? { address: value.trim() } : Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v]).filter(([, v]) => v != null)
  );
}

// ── Admin: List Providers & Connections ──────────────────────────────────────

router.get("/providers", requireAdmin, async (req: TenantRequest, res: Response) => {
  try {
    const storeId = req.storeId!;
    const data = await paymentService.getProvidersStatus(storeId);
    return res.json(data);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to load payment providers." });
  }
});

// ── Admin: Initiate OAuth Connect ───────────────────────────────────────────

router.post("/providers/:provider/connect", requireAdmin, async (req: TenantRequest, res: Response) => {
  const parsed = providerParamSchema.safeParse(req.params.provider);
  if (!parsed.success) return res.status(400).json({ error: "Invalid payment provider." });

  try {
    const storeId = req.storeId!;
    const rawHost = (req.get("x-forwarded-host") || req.get("host") || "").split(",")[0].trim();
    const isInternalLocal = !rawHost || rawHost.startsWith("localhost:") || rawHost.startsWith("127.0.0.1:");
    const fallbackOrigin = (process.env.ADMIN_URL || process.env.PUBLIC_APP_URL || process.env.LOOMA_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
    const protocol = req.protocol === "https" || req.get("x-forwarded-proto") === "https" ? "https" : "http";
    const resolvedOrigin = isInternalLocal ? fallbackOrigin : `${protocol}://${rawHost}`;
    const redirectUri = req.body.redirectUri || `${resolvedOrigin}/api/payments/oauth/callback`;
    const returnUrl = req.body.returnUrl || "/seller/providers?tab=payments";

    const result = await paymentService.initiateOAuthConnect({
      storeId,
      providerName: parsed.data,
      redirectUri,
      returnUrl,
      userId: req.adminUser?.id,
      ipAddress: getClientIp(req),
      userAgent: req.get("user-agent"),
    });

    return res.json({
      success: true,
      provider: parsed.data,
      authorizationUrl: result.authorizationUrl,
      state: result.state,
    });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || "Could not initiate provider authorization." });
  }
});

// ── Admin: Manual Direct Credentials Connection ─────────────────────────────

router.post("/providers/:provider/manual-connect", requireAdmin, async (req: TenantRequest, res: Response) => {
  const providerParsed = providerParamSchema.safeParse(req.params.provider);
  if (!providerParsed.success) return res.status(400).json({ error: "Invalid payment provider." });

  const bodyParsed = manualConnectSchema.safeParse(req.body);
  if (!bodyParsed.success) {
    return res.status(400).json({ error: "Validation failed.", details: bodyParsed.error.flatten() });
  }

  const storeId = req.storeId!;
  await paymentService.ensureStore(storeId);
  const data = bodyParsed.data;

  try {
    const accountId = data.accountId || `acct_manual_${randomUUID().split("-")[0]}`;

    const [existing] = await db.select().from(paymentProviderConnectionsTable)
      .where(and(
        eq(paymentProviderConnectionsTable.storeId, storeId),
        eq(paymentProviderConnectionsTable.provider, providerParsed.data),
        eq(paymentProviderConnectionsTable.accountId, accountId)
      )).limit(1);

    const encryptedAccessToken = encryptCredential(data.accessToken);
    const encryptedRefreshToken = data.refreshToken ? encryptCredential(data.refreshToken) : null;
    const encryptedPublishableKey = data.publishableKey ? encryptCredential(data.publishableKey) : null;
    const encryptedWebhookSecret = data.webhookSecret ? encryptCredential(data.webhookSecret) : null;

    let connectionId = existing?.id;
    if (existing) {
      await db.update(paymentProviderConnectionsTable).set({
        status: "CONNECTED",
        accountId,
        accountName: data.accountName || existing.accountName || `${providerParsed.data.toUpperCase()} Account`,
        accountEmail: data.accountEmail || existing.accountEmail,
        livemode: data.livemode,
        encryptedAccessToken,
        encryptedRefreshToken,
        encryptedPublishableKey,
        encryptedWebhookSecret,
        lastSyncedAt: new Date(),
        connectedAt: new Date(),
        updatedAt: new Date(),
      }).where(and(eq(paymentProviderConnectionsTable.id, existing.id), eq(paymentProviderConnectionsTable.storeId, storeId)));
    } else {
      connectionId = randomUUID();
      await db.insert(paymentProviderConnectionsTable).values({
        id: connectionId,
        storeId,
        provider: providerParsed.data,
        status: "CONNECTED",
        accountId,
        accountName: data.accountName || `${providerParsed.data.toUpperCase()} Account`,
        accountEmail: data.accountEmail,
        livemode: data.livemode,
        encryptedAccessToken,
        encryptedRefreshToken,
        encryptedPublishableKey,
        encryptedWebhookSecret,
        lastSyncedAt: new Date(),
        connectedAt: new Date(),
      });
    }

    // Automatically activate this provider connection so checkout works immediately
    await paymentService.setActiveProvider({
      storeId,
      providerName: providerParsed.data,
      connectionId,
      userId: req.adminUser?.id,
      ipAddress: getClientIp(req),
      userAgent: req.get("user-agent"),
    });

    await paymentService.logAudit({
      storeId,
      userId: req.adminUser?.id,
      action: "CONNECTED",
      provider: providerParsed.data,
      details: { manual: true, accountName: data.accountName, livemode: data.livemode },
      ipAddress: getClientIp(req),
      userAgent: req.get("user-agent"),
    });

    return res.json({ success: true, message: `Successfully connected and activated ${providerParsed.data}.` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to save payment connection." });
  }
});

// ── Admin: Set Active Provider ──────────────────────────────────────────────

router.post("/providers/:provider/set-active", requireAdmin, async (req: TenantRequest, res: Response) => {
  const parsed = providerParamSchema.safeParse(req.params.provider);
  if (!parsed.success) return res.status(400).json({ error: "Invalid payment provider." });

  try {
    const storeId = req.storeId!;
    const result = await paymentService.setActiveProvider({
      storeId,
      providerName: parsed.data,
      connectionId: req.body.connectionId as string || undefined,
      userId: req.adminUser?.id,
      ipAddress: getClientIp(req),
      userAgent: req.get("user-agent"),
    });
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to set active payment provider." });
  }
});

// ── Admin: Disconnect Provider ──────────────────────────────────────────────

router.post("/providers/:provider/disconnect", requireAdmin, async (req: TenantRequest, res: Response) => {
  const parsed = providerParamSchema.safeParse(req.params.provider);
  if (!parsed.success) return res.status(400).json({ error: "Invalid payment provider." });

  try {
    const storeId = req.storeId!;
    const result = await paymentService.disconnectProvider({
      storeId,
      providerName: parsed.data,
      connectionId: req.body.connectionId as string || undefined,
      userId: req.adminUser?.id,
      ipAddress: getClientIp(req),
      userAgent: req.get("user-agent"),
    });
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to disconnect payment provider." });
  }
});

// ── Admin: Audit Logs & Transactions ────────────────────────────────────────

router.get("/audit-logs", requireAdmin, async (req: TenantRequest, res: Response) => {
  try {
    const storeId = req.storeId!;
    const logs = await db.select().from(paymentAuditLogsTable)
      .where(eq(paymentAuditLogsTable.storeId, storeId))
      .orderBy(desc(paymentAuditLogsTable.createdAt))
      .limit(100);
    return res.json(logs);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to load audit logs." });
  }
});

router.get("/transactions", requireAdmin, async (req: TenantRequest, res: Response) => {
  try {
    const storeId = req.storeId!;
    const transactions = await db.select().from(paymentTransactionsTable)
      .where(eq(paymentTransactionsTable.storeId, storeId))
      .orderBy(desc(paymentTransactionsTable.createdAt))
      .limit(50);
    return res.json(transactions);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to load transactions." });
  }
});

router.get("/ledger", requireAdmin, async (req: TenantRequest, res: Response) => {
  try {
    const storeId = req.storeId!;
    const entries = await db.select().from(financialLedgerEntriesTable)
      .where(eq(financialLedgerEntriesTable.storeId, storeId))
      .orderBy(desc(financialLedgerEntriesTable.createdAt))
      .limit(100);
    return res.json(entries);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to load financial ledger." });
  }
});

router.post("/ledger/:id/reconcile", requireAdmin, async (req: TenantRequest, res: Response) => {
  const entryId = String(req.params.id || "").trim();
  if (!entryId) return res.status(400).json({ error: "Ledger entry ID is required." });

  const parsed = reconcileLedgerSchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid reconciliation payload.", details: parsed.error.flatten() });
  }

  try {
    const updated = await paymentService.reconcileLedgerEntry({
      storeId: req.storeId!,
      entryId,
      settlementStatus: parsed.data.settlementStatus,
      reconciliationStatus: parsed.data.reconciliationStatus,
      userId: req.adminUser?.id,
      ipAddress: getClientIp(req),
      userAgent: req.get("user-agent"),
    });
    return res.json({ success: true, entry: updated });
  } catch (err: any) {
    return res.status(err?.statusCode || 500).json({ error: err.message || "Failed to reconcile ledger entry." });
  }
});

// ── Admin (Owner-Only): COD & Offline Payment Policy ────────────────────────

router.get("/cod-policy", requireAdmin, async (req: TenantRequest, res: Response) => {
  try {
    const policy = await paymentService.getStoreCodPolicy(req.storeId!);
    return res.json(policy);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to load COD policy." });
  }
});

router.put("/cod-policy", requireAdmin, async (req: TenantRequest, res: Response) => {
  const parsed = codPolicySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid COD policy configuration.", details: parsed.error.flatten() });
  }

  try {
    const updated = await paymentService.updateStoreCodPolicy({
      storeId: req.storeId!,
      enabled: Boolean(parsed.data.enabled),
      walletEnabled: parsed.data.walletEnabled ?? true,
      maxOrderCents: Number(parsed.data.maxOrderCents ?? 50000),
      maxPendingPerBuyer: Number(parsed.data.maxPendingPerBuyer ?? 2),
      allowedCountries: parsed.data.allowedCountries ?? [],
      expiryHours: Number(parsed.data.expiryHours ?? 48),
      userId: req.adminUser?.id,
      ipAddress: getClientIp(req),
      userAgent: req.get("user-agent"),
    });
    return res.json({ success: true, policy: updated });
  } catch (err: any) {
    return res.status(err?.statusCode || 500).json({ error: err.message || "Failed to update COD policy." });
  }
});

// ── Admin (Owner-Only): Sync Outbox Health & Dead-Letter Recovery ───────────

router.get("/outbox/status", requireAdmin, async (req: TenantRequest, res: Response) => {
  try {
    const status = await getOutboxStatus(req.storeId!);
    return res.json(status);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to load sync outbox status." });
  }
});

router.post("/outbox/retry", requireAdmin, async (req: TenantRequest, res: Response) => {
  try {
    const headerToken = (req.header("x-looma-firestore-token") || "").trim();
    const bodyToken =
      typeof req.body?.firestoreAccessToken === "string"
        ? req.body.firestoreAccessToken.trim()
        : "";
    const result = await retryDeadLetterOutbox(req.storeId!, {
      accessToken: headerToken || bodyToken || undefined,
    });
    await paymentService.logAudit({
      storeId: req.storeId!,
      userId: req.adminUser?.id,
      action: "OUTBOX_DEAD_LETTER_RETRIED",
      provider: "sync",
      details: result,
      ipAddress: getClientIp(req),
      userAgent: req.get("user-agent"),
    });
    return res.json({ success: true, ...result });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to retry sync outbox." });
  }
});

// ── Admin: Process Refund ───────────────────────────────────────────────────

router.post("/refund", requireAdmin, refundRateLimiter, async (req: TenantRequest, res: Response) => {
  const parsed = refundSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid refund payload.", details: parsed.error.flatten() });

  try {
    const storeId = req.storeId!;
    const [tx] = await db.select().from(paymentTransactionsTable)
      .where(and(eq(paymentTransactionsTable.reference, parsed.data.reference), eq(paymentTransactionsTable.storeId, storeId))).limit(1);
    if (!tx) return res.status(404).json({ error: "Transaction not found." });

    const refundAmount = parsed.data.amount || tx.amount;
    const result = await paymentService.processRefund({
      storeId,
      transactionId: tx.id,
      reference: tx.reference,
      providerTransactionId: tx.providerTransactionId || undefined,
      amount: refundAmount,
      currency: tx.currency,
      reason: parsed.data.reason,
      userId: req.adminUser?.id,
      ipAddress: getClientIp(req),
      userAgent: req.get("user-agent"),
    });

    return res.json({ success: true, refund: result });
  } catch (err: any) {
    return res.status(err?.statusCode || 500).json({ error: err.message || "Failed to process refund." });
  }
});

// ── Public / OAuth Callback Handler ─────────────────────────────────────────

router.all(["/oauth/callback", "/oauth/callback/", "/oauth/callback/:provider"], async (req, res) => {
  const code = (req.query.code as string) || (req.body?.code as string) || "";
  const state = (req.query.state as string) || (req.body?.state as string) || "";
  const error = (req.query.error as string) || (req.query.error_description as string) || (req.body?.error as string);

  const rawHost = (req.get("x-forwarded-host") || req.get("host") || "").split(",")[0].trim();
  const isInternalLocal = !rawHost || rawHost.startsWith("localhost:") || rawHost.startsWith("127.0.0.1:");
  const fallbackOrigin = (process.env.ADMIN_URL || process.env.PUBLIC_APP_URL || process.env.LOOMA_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  const protocol = req.protocol === "https" || req.get("x-forwarded-proto") === "https" ? "https" : "http";
  const requestOrigin = isInternalLocal ? fallbackOrigin : `${protocol}://${rawHost}`;
  const adminOrigin =
    process.env.ADMIN_URL ||
    (requestOrigin.includes("looma-commerce-api.")
      ? (process.env.PUBLIC_APP_URL || process.env.LOOMA_APP_URL || requestOrigin).replace(/\/+$/, "")
      : requestOrigin);

  const buildSafeRedirect = (basePath: string | undefined, queryParams: Record<string, string>) => {
    const { origin, url } = sanitizeOAuthReturnUrl(basePath, adminOrigin, "/seller/providers?tab=payments");
    const targetUrl = new URL(url);
    Object.entries(queryParams).forEach(([k, v]) => targetUrl.searchParams.set(k, v));
    return { origin, url: targetUrl.toString() };
  };

  const renderCallbackHtml = (params: {
    title: string;
    message: string;
    isError: boolean;
    postMessagePayload: Record<string, unknown>;
    targetOrigin: string;
    redirectUrl: string;
  }) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "no-store");
    return res.send(`<!doctype html>
<html>
  <head><meta charset="utf-8"><title>${escapeHtml(params.title)}</title></head>
  <body style="font-family: sans-serif; padding: 20px; text-align: center;">
    <p style="color: ${params.isError ? "red" : "green"}; font-weight: bold;">${escapeHtml(params.message)}</p>
    <p>Redirecting back to dashboard...</p>
    <script>
      (function () {
        var payload = ${safeInlineJson(params.postMessagePayload)};
        var targetOrigin = ${safeInlineJson(params.targetOrigin)};
        var redirectUrl = ${safeInlineJson(params.redirectUrl)};
        if (window.opener) {
          window.opener.postMessage(payload, targetOrigin);
          window.close();
        } else {
          window.location.href = redirectUrl;
        }
      })();
    </script>
  </body>
</html>`);
  };

  if (error) {
    const { origin, url } = buildSafeRedirect("/seller/providers", { tab: "payments", error: String(error) });
    return renderCallbackHtml({
      title: "Authentication Error",
      message: `Authentication Error: ${String(error)}`,
      isError: true,
      postMessagePayload: { type: "OAUTH_AUTH_ERROR", error: String(error) },
      targetOrigin: origin,
      redirectUrl: url,
    });
  }

  if (!code || !state) {
    const missingErr = "Missing authorization code or state token.";
    const { origin, url } = buildSafeRedirect("/seller/providers", { tab: "payments", error: missingErr });
    return renderCallbackHtml({
      title: "Authentication Error",
      message: `Error: ${missingErr}`,
      isError: true,
      postMessagePayload: { type: "OAUTH_AUTH_ERROR", error: missingErr },
      targetOrigin: origin,
      redirectUrl: url,
    });
  }

  try {
    const redirectUri = `${requestOrigin}/api/payments/oauth/callback`;

    const result = await paymentService.handleOAuthCallback({
      code,
      state,
      redirectUri,
      ipAddress: getClientIp(req),
      userAgent: req.get("user-agent"),
    });

    const { origin, url } = buildSafeRedirect(result.returnUrl, { status: "connected", provider: result.provider });
    return renderCallbackHtml({
      title: "Authentication Successful",
      message: "Authentication successful. Connecting your account...",
      isError: false,
      postMessagePayload: { type: "OAUTH_AUTH_SUCCESS", provider: result.provider },
      targetOrigin: origin,
      redirectUrl: url,
    });
  } catch (err: any) {
    console.error("[OAuth Callback Error]", err);
    const callbackErr = err?.message || "Authorization failed.";
    const { origin, url } = buildSafeRedirect("/seller/providers", { tab: "payments", error: callbackErr });
    return renderCallbackHtml({
      title: "Authentication Error",
      message: `Error: ${callbackErr}`,
      isError: true,
      postMessagePayload: { type: "OAUTH_AUTH_ERROR", error: callbackErr },
      targetOrigin: origin,
      redirectUrl: url,
    });
  }
});

// ── Public: Checkout Active Config ──────────────────────────────────────────

router.get(["/checkout-config", "/config"], async (req: TenantRequest, res: Response) => {
  try {
    const storeId = req.storeId!;
    const config = await paymentService.getActiveCheckoutConfig(storeId);
    return res.json(config);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to load checkout payment configuration." });
  }
});

// ── Public: Initialize Customer Checkout ────────────────────────────────────

router.post("/initialize", initializeRateLimiter, async (req: TenantRequest, res: Response) => {
  const parsed = initializePaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "A valid email, shipping address, and callback URL are required.", details: parsed.error.flatten() });
  }

  const storeId = req.storeId!;
  let buyerFirebaseUid: string | null = null;
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    const rawBearer = authHeader.slice(7).trim();
    if (rawBearer) {
      try {
        const verified = await verifyFirebaseIdToken(rawBearer);
        buyerFirebaseUid = verified.uid;
      } catch (authErr: any) {
        return res.status(401).json({ error: authErr?.message || "Invalid buyer authentication token." });
      }
    }
  }

  const [storeRecord] = await db.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1);
  if (!storeRecord || storeRecord.status === "suspended" || storeRecord.publishStatus === "SUSPENDED") {
    return res.status(403).json({ error: "Store is currently unavailable for checkout." });
  }

  const sessionUser = await getSessionUser(req, storeId);
  const rawCookie = req.cookies?.["luxe_cart"] as string | undefined;

  const candidateSessionIds: string[] = [];
  if (buyerFirebaseUid) {
    candidateSessionIds.push(`firebase:${buyerFirebaseUid}`);
  }
  if (sessionUser?.id) {
    candidateSessionIds.push(`user:${sessionUser.id}`);
  }
  if (rawCookie) {
    candidateSessionIds.push(`anon:${rawCookie}`);
    candidateSessionIds.push(rawCookie);
  }
  if (req.body.sessionId && typeof req.body.sessionId === "string") {
    candidateSessionIds.push(req.body.sessionId);
    if (!req.body.sessionId.startsWith("anon:") && !req.body.sessionId.startsWith("user:")) {
      candidateSessionIds.push(`anon:${req.body.sessionId}`);
    }
  }

  let cartItems: (typeof storeCartItemsTable.$inferSelect)[] = [];
  if (candidateSessionIds.length > 0) {
    cartItems = await db.select().from(storeCartItemsTable)
      .where(and(inArray(storeCartItemsTable.sessionId, candidateSessionIds), eq(storeCartItemsTable.storeId, storeId)));
  }

  let subtotal = 0;
  const items: Array<{ name: string; quantity: number; price: number; productId: string; variantId?: string; sku?: string }> = [];

  for (const item of cartItems) {
    const [p] = await db.select().from(productsTable).where(and(eq(productsTable.id, item.productId), eq(productsTable.storeId, storeId))).limit(1);
    if (!p || p.status !== "ACTIVE") continue;

    const variantId = typeof (item.product as any)?.variantId === "string" ? String((item.product as any).variantId) : undefined;
    let unitPrice = Number(p.price || 0);
    let sku = "";
    if (variantId) {
      const [variant] = await db.select().from(productVariantsTable)
        .where(and(eq(productVariantsTable.id, variantId), eq(productVariantsTable.productId, p.id), eq(productVariantsTable.storeId, storeId)))
        .limit(1);
      if (!variant) {
        return res.status(409).json({ error: `${p.name} selected variant is no longer available.` });
      }
      if (p.trackQuantity && variant.stock < item.quantity) {
        return res.status(409).json({ error: `${p.name} (${variant.size || variant.color || "variant"}) has insufficient stock (${variant.stock} left).` });
      }
      if (variant.price != null) unitPrice = Number(variant.price);
      sku = variant.sku || "";
    } else if (p.trackQuantity && p.stock < item.quantity) {
      return res.status(409).json({ error: `${p.name} has insufficient stock (${p.stock} left).` });
    }

    subtotal += unitPrice * item.quantity;
    items.push({ name: p.name, quantity: item.quantity, price: unitPrice, productId: p.id, variantId, sku });
  }

  // Fallback to items passed directly in request body if cart table is empty
  if (items.length === 0 && Array.isArray(req.body.items) && req.body.items.length > 0) {
    for (const rawItem of req.body.items) {
      const prodId = rawItem.productId || rawItem.id;
      const qty = Math.max(1, Number(rawItem.quantity || rawItem.qty || 1));
      const variantId = typeof rawItem.variantId === "string" && rawItem.variantId.trim() ? rawItem.variantId.trim() : undefined;
      const [p] = await db.select().from(productsTable).where(and(eq(productsTable.id, prodId), eq(productsTable.storeId, storeId))).limit(1);
      if (!p || p.status !== "ACTIVE") {
        return res.status(409).json({ error: `One or more items are no longer available.` });
      }

      let unitPrice = Number(p.price || 0);
      let sku = "";
      if (variantId) {
        const [variant] = await db.select().from(productVariantsTable)
          .where(and(eq(productVariantsTable.id, variantId), eq(productVariantsTable.productId, p.id), eq(productVariantsTable.storeId, storeId)))
          .limit(1);
        if (!variant) {
          return res.status(409).json({ error: `${p.name} selected variant is no longer available.` });
        }
        if (p.trackQuantity && variant.stock < qty) {
          return res.status(409).json({ error: `${p.name} (${variant.size || variant.color || "variant"}) has insufficient stock (${variant.stock} left).` });
        }
        if (variant.price != null) unitPrice = Number(variant.price);
        sku = variant.sku || "";
      } else if (p.trackQuantity && p.stock < qty) {
        return res.status(409).json({ error: `${p.name} has insufficient stock (${p.stock} left).` });
      }

      subtotal += unitPrice * qty;
      items.push({ name: p.name, quantity: qty, price: unitPrice, productId: p.id, variantId, sku });
    }
  }

  if (items.length === 0) {
    return res.status(400).json({ error: "Your shopping bag is empty or items are no longer available." });
  }

  let discount = 0;
  let normalizedCouponCode: string | undefined;
  if (parsed.data.couponCode?.trim()) {
    const code = parsed.data.couponCode.trim().toUpperCase();
    const [c] = await db.select().from(couponsTable)
      .where(and(eq(couponsTable.code, code), eq(couponsTable.storeId, storeId))).limit(1);
    if (!c || !c.active || (c.expiresAt && c.expiresAt <= new Date())) {
      return res.status(400).json({ error: "Coupon code not found or expired." });
    }
    if (c.maxUses != null && c.usedCount >= c.maxUses) {
      return res.status(400).json({ error: "Coupon usage limit reached." });
    }
    if (subtotal < Number(c.minOrderAmount)) {
      return res.status(400).json({ error: `Minimum order amount for ${c.code} is ${c.minOrderAmount}.` });
    }
    discount = c.discountType === "PERCENTAGE"
      ? Math.min(subtotal, Math.floor((subtotal * Number(c.discountValue)) / 100))
      : Math.min(subtotal, Number(c.discountValue));
    normalizedCouponCode = c.code;
  }

  const baseCurrency = (storeRecord.currency || "USD").toUpperCase();

  // Compute shipping server-side from store settings; ignore client-supplied shippingCents
  const shippingSettings = await db.select().from(appSettingsTable)
    .where(and(
      eq(appSettingsTable.storeId, storeId),
      inArray(appSettingsTable.key, ["shipping_fee_cents", "free_shipping_threshold_cents"])
    ));
  const shippingMap = Object.fromEntries(shippingSettings.map((s) => [s.key, s.value]));
  const shippingCents = computeServerShippingCents(Math.round(subtotal * 100), {
    shippingFeeCents: shippingMap["shipping_fee_cents"],
    freeShippingThresholdCents: shippingMap["free_shipping_threshold_cents"],
  });
  const shippingFee = shippingCents / 100;

  const amount = Math.max(0, Math.round((subtotal + shippingFee - discount) * 100));
  const reference = `LUXE_${Date.now()}_${randomBytes(6).toString("hex").toUpperCase()}`;
  const primarySessionId = candidateSessionIds[0] || (rawCookie ? `anon:${rawCookie}` : "session-guest");
  const reservationExpiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  const shippingSnapshot = addressSnapshot(parsed.data.shippingAddress);
  const billingSnapshot = parsed.data.billingAddress
    ? addressSnapshot(parsed.data.billingAddress)
    : undefined;
  const resolvedCustomerPhone =
    (parsed.data.customerPhone ||
      (typeof shippingSnapshot.phone === "string" ? shippingSnapshot.phone : "")).trim() ||
    undefined;
  const customerIdentity = {
    model: buyerFirebaseUid ? ("looma_account" as const) : ("guest_checkout" as const),
    loomaUserId: buyerFirebaseUid,
    customerId: sessionUser?.id ?? null,
    businessProfileId: storeRecord.businessProfileId || null,
  };

  const metadata = {
    sessionId: primarySessionId,
    storeId,
    businessProfileId: storeRecord.businessProfileId || null,
    buyerFirebaseUid,
    reservationExpiresAt,
    customerId: sessionUser?.id,
    customerName: parsed.data.customerName,
    customerEmail: parsed.data.customerEmail,
    ...(resolvedCustomerPhone ? { customerPhone: resolvedCustomerPhone } : {}),
    checkoutSource: "looma_commerce" as const,
    customerIdentity,
    items,
    baseCurrency,
    shippingFee,
    couponCode: normalizedCouponCode,
    note: parsed.data.note || "",
    shippingAddress: shippingSnapshot,
    billingAddress: billingSnapshot,
  };

  try {
    const initResult = await paymentService.initializeCheckout({
      storeId,
      provider: parsed.data.provider,
      reference,
      amount,
      baseCurrency,
      currency: (parsed.data.currency || baseCurrency).toUpperCase(),
      customerEmail: parsed.data.customerEmail,
      customerName: parsed.data.customerName,
      customerPhone: resolvedCustomerPhone,
      note: parsed.data.note || undefined,
      shippingFeeMinor: shippingCents,
      discountMinor: Math.round(discount * 100),
      checkoutSource: "looma_commerce",
      customerIdentity,
      items,
      shippingAddress: shippingSnapshot,
      billingAddress: billingSnapshot,
      callbackUrl: parsed.data.callbackUrl,
      cancelUrl: parsed.data.cancelUrl,
      metadata,
    });

    return res.status(201).json({
      status: true,
      iconUrl: initResult.iconUrl,
      logoUrl: initResult.logoUrl,
      data: {
        authorization_url: initResult.authorizationUrl,
        reference,
        provider: initResult.provider,
        providerTransactionId: initResult.providerTransactionId,
        publishableKey: initResult.publishableKey,
        iconUrl: initResult.iconUrl,
        logoUrl: initResult.logoUrl,
        amount,
      },
    });
  } catch (err: any) {
    console.error("[PAYMENTS_INITIALIZE_ERROR]", err);
    return res.status(err.statusCode || 500).json({ error: err.message || "Failed to initialize payment gateway." });
  }
});

// ── Public: Verify Payment & Finalize Order Atomically ──────────────────────

router.get("/verify/:reference", verifyRateLimiter, async (req: TenantRequest, res: Response) => {
  const reference = z.string().trim().min(1).max(200).safeParse(req.params.reference);
  if (!reference.success) return res.status(400).json({ error: "Invalid payment reference." });

  try {
    const storeId = req.storeId!;
    const verification = await paymentService.verifyCheckout({
      storeId,
      reference: reference.data,
      queryParams: req.query as Record<string, string>,
    });

    if (!verification.success) {
      return res.status(402).json({ status: false, error: "Payment verification was unsuccessful.", verification });
    }

    // Atomic order + inventory + immutable financial ledger finalization
    const { order, alreadyFinalized } = await paymentService.finalizePaidTransaction(storeId, reference.data);

    if (!alreadyFinalized) {
      eventBus.publish({
        type: "new_order",
        storeId,
        payload: {
          id: order.id,
          storeId,
          customerName: order.customerName,
          customerEmail: order.customerEmail,
          total: order.total,
          status: order.status,
          createdAt: new Date(order.createdAt).toISOString(),
        },
      });

      void dispatchOrderConfirmationNotifications({
        id: order.id,
        storeId,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        total: order.total,
        status: order.status,
        paymentMethod: order.paymentMethod || "card",
        paymentReference: order.paymentReference || reference.data,
        currency: verification.currency || "USD",
        items: order.items,
        shippingAddress: order.shippingAddress,
      });
    }

    return res.json({ status: true, order, verification, alreadyFinalized });
  } catch (err: any) {
    console.error("[Payment Verification Error]", err);
    return res.status(err.statusCode || 500).json({ error: err.message || "Failed to verify transaction." });
  }
});

// ── Webhooks: Store-Scoped Stripe, Paystack, Flutterwave ────────────────────

router.post(["/webhooks/stripe", "/webhooks/stripe/:storeId"], async (req, res) => {
  const signature = req.get("stripe-signature");
  const rawBody = (req as any).rawBody ?? JSON.stringify(req.body);
  const explicitStoreId = typeof req.params.storeId === "string" ? req.params.storeId.trim() : undefined;
  try {
    const event = await paymentService.handleIncomingWebhook("stripe", rawBody, signature, req.headers, explicitStoreId);
    return res.json({ received: true, eventId: event.eventId, status: event.status, duplicate: Boolean(event.duplicate) });
  } catch (err: any) {
    return res.status(err?.statusCode || 400).json({ error: err.message || "Stripe webhook handling failed." });
  }
});

router.post(["/webhooks/paystack", "/webhooks/paystack/:storeId"], async (req, res) => {
  const signature = req.get("x-paystack-signature");
  const rawBody = (req as any).rawBody ?? JSON.stringify(req.body);
  const explicitStoreId = typeof req.params.storeId === "string" ? req.params.storeId.trim() : undefined;
  try {
    const event = await paymentService.handleIncomingWebhook("paystack", rawBody, signature, req.headers, explicitStoreId);
    return res.json({ received: true, eventId: event.eventId, status: event.status, duplicate: Boolean(event.duplicate) });
  } catch (err: any) {
    return res.status(err?.statusCode || 400).json({ error: err.message || "Paystack webhook handling failed." });
  }
});

router.post(["/webhooks/flutterwave", "/webhooks/flutterwave/:storeId"], async (req, res) => {
  const signature = (req.get("verif-hash") || req.get("verif_hash")) as string | undefined;
  const rawBody = (req as any).rawBody ?? JSON.stringify(req.body);
  const explicitStoreId = typeof req.params.storeId === "string" ? req.params.storeId.trim() : undefined;
  try {
    const event = await paymentService.handleIncomingWebhook("flutterwave", rawBody, signature, req.headers, explicitStoreId);
    return res.json({ received: true, eventId: event.eventId, status: event.status, duplicate: Boolean(event.duplicate) });
  } catch (err: any) {
    return res.status(err?.statusCode || 400).json({ error: err.message || "Flutterwave webhook handling failed." });
  }
});

router.post(
  ["/webhooks/loomapay", "/webhooks/loomapay/:storeId", "/webhook/loomapay", "/webhook/loomapay/:storeId"],
  async (req, res) => {
    const signature = (
      req.get("x-looma-signature") ||
      req.get("x-looma-signature-256") ||
      req.get("x-webhook-signature")
    ) as string | undefined;
    const rawBody = (req as any).rawBody ?? JSON.stringify(req.body);
    const explicitStoreId = typeof req.params.storeId === "string" ? req.params.storeId.trim() : undefined;
    try {
      const event = await paymentService.handleIncomingWebhook("loomapay", rawBody, signature, req.headers, explicitStoreId);
      return res.json({ received: true, eventId: event.eventId, status: event.status, duplicate: Boolean(event.duplicate) });
    } catch (err: any) {
      return res.status(err?.statusCode || 400).json({ error: err.message || "Looma Pay webhook handling failed." });
    }
  }
);

export default router;
