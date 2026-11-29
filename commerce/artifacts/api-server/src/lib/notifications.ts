export interface NormalizedWhatsAppPhone {
  /** Digits only (without '+'), suitable for Meta WhatsApp Cloud API `to` field */
  waDigits: string;
  /** Standard E.164 representation prefixed with '+' */
  e164: string;
}

const EMAIL_REGEX = /^[^\s@<>()[\]\\,;:"']+@[^\s@.]+(?:\.[^\s@.]+)+$/;

const COUNTRY_CALLING_CODES: Record<string, string> = {
  GH: "233",
  NG: "234",
  US: "1",
  CA: "1",
  GB: "44",
  KE: "254",
  ZA: "27",
  FR: "33",
  DE: "49",
  IT: "39",
  ES: "34",
  NL: "31",
  CH: "41",
  SE: "46",
  AE: "971",
  SA: "966",
  EG: "20",
  MA: "212",
  CI: "225",
  SN: "221",
  RW: "250",
  AU: "61",
  NZ: "64",
  JP: "81",
  KR: "82",
  SG: "65",
  IN: "91",
  BR: "55",
  MX: "52",
  JM: "1876",
};

export function countryCodeToCallingCode(countryCode?: string | null): string | undefined {
  if (!countryCode) return undefined;
  return COUNTRY_CALLING_CODES[countryCode.trim().toUpperCase()];
}

export function isValidEmail(raw?: string | null): raw is string {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 254) return false;
  if (!EMAIL_REGEX.test(trimmed)) return false;
  const parts = trimmed.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || !domain || domain.startsWith(".") || domain.endsWith(".")) return false;
  const tld = domain.split(".").pop() || "";
  return tld.length >= 2 && /^[a-z0-9-]+$/i.test(tld);
}

export function normalizeEmail(raw?: string | null): string | null {
  if (!isValidEmail(raw)) return null;
  return raw.trim().toLowerCase();
}

/**
 * Validates and normalizes an international WhatsApp phone number.
 * Rejects email addresses, text containing letters, and too-short/too-long digit strings.
 */
export function normalizeWhatsAppPhone(
  raw?: string | null,
  options?: { defaultCallingCode?: string }
): NormalizedWhatsAppPhone | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Reject emails or strings containing letters immediately so "ceo2025@mail.com" never becomes "2025"
  if (trimmed.includes("@") || /[a-z]/i.test(trimmed)) {
    return null;
  }

  // Handle '00' international dialing prefix -> '+'
  const withoutIdd = trimmed.startsWith("00") ? `+${trimmed.slice(2)}` : trimmed;
  const hasExplicitPlus = withoutIdd.startsWith("+");
  let digits = withoutIdd.replace(/\D/g, "");
  if (!digits) return null;

  if (!hasExplicitPlus && digits.startsWith("0")) {
    const callingCode = (options?.defaultCallingCode || "").replace(/\D/g, "");
    if (!callingCode) {
      return null;
    }
    const national = digits.replace(/^0+/, "");
    if (!national) return null;
    digits = `${callingCode}${national}`;
  }

  // E.164 allows up to 15 digits and rejects leading zero; require at least 8 international digits
  if (digits.startsWith("0") || digits.length < 8 || digits.length > 15) {
    return null;
  }

  return {
    waDigits: digits,
    e164: `+${digits}`,
  };
}

export function resolveOrderCustomerPhone(
  order: {
    shippingAddress?: Record<string, any> | null;
    billingAddress?: Record<string, any> | null;
    phone?: string | null;
    customerPhone?: string | null;
  } | null | undefined,
  options?: { defaultCallingCode?: string }
): NormalizedWhatsAppPhone | null {
  if (!order) return null;
  const candidates = [
    order.customerPhone,
    order.phone,
    order.shippingAddress?.phone,
    order.shippingAddress?.phoneNumber,
    order.shippingAddress?.tel,
    order.billingAddress?.phone,
    order.billingAddress?.phoneNumber,
  ];
  for (const candidate of candidates) {
    const normalized = normalizeWhatsAppPhone(
      typeof candidate === "string" ? candidate : undefined,
      options
    );
    if (normalized) return normalized;
  }
  return null;
}

export interface StoreNotificationRecipients {
  alertEmail: string | null;
  whatsappPhone: NormalizedWhatsAppPhone | null;
}

export function resolveStoreNotificationRecipients(
  settings: Record<string, string | undefined>,
  fallbackOwnerEmails: Array<string | undefined | null> = [],
  fallbackOwnerPhones: Array<string | undefined | null> = []
): StoreNotificationRecipients {
  const defaultCallingCode = countryCodeToCallingCode(
    settings.store_country_code || settings.country_code
  );

  const emailCandidates = [
    settings.low_stock_alert_email,
    settings.store_notification_email,
    settings.store_email,
    settings.sender_email,
    ...fallbackOwnerEmails,
  ];
  let alertEmail: string | null = null;
  for (const candidate of emailCandidates) {
    const normalized = normalizeEmail(candidate);
    if (normalized) {
      alertEmail = normalized;
      break;
    }
  }

  const phoneCandidates = [
    settings.low_stock_alert_phone,
    settings.store_whatsapp_phone,
    settings.notification_phone,
    settings.store_phone,
    ...fallbackOwnerPhones,
  ];
  let whatsappPhone: NormalizedWhatsAppPhone | null = null;
  for (const candidate of phoneCandidates) {
    const normalized = normalizeWhatsAppPhone(candidate, { defaultCallingCode });
    if (normalized) {
      whatsappPhone = normalized;
      break;
    }
  }

  return { alertEmail, whatsappPhone };
}
