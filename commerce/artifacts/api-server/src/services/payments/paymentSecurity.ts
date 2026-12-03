import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300;

export interface StripeWebhookVerificationResult {
  valid: boolean;
  timestamp: number;
  error?: string;
}

export function verifyStripeWebhookSignature(
  rawBody: string,
  signature: string | undefined,
  webhookSecret: string | undefined,
  toleranceSeconds = DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
  nowSeconds = Math.floor(Date.now() / 1000)
): StripeWebhookVerificationResult {
  if (!signature) {
    return { valid: false, timestamp: 0, error: "Missing Stripe-Signature header." };
  }
  if (!webhookSecret) {
    return { valid: false, timestamp: 0, error: "Store Stripe webhook secret is not configured." };
  }

  let timestampStr: string | undefined;
  const v1Signatures: string[] = [];

  for (const part of signature.split(",")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key === "t" && !timestampStr) {
      timestampStr = val;
    } else if (key === "v1" && val) {
      v1Signatures.push(val);
    }
  }

  const timestamp = Number(timestampStr);
  if (!timestampStr || !Number.isFinite(timestamp) || timestamp <= 0 || v1Signatures.length === 0) {
    return { valid: false, timestamp: 0, error: "Malformed Stripe signature header." };
  }

  if (toleranceSeconds > 0 && Math.abs(nowSeconds - timestamp) > toleranceSeconds) {
    return { valid: false, timestamp, error: "Stripe webhook timestamp is outside the allowed tolerance window." };
  }

  const signedPayload = `${timestampStr}.${rawBody}`;
  const expected = createHmac("sha256", webhookSecret).update(signedPayload).digest("hex");
  const expectedBuf = Buffer.from(expected, "hex");

  const matched = v1Signatures.some((candidate) => {
    if (!/^[0-9a-fA-F]+$/.test(candidate)) return false;
    const candidateBuf = Buffer.from(candidate, "hex");
    return candidateBuf.length === expectedBuf.length && timingSafeEqual(expectedBuf, candidateBuf);
  });

  if (!matched) {
    return { valid: false, timestamp, error: "Invalid Stripe webhook signature." };
  }

  return { valid: true, timestamp };
}

export function verifyPaystackWebhookSignature(
  rawBody: string,
  signature: string | undefined,
  webhookSecret: string | undefined
): { valid: boolean; error?: string } {
  if (!signature) {
    return { valid: false, error: "Missing x-paystack-signature header." };
  }
  if (!webhookSecret) {
    return { valid: false, error: "Store Paystack webhook secret is not configured." };
  }
  if (!/^[0-9a-fA-F]+$/.test(signature)) {
    return { valid: false, error: "Invalid Paystack webhook signature format." };
  }

  const expected = createHmac("sha512", webhookSecret).update(rawBody).digest("hex");
  const left = Buffer.from(expected, "hex");
  const right = Buffer.from(signature, "hex");
  if (left.length !== right.length || !timingSafeEqual(left, right)) {
    return { valid: false, error: "Invalid Paystack webhook signature." };
  }

  return { valid: true };
}

export function verifyFlutterwaveWebhookHash(
  receivedHash: string | undefined,
  secretHash: string | undefined
): { valid: boolean; error?: string } {
  if (!receivedHash) {
    return { valid: false, error: "Missing Flutterwave verif-hash header." };
  }
  if (!secretHash) {
    return { valid: false, error: "Store Flutterwave webhook secret hash is not configured." };
  }

  const left = createHash("sha256").update(secretHash, "utf8").digest();
  const right = createHash("sha256").update(receivedHash, "utf8").digest();
  if (!timingSafeEqual(left, right)) {
    return { valid: false, error: "Invalid Flutterwave webhook signature hash." };
  }

  return { valid: true };
}

export function verifyLoomaPayWebhookSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  webhookSecret: string | undefined,
  toleranceSeconds = DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
  nowSeconds = Math.floor(Date.now() / 1000)
): { valid: boolean; timestamp?: number; error?: string } {
  if (!signatureHeader || !signatureHeader.trim()) {
    return { valid: false, error: "Missing Looma Pay webhook signature header." };
  }
  if (!webhookSecret || !webhookSecret.trim()) {
    return { valid: false, error: "Store Looma Pay webhook secret is not configured." };
  }

  const trimmedSig = signatureHeader.trim();

  // Option B: Timestamped X-Looma-Signature (t=<unix_seconds>,v1=<hmac_sha256_hex>)
  if (trimmedSig.includes("v1=")) {
    let timestampStr: string | undefined;
    const v1Signatures: string[] = [];

    for (const part of trimmedSig.split(",")) {
      const idx = part.indexOf("=");
      if (idx === -1) continue;
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      if (key === "t" && !timestampStr) {
        timestampStr = val;
      } else if (key === "v1" && val) {
        v1Signatures.push(val);
      }
    }

    const timestamp = Number(timestampStr);
    if (!timestampStr || !Number.isFinite(timestamp) || timestamp <= 0 || v1Signatures.length === 0) {
      return { valid: false, error: "Malformed X-Looma-Signature header." };
    }

    if (toleranceSeconds > 0 && Math.abs(nowSeconds - timestamp) > toleranceSeconds) {
      return { valid: false, timestamp, error: "Looma Pay webhook timestamp is outside the allowed tolerance window." };
    }

    const expected = createHmac("sha256", webhookSecret).update(`${timestampStr}.${rawBody}`).digest("hex");
    const expectedBuf = Buffer.from(expected, "hex");

    const matched = v1Signatures.some((candidate) => {
      if (!/^[0-9a-fA-F]+$/.test(candidate) || candidate.length % 2 !== 0) return false;
      const candidateBuf = Buffer.from(candidate, "hex");
      return candidateBuf.length === expectedBuf.length && timingSafeEqual(expectedBuf, candidateBuf);
    });

    if (!matched) {
      return { valid: false, timestamp, error: "Invalid Looma Pay webhook signature." };
    }

    return { valid: true, timestamp };
  }

  // Option A: Raw-body HMAC-SHA256 from X-Looma-Signature-256 or X-Webhook-Signature
  const rawCandidate = trimmedSig.startsWith("sha256=") ? trimmedSig.slice(7).trim() : trimmedSig;
  if (!/^[0-9a-fA-F]+$/.test(rawCandidate) || rawCandidate.length % 2 !== 0) {
    return { valid: false, error: "Invalid Looma Pay webhook signature format." };
  }

  const expected = createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  const expectedBuf = Buffer.from(expected, "hex");
  const candidateBuf = Buffer.from(rawCandidate, "hex");

  if (candidateBuf.length !== expectedBuf.length || !timingSafeEqual(expectedBuf, candidateBuf)) {
    return { valid: false, error: "Invalid Looma Pay webhook signature." };
  }

  return { valid: true };
}

export function deriveDeterministicWebhookEventId(
  provider: string,
  eventType: string,
  providerEventId: string | number | undefined | null,
  rawBody: string
): string {
  const normalizedType = (eventType || "unknown").trim();
  if (providerEventId !== undefined && providerEventId !== null && String(providerEventId).trim() !== "") {
    if (provider === "stripe") {
      return String(providerEventId).trim();
    }
    return `${normalizedType}:${String(providerEventId).trim()}`;
  }
  const digest = createHash("sha256").update(rawBody, "utf8").digest("hex").slice(0, 32);
  return `${provider}:${normalizedType}:${digest}`;
}

export interface ExpectedPaymentTransaction {
  reference: string;
  storeId: string;
  amount: number;
  currency: string;
  expectedSettlementAmount?: number | null;
  expectedSettlementCurrency?: string | null;
  providerAccountId?: string | null;
}

export interface ActualProviderVerification {
  success: boolean;
  status: string;
  reference: string;
  amount: number;
  currency: string;
  storeId?: string | null;
  providerAccountId?: string | null;
}

export interface PaymentInvariantCheckResult {
  ok: boolean;
  reasons: string[];
  expectedAmount: number;
  expectedCurrency: string;
}

export function validatePaymentVerificationInvariants(
  expected: ExpectedPaymentTransaction,
  actual: ActualProviderVerification
): PaymentInvariantCheckResult {
  const reasons: string[] = [];
  const expectedAmount = expected.expectedSettlementAmount ?? expected.amount;
  const expectedCurrency = (expected.expectedSettlementCurrency || expected.currency || "USD").toUpperCase();
  const actualCurrency = (actual.currency || "").toUpperCase();

  if (!actual.success || actual.status !== "paid") {
    reasons.push(`Provider status is not paid (success=${actual.success}, status=${actual.status}).`);
  }
  if (!actual.reference || actual.reference !== expected.reference) {
    reasons.push(`Reference mismatch (expected=${expected.reference}, actual=${actual.reference || "missing"}).`);
  }
  if (actual.storeId && actual.storeId !== expected.storeId) {
    reasons.push(`Store ID mismatch (expected=${expected.storeId}, actual=${actual.storeId}).`);
  }
  if (
    expected.providerAccountId &&
    actual.providerAccountId &&
    actual.providerAccountId !== expected.providerAccountId
  ) {
    reasons.push(
      `Provider account mismatch (expected=${expected.providerAccountId}, actual=${actual.providerAccountId}).`
    );
  }
  if (!Number.isFinite(actual.amount) || Math.round(actual.amount) !== Math.round(expectedAmount)) {
    reasons.push(`Amount mismatch (expected=${expectedAmount}, actual=${actual.amount}).`);
  }
  if (!actualCurrency || actualCurrency !== expectedCurrency) {
    reasons.push(`Currency mismatch (expected=${expectedCurrency}, actual=${actualCurrency || "missing"}).`);
  }

  return {
    ok: reasons.length === 0,
    reasons,
    expectedAmount,
    expectedCurrency,
  };
}

