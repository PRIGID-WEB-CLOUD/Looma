import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export interface ExternalWebhookVerificationResult {
  valid: boolean;
  reason?: string;
}

function timingSafeHexOrUtf8Equal(a: string, b: string): boolean {
  const digestA = createHash("sha256").update(a, "utf8").digest();
  const digestB = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(digestA, digestB) && a.length === b.length;
}

/**
 * Verifies Meta (WhatsApp / Facebook / Instagram / Commerce / Ads) webhook
 * `X-Hub-Signature-256: sha256=<hex>` HMAC signature against raw request bytes.
 * Fails closed whenever the app secret or signature header is missing.
 */
export function verifyMetaHubSignature(
  rawBody: string | Buffer,
  signatureHeader: string | undefined,
  appSecret: string | undefined
): ExternalWebhookVerificationResult {
  if (!appSecret || !appSecret.trim()) {
    return { valid: false, reason: "Meta webhook app secret is not configured." };
  }
  if (!signatureHeader || !signatureHeader.trim()) {
    return { valid: false, reason: "Missing X-Hub-Signature-256 header." };
  }

  const trimmed = signatureHeader.trim();
  const match = trimmed.match(/^sha256=([a-fA-F0-9]{64})$/);
  if (!match) {
    return { valid: false, reason: "Malformed X-Hub-Signature-256 header." };
  }

  const expectedHex = createHmac("sha256", appSecret.trim())
    .update(rawBody)
    .digest("hex");

  if (!timingSafeHexOrUtf8Equal(match[1].toLowerCase(), expectedHex.toLowerCase())) {
    return { valid: false, reason: "Invalid Meta webhook HMAC signature." };
  }

  return { valid: true };
}

/**
 * Verifies DHL Express webhook HMAC-SHA256 signature (`X-DHL-Signature` or `X-Webhook-Signature`).
 * Supports `sha256=<hex>`, raw `<hex>`, or `<base64>` HMAC-SHA256 over the raw body.
 * Fails closed if secret or signature header is missing.
 */
export function verifyDhlWebhookSignature(
  rawBody: string | Buffer,
  signatureHeader: string | undefined,
  secret: string | undefined
): ExternalWebhookVerificationResult {
  if (!secret || !secret.trim()) {
    return { valid: false, reason: "DHL webhook secret is not configured." };
  }
  if (!signatureHeader || !signatureHeader.trim()) {
    return { valid: false, reason: "Missing DHL webhook signature header." };
  }

  const cleanHeader = signatureHeader.trim().replace(/^sha256=/i, "");
  const expectedHex = createHmac("sha256", secret.trim()).update(rawBody).digest("hex");
  const expectedBase64 = createHmac("sha256", secret.trim()).update(rawBody).digest("base64");

  if (
    timingSafeHexOrUtf8Equal(cleanHeader.toLowerCase(), expectedHex.toLowerCase()) ||
    timingSafeHexOrUtf8Equal(cleanHeader, expectedBase64)
  ) {
    return { valid: true };
  }

  return { valid: false, reason: "Invalid DHL webhook signature." };
}

/**
 * Verifies TikTok Shop webhook HMAC-SHA256 signature with optional timestamp replay protection.
 * Accepts either HMAC-SHA256(secret, `${timestamp}.${rawBody}`) when timestamp header is supplied
 * or HMAC-SHA256(secret, rawBody) when signed directly over the raw JSON body (with timestamp verified if present).
 * Fails closed when secret or signature is missing, or when timestamp exceeds tolerance window.
 */
export function verifyTikTokWebhookSignature(
  rawBody: string | Buffer,
  signatureHeader: string | undefined,
  timestampHeader: string | undefined,
  secret: string | undefined,
  toleranceSeconds = 300,
  nowSec: number = Math.floor(Date.now() / 1000)
): ExternalWebhookVerificationResult {
  if (!secret || !secret.trim()) {
    return { valid: false, reason: "TikTok webhook secret is not configured." };
  }
  if (!signatureHeader || !signatureHeader.trim()) {
    return { valid: false, reason: "Missing TikTok webhook signature header." };
  }

  const cleanSig = signatureHeader.trim().replace(/^sha256=/i, "");
  const bodyStr = Buffer.isBuffer(rawBody) ? rawBody.toString("utf8") : rawBody;

  if (timestampHeader !== undefined && timestampHeader !== "") {
    const parsedTs = Number.parseInt(timestampHeader.trim(), 10);
    if (!Number.isFinite(parsedTs) || parsedTs <= 0) {
      return { valid: false, reason: "Invalid TikTok webhook timestamp header." };
    }
    if (Math.abs(nowSec - parsedTs) > toleranceSeconds) {
      return { valid: false, reason: "TikTok webhook timestamp outside replay tolerance window." };
    }

    const expectedTimestampedHex = createHmac("sha256", secret.trim())
      .update(`${parsedTs}.${bodyStr}`, "utf8")
      .digest("hex");
    if (timingSafeHexOrUtf8Equal(cleanSig.toLowerCase(), expectedTimestampedHex.toLowerCase())) {
      return { valid: true };
    }
  }

  const expectedBodyHex = createHmac("sha256", secret.trim())
    .update(rawBody)
    .digest("hex");

  if (timingSafeHexOrUtf8Equal(cleanSig.toLowerCase(), expectedBodyHex.toLowerCase())) {
    return { valid: true };
  }

  return { valid: false, reason: "Invalid TikTok webhook signature." };
}

const NON_SECRET_KEY_ALLOWLIST = new Set([
  "google_client_id",
  "paypal_client_id",
  "tiktok_app_key",
  "cloudinary_cloud_name",
  "cloudinary_api_key",
  "stripe_publishable_key",
  "paystack_public_key",
  "flutterwave_public_key",
  "dhl_account_number",
  "dhl_pickup_location",
]);

/**
 * Classifies whether an app_settings key holds sensitive credential material
 * that must be encrypted at rest and masked on API read responses.
 */
export function isSensitiveSettingKey(key: string): boolean {
  const normalized = (key || "").trim().toLowerCase();
  if (!normalized) return false;
  if (NON_SECRET_KEY_ALLOWLIST.has(normalized)) return false;
  if (/(publishable|public_key|client_id)/i.test(normalized)) return false;
  return /(secret|password|smtp_pass|token|private_key|webhook_secret|klaviyo_api_key|eprolo_api_key|dhl_api_key)/i.test(
    normalized
  );
}