export interface LedgerBreakdown {
  grossAmount: number;
  loomaCommissionAmount: number;
  providerFeeAmount: number;
  refundAmount: number;
  vendorPayableAmount: number;
  settlementAmount: number;
}

export function computeCapturedLedgerBreakdown(params: {
  grossAmount: number;
  commissionBps?: number;
  providerFeeAmount?: number;
}): LedgerBreakdown {
  const gross = Math.max(0, Math.round(params.grossAmount));
  const commissionBps = Math.max(0, Math.min(10000, Math.round(params.commissionBps ?? 0)));
  const loomaCommissionAmount = Math.round((gross * commissionBps) / 10000);
  const providerFeeAmount = Math.max(0, Math.round(params.providerFeeAmount ?? 0));
  const vendorPayableAmount = Math.max(0, gross - loomaCommissionAmount - providerFeeAmount);

  return {
    grossAmount: gross,
    loomaCommissionAmount,
    providerFeeAmount,
    refundAmount: 0,
    vendorPayableAmount,
    settlementAmount: vendorPayableAmount,
  };
}

export function computeRefundLedgerBreakdown(params: {
  refundAmount: number;
}): LedgerBreakdown {
  const refund = Math.max(0, Math.round(params.refundAmount));
  return {
    grossAmount: 0,
    loomaCommissionAmount: 0,
    providerFeeAmount: 0,
    refundAmount: refund,
    vendorPayableAmount: -refund,
    settlementAmount: -refund,
  };
}

export function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function safeInlineJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function sanitizeOAuthReturnUrl(
  returnUrl: string | undefined | null,
  adminOrigin: string,
  defaultPath = "/seller/providers?tab=payments"
): { origin: string; url: string } {
  const parsedAdmin = new URL(adminOrigin);
  const fallback = new URL(defaultPath, parsedAdmin.origin);

  if (!returnUrl || typeof returnUrl !== "string") {
    return { origin: parsedAdmin.origin, url: fallback.toString() };
  }

  const trimmed = returnUrl.trim();
  if (!trimmed || trimmed.startsWith("//") || /[\r\n\0]/.test(trimmed)) {
    return { origin: parsedAdmin.origin, url: fallback.toString() };
  }

  try {
    if (trimmed.startsWith("/")) {
      const normalizedPath = trimmed.startsWith("/seller") ? trimmed : `/seller${trimmed}`;
      const candidate = new URL(normalizedPath, parsedAdmin.origin);
      if (candidate.origin !== parsedAdmin.origin) {
        return { origin: parsedAdmin.origin, url: fallback.toString() };
      }
      return { origin: parsedAdmin.origin, url: candidate.toString() };
    }

    const candidate = new URL(trimmed);
    if (
      (candidate.protocol === "https:" || candidate.protocol === "http:") &&
      candidate.origin === parsedAdmin.origin
    ) {
      return { origin: parsedAdmin.origin, url: candidate.toString() };
    }
  } catch {
    // Fall back to safe default
  }

  return { origin: parsedAdmin.origin, url: fallback.toString() };
}

export function computeServerShippingCents(
  subtotalCents: number,
  settings: {
    shippingFeeCents?: number | string | null;
    freeShippingThresholdCents?: number | string | null;
  }
): number {
  const fee = Number(settings.shippingFeeCents ?? 0);
  if (!Number.isFinite(fee) || fee <= 0) return 0;

  const threshold = Number(settings.freeShippingThresholdCents ?? 0);
  if (Number.isFinite(threshold) && threshold > 0 && subtotalCents >= threshold) {
    return 0;
  }

  return Math.round(fee);
}
