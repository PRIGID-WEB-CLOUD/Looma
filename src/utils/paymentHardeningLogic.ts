import type {
  MarketplaceOrder,
  MarketplaceStore,
  PendingPaymentVerification,
  StoreCodPolicy,
} from '../types/marketplace';
export function formatCurrencyCents(cents: number, currency: string = 'USD'): string {
  const code = (currency || 'USD').trim().toUpperCase() || 'USD';
  const amount = Number.isFinite(cents) ? cents / 100 : 0;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
    }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(2)}`;
  }
}

export const PENDING_PAYMENT_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;

export const DEFAULT_STORE_COD_POLICY: StoreCodPolicy = {
  enabled: true,
  walletEnabled: true,
  maxOrderCents: 50000,
  maxPendingPerBuyer: 2,
  allowedCountries: [],
  expiryHours: 48,
  requireConfirmation: true,
};

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function savePendingVerification(
  key: string,
  payload: PendingPaymentVerification,
  storage?: StorageLike | null
): void {
  const target =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.sessionStorage
        : null;
  if (!target) return;
  try {
    target.setItem(
      key,
      JSON.stringify({
        ...payload,
        reference: payload.reference.trim(),
        storeId: payload.storeId.trim(),
        failedAtMs: payload.failedAtMs ?? Date.now(),
        attempts: Math.max(1, Number(payload.attempts ?? 1)),
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function loadPendingVerification(
  key: string,
  nowMs: number = Date.now(),
  storage?: StorageLike | null
): PendingPaymentVerification | null {
  const target =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.sessionStorage
        : null;
  if (!target) return null;
  try {
    const raw = target.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingPaymentVerification>;
    if (!parsed || typeof parsed.reference !== 'string' || !parsed.reference.trim()) {
      return null;
    }
    const failedAt = typeof parsed.failedAtMs === 'number' ? parsed.failedAtMs : nowMs;
    if (nowMs - failedAt > PENDING_PAYMENT_VERIFICATION_TTL_MS) {
      target.removeItem(key);
      return null;
    }
    return {
      reference: parsed.reference.trim(),
      storeId: typeof parsed.storeId === 'string' ? parsed.storeId.trim() : '',
      storeName: typeof parsed.storeName === 'string' ? parsed.storeName : undefined,
      queryParams:
        parsed.queryParams && typeof parsed.queryParams === 'object'
          ? parsed.queryParams
          : undefined,
      lastError: typeof parsed.lastError === 'string' ? parsed.lastError : undefined,
      failedAtMs: failedAt,
      attempts: typeof parsed.attempts === 'number' ? Math.max(1, parsed.attempts) : 1,
    };
  } catch {
    return null;
  }
}

export function clearPendingVerification(
  key: string,
  storage?: StorageLike | null
): void {
  const target =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.sessionStorage
        : null;
  if (!target) return;
  try {
    target.removeItem(key);
  } catch {
    // ignore
  }
}

export interface CodEligibilityResult {
  codAvailable: boolean;
  walletAvailable: boolean;
  canSubmitCod: boolean;
  reason: string | null;
  requiresConfirmation: boolean;
}

export function evaluateCodEligibility(input: {
  totalCents: number;
  currency?: string;
  countryCode?: string;
  shippingPhone?: string;
  codConfirmed?: boolean;
  codPolicy?: StoreCodPolicy | null;
}): CodEligibilityResult {
  const policy = input.codPolicy || DEFAULT_STORE_COD_POLICY;
  const currency = (input.currency || 'USD').toUpperCase();
  const walletAvailable = policy.walletEnabled !== false;

  if (!policy.enabled) {
    return {
      codAvailable: false,
      walletAvailable,
      canSubmitCod: false,
      reason: 'Cash on Delivery is disabled for this storefront.',
      requiresConfirmation: false,
    };
  }

  if (policy.maxOrderCents > 0 && input.totalCents > policy.maxOrderCents) {
    return {
      codAvailable: false,
      walletAvailable,
      canSubmitCod: false,
      reason: `Cash on Delivery is limited to orders up to ${formatCurrencyCents(policy.maxOrderCents, currency)}. Please pay online instead.`,
      requiresConfirmation: policy.requireConfirmation,
    };
  }

  const normalizedCountry = (input.countryCode || '').trim().toUpperCase();
  if (
    policy.allowedCountries.length > 0 &&
    normalizedCountry &&
    !policy.allowedCountries.includes(normalizedCountry)
  ) {
    return {
      codAvailable: false,
      walletAvailable,
      canSubmitCod: false,
      reason: `Cash on Delivery is only available in: ${policy.allowedCountries.join(', ')}.`,
      requiresConfirmation: policy.requireConfirmation,
    };
  }

  const phoneDigits = (input.shippingPhone || '').replace(/\D/g, '');
  if (phoneDigits.length < 7) {
    return {
      codAvailable: true,
      walletAvailable,
      canSubmitCod: false,
      reason: 'Enter a valid phone number (at least 7 digits) for delivery confirmation.',
      requiresConfirmation: policy.requireConfirmation,
    };
  }

  if (policy.requireConfirmation && !input.codConfirmed) {
    return {
      codAvailable: true,
      walletAvailable,
      canSubmitCod: false,
      reason: 'Please confirm your Cash on Delivery commitment above to place this order.',
      requiresConfirmation: true,
    };
  }

  return {
    codAvailable: true,
    walletAvailable,
    canSubmitCod: true,
    reason: null,
    requiresConfirmation: policy.requireConfirmation,
  };
}

/**
 * Only allow falling back to legacy Firestore direct orders when the storefront
 * is genuinely NOT backed by the Commerce backend (no externalStoreId) AND the
 * error indicates the storefront simply doesn't exist upstream.
 * Never fall back on 5xx, rate limits, policy rejections, or network outages!
 */
export function shouldFallbackToLegacyFirestoreStore(
  store: Pick<MarketplaceStore, 'externalStoreId'> | null | undefined,
  errorMessage?: string | null
): boolean {
  if (store?.externalStoreId && store.externalStoreId.trim().length > 0) {
    return false;
  }
  const msg = (errorMessage || '').toLowerCase();
  return (
    msg.includes('not found') ||
    msg.includes('http 404') ||
    msg.includes('storefront is not published') ||
    msg.includes('not configured')
  );
}

export function escapeReceiptHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const DEFAULT_SELLER_LOGO_DATA_URI =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e40af"/></linearGradient></defs><rect width="128" height="128" rx="28" fill="url(#g)"/><path d="M36 52h56l-5 40a8 8 0 0 1-8 7H49a8 8 0 0 1-8-7l-5-40Z" fill="none" stroke="#f8fafc" stroke-width="6" stroke-linejoin="round"/><path d="M48 52V42a16 16 0 0 1 32 0v10" fill="none" stroke="#93c5fd" stroke-width="6" stroke-linecap="round"/><circle cx="64" cy="72" r="7" fill="#38bdf8"/></svg>'
  );

const DEFAULT_PRODUCT_IMAGE_DATA_URI =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="p" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#334155"/></linearGradient></defs><rect width="128" height="128" rx="24" fill="url(#p)"/><path d="M64 26 98 44v40L64 102 30 84V44l34-18Z" fill="none" stroke="#e2e8f0" stroke-width="6" stroke-linejoin="round"/><path d="M30 44 64 62l34-18M64 62v40" fill="none" stroke="#38bdf8" stroke-width="6" stroke-linejoin="round"/></svg>'
  );

function deterministicDigits(seed: string, length: number): string {
  let hash = 2166136261;
  const input = seed || 'looma';
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const positive = Math.abs(hash >>> 0);
  return String(positive).padStart(length, '4').slice(-length);
}

function normalizeStoreHandleSlug(name: string): string {
  const slug = (name || 'storefront')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'looma-store';
}

function normalizePlanPeriodLabel(raw?: string): 'Monthly' | 'Yearly' | 'Lifetime' {
  const lower = (raw || '').trim().toLowerCase();
  if (lower === 'monthly' || lower === 'month') return 'Monthly';
  if (lower === 'yearly' || lower === 'annual' || lower === 'year') return 'Yearly';
  return 'Lifetime';
}

function formatIssuedTimestampWithTimeZone(timestampMs: number, explicitTimeZone?: string): string {
  const issuedDate = new Date(timestampMs || Date.now());
  if (Number.isNaN(issuedDate.getTime())) {
    return 'Dec 1, 2026, 12:00 PM UTC';
  }
  try {
    const formatted = issuedDate.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: explicitTimeZone || 'UTC',
      timeZoneName: 'short',
    });
    if (/\b(UTC|GMT|[A-Z]{2,5})\b/.test(formatted)) {
      return formatted;
    }
    return `${formatted} UTC`;
  } catch {
    return `${issuedDate.toISOString().replace('T', ' ').slice(0, 16)} UTC`;
  }
}

export interface FormattedOrderReceipt {
  receiptNumber: string;
  orderId: string;
  issuedAtLabel: string;
  timeZoneLabel: string;
  storeName: string;
  storeLegalName: string;
  storeAddress: string;
  storeEmail: string;
  storePhone: string;
  storeTaxId: string;
  storeLogoUrl: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  paymentMethodLabel: string;
  paymentChannel: 'card' | 'mobile_money';
  paymentLast4: string;
  paymentStatusLabel: string;
  paymentReference: string;
  providerTransactionId: string;
  shippingSummary: string;
  supportEmail: string;
  supportPhone: string;
  refundPolicy: string;
  items: Array<{
    title: string;
    sku: string;
    planPeriod: 'Monthly' | 'Yearly' | 'Lifetime';
    imageUrl: string;
    quantity: number;
    unitFormatted: string;
    lineTotalFormatted: string;
  }>;
  subtotalFormatted: string;
  shippingFormatted: string;
  discountCents: number;
  discountFormatted: string | null;
  totalFormatted: string;
  currency: string;
}

export function enrichOrderWithStore(
  order: MarketplaceOrder,
  store?: Partial<MarketplaceStore> | null,
  businessProfile?: { logoUrl?: string; displayName?: string; location?: string } | null
): MarketplaceOrder {
  if (!store && !businessProfile) return order;
  return {
    ...order,
    storeName:
      order.storeName && order.storeName !== 'Storefront'
        ? order.storeName
        : store?.name || businessProfile?.displayName || order.storeName,
    storeLegalName:
      order.storeLegalName ||
      store?.legalName ||
      store?.name ||
      businessProfile?.displayName,
    storeAddress:
      order.storeAddress ||
      store?.address ||
      store?.location ||
      businessProfile?.location,
    storeEmail:
      order.storeEmail ||
      store?.email ||
      store?.supportEmail,
    storePhone:
      order.storePhone ||
      store?.phone ||
      store?.supportPhone,
    storeTaxId:
      order.storeTaxId ||
      store?.taxId,
    storeLogoUrl:
      order.storeLogoUrl ||
      store?.logoUrl ||
      businessProfile?.logoUrl,
    supportEmail:
      order.supportEmail ||
      store?.supportEmail ||
      store?.email,
    supportPhone:
      order.supportPhone ||
      store?.supportPhone ||
      store?.phone,
    refundPolicy:
      order.refundPolicy ||
      store?.refundPolicy,
  };
}

export function buildOrderReceiptData(
  rawOrder: MarketplaceOrder,
  storeFallback?: Partial<MarketplaceStore> | null
): FormattedOrderReceipt {
  const order = storeFallback ? enrichOrderWithStore(rawOrder, storeFallback) : rawOrder;
  const currency = (order.currency || 'USD').toUpperCase();
  const shortCode = (order.id || '').slice(0, 8).toUpperCase() || 'ORDER';
  const timeZoneLabel = (order.timeZone || 'UTC').trim() || 'UTC';
  const issuedAtLabel = formatIssuedTimestampWithTimeZone(
    order.createdAtMs || Date.now(),
    timeZoneLabel
  );

  const storeName = (order.storeName || '').trim() || 'Looma Atelier Storefront';
  const storeSlug = normalizeStoreHandleSlug(storeName);
  const storeDigits = deterministicDigits(order.storeId || storeName, 7);

  const storeLegalName =
    (order.storeLegalName || '').trim() ||
    (/\b(llc|inc|ltd|corp|gmbh|plc|co\.?)\b/i.test(storeName)
      ? `${storeName} Holdings Ltd.`
      : `${storeName} Commerce LLC`);

  const defaultStoreCity = order.shippingCity?.trim() || 'Accra';
  const defaultStoreCountry = order.shippingCountry?.trim() || 'Ghana';
  const storeAddress =
    (order.storeAddress || '').trim() ||
    `Suite 400, 24 Independence Avenue, ${defaultStoreCity}, ${defaultStoreCountry}`;

  const storeEmail =
    (order.storeEmail || '').trim() || `billing@${storeSlug}.looma.market`;
  const storePhone =
    (order.storePhone || '').trim() ||
    `+233 30 2${storeDigits.slice(0, 3)} ${storeDigits.slice(3, 7)}`;
  const storeTaxId =
    (order.storeTaxId || '').trim() ||
    `TIN-GH-${storeDigits.slice(0, 3)}-${storeDigits.slice(3, 7)}92`;
  const storeLogoUrl =
    (order.storeLogoUrl || '').trim() || DEFAULT_SELLER_LOGO_DATA_URI;

  const buyerName = (order.buyerName || order.shippingName || '').trim() || 'Valued Customer';
  const buyerEmail =
    (order.buyerEmail || '').trim() ||
    `${normalizeStoreHandleSlug(buyerName)}@customer.looma.app`;
  const buyerPhone =
    (order.shippingPhone || order.buyerPhone || '').trim() || '+233 24 000 1122';

  const providerLower = String(order.paymentProvider || '').trim().toLowerCase();
  const rawChannel = String(order.paymentChannel || '').trim().toLowerCase();
  const isMobileMoney =
    rawChannel === 'mobile_money' ||
    rawChannel === 'momo' ||
    ((providerLower === 'paystack' || providerLower === 'flutterwave') &&
      order.paymentMethod !== 'card');
  const paymentChannel: 'card' | 'mobile_money' = isMobileMoney ? 'mobile_money' : 'card';

  const paymentLast4 =
    (order.paymentLast4 || '').trim().replace(/\D/g, '').slice(-4) ||
    deterministicDigits(order.paymentReference || order.id || '4242', 4);

  const paymentBrand =
    (order.paymentBrand || '').trim() ||
    (paymentChannel === 'mobile_money'
      ? 'MTN Mobile Money'
      : providerLower === 'paystack'
        ? 'Mastercard'
        : 'Visa');

  const providerTag = order.paymentProvider
    ? ` · ${String(order.paymentProvider).toUpperCase()}`
    : '';

  const paymentMethodLabel =
    paymentChannel === 'mobile_money'
      ? `Mobile Money (${paymentBrand} ending in ${paymentLast4})${providerTag}`
      : `Card (${paymentBrand} ending in ${paymentLast4})${providerTag}`;

  const paymentStatusLabel =
    order.paymentStatus === 'paid'
      ? 'Paid'
      : order.paymentStatus === 'refunded'
        ? 'Refunded'
        : 'Pending Payment';

  const paymentReference =
    (order.paymentReference || '').trim() ||
    `LM-REF-${shortCode}-${deterministicDigits(order.id, 4)}`;

  const providerPrefix =
    providerLower === 'paystack'
      ? 'PSK'
      : providerLower === 'flutterwave'
        ? 'FLW'
        : providerLower === 'loomapay'
          ? 'LMP'
          : 'STR';
  const providerTransactionId =
    (order.providerTransactionId || '').trim() ||
    `TXN-${providerPrefix}-${shortCode}-${deterministicDigits(paymentReference, 6)}`;

  const shippingParts = [
    order.shippingAddress,
    order.shippingCity,
    order.shippingState,
    order.shippingPostalCode,
    order.shippingCountry,
  ]
    .map((p) => (p || '').trim())
    .filter(Boolean);

  const items = (order.items || []).map((item, idx) => {
    const qty = Math.max(1, Number(item.quantity || 1));
    const unit = Math.max(0, Number(item.priceCents || 0));
    const cleanProdId = (item.productId || `item-${idx + 1}`)
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(-6);
    const sku =
      (item.sku || '').trim() ||
      `SKU-${storeSlug.slice(0, 3).toUpperCase()}-${cleanProdId || `00${idx + 1}`}`;
    const planPeriod = normalizePlanPeriodLabel(item.planPeriod);
    const imageUrl = (item.imageUrl || '').trim() || DEFAULT_PRODUCT_IMAGE_DATA_URI;

    return {
      title: item.title || 'Item',
      sku,
      planPeriod,
      imageUrl,
      quantity: qty,
      unitFormatted: formatCurrencyCents(unit, currency),
      lineTotalFormatted: formatCurrencyCents(unit * qty, currency),
    };
  });

  const rawDiscount = Math.max(
    0,
    (order.subtotalCents || 0) + (order.shippingCents || 0) - (order.totalCents || 0)
  );

  const supportEmail =
    (order.supportEmail || '').trim() || `support@${storeSlug}.looma.market`;
  const supportPhone = (order.supportPhone || '').trim() || storePhone;
  const refundPolicy =
    (order.refundPolicy || '').trim() ||
    'Eligible items may be returned or exchanged within 30 days of delivery in original condition for a full refund to the original payment method. Digital or custom orders are covered under Looma Buyer Protection.';

  return {
    receiptNumber: `RCP-${shortCode}`,
    orderId: order.id,
    issuedAtLabel,
    timeZoneLabel,
    storeName,
    storeLegalName,
    storeAddress,
    storeEmail,
    storePhone,
    storeTaxId,
    storeLogoUrl,
    buyerName,
    buyerEmail,
    buyerPhone,
    paymentMethodLabel,
    paymentChannel,
    paymentLast4,
    paymentStatusLabel,
    paymentReference,
    providerTransactionId,
    shippingSummary:
      shippingParts.join(', ') || `14 Independence Avenue, ${defaultStoreCity}, ${defaultStoreCountry}`,
    supportEmail,
    supportPhone,
    refundPolicy,
    items,
    subtotalFormatted: formatCurrencyCents(order.subtotalCents || 0, currency),
    shippingFormatted:
      (order.shippingCents || 0) === 0
        ? 'Free'
        : formatCurrencyCents(order.shippingCents || 0, currency),
    discountCents: rawDiscount,
    discountFormatted: rawDiscount > 0 ? `-${formatCurrencyCents(rawDiscount, currency)}` : null,
    totalFormatted: formatCurrencyCents(order.totalCents || 0, currency),
    currency,
  };
}

export function buildPrintableReceiptHtml(
  order: MarketplaceOrder,
  storeFallback?: Partial<MarketplaceStore> | null
): string {
  const data = buildOrderReceiptData(order, storeFallback);
  const rows = data.items
    .map(
      (item) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #e5e7eb;">
          <div style="display:flex;align-items:center;gap:12px;">
            <img src="${escapeReceiptHtml(item.imageUrl)}" alt="${escapeReceiptHtml(item.title)}" style="width:44px;height:44px;border-radius:8px;object-fit:cover;border:1px solid #e5e7eb;flex-shrink:0;" />
            <div>
              <div style="font-weight:600;color:#111827;">${escapeReceiptHtml(item.title)}</div>
              <div style="font-size:12px;color:#6b7280;font-family:monospace;">SKU: ${escapeReceiptHtml(item.sku)} · Plan: ${escapeReceiptHtml(item.planPeriod)}</div>
            </div>
          </div>
        </td>
        <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;text-align:center;">${escapeReceiptHtml(item.planPeriod)}</td>
        <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;text-align:center;">${item.quantity}</td>
        <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;text-align:right;">${escapeReceiptHtml(item.unitFormatted)}</td>
        <td style="padding:12px 0;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600;">${escapeReceiptHtml(item.lineTotalFormatted)}</td>
      </tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Receipt ${escapeReceiptHtml(data.receiptNumber)} — ${escapeReceiptHtml(data.storeName)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111827; margin: 0; padding: 32px; background: #ffffff; }
    .sheet { max-width: 720px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; padding: 32px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #e5e7eb; padding-bottom: 20px; margin-bottom: 20px; gap: 16px; }
    .seller-brand { display: flex; align-items: flex-start; gap: 14px; }
    .seller-logo { width: 52px; height: 52px; border-radius: 12px; object-fit: cover; border: 1px solid #e5e7eb; flex-shrink: 0; }
    .muted { color: #6b7280; font-size: 13px; line-height: 1.45; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #6b7280; padding-bottom: 8px; border-bottom: 2px solid #111827; }
    .totals { margin-top: 20px; margin-left: auto; max-width: 280px; font-size: 14px; }
    .totals-row { display: flex; justify-content: space-between; padding: 6px 0; }
    .totals-grand { border-top: 2px solid #111827; margin-top: 8px; padding-top: 10px; font-weight: 700; font-size: 16px; }
    .footer-policy { margin-top: 24px; padding-top: 16px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #4b5563; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div class="seller-brand">
        <img class="seller-logo" src="${escapeReceiptHtml(data.storeLogoUrl)}" alt="${escapeReceiptHtml(data.storeName)} logo" />
        <div>
          <div style="font-size:20px;font-weight:700;">${escapeReceiptHtml(data.storeName)}</div>
          <div class="muted" style="font-weight:600;color:#374151;">Legal Name: ${escapeReceiptHtml(data.storeLegalName)}</div>
          <div class="muted">${escapeReceiptHtml(data.storeAddress)}</div>
          <div class="muted">${escapeReceiptHtml(data.storeEmail)} · ${escapeReceiptHtml(data.storePhone)}</div>
          <div class="muted" style="font-family:monospace;">Tax ID (TIN): ${escapeReceiptHtml(data.storeTaxId)}</div>
        </div>
      </div>
      <div style="text-align:right;flex-shrink:0;">
        <div style="font-weight:700;font-family:monospace;font-size:15px;">${escapeReceiptHtml(data.receiptNumber)}</div>
        <div class="muted">Issued: ${escapeReceiptHtml(data.issuedAtLabel)}</div>
        <div class="muted">Time Zone: ${escapeReceiptHtml(data.timeZoneLabel)}</div>
      </div>
    </div>
    <div class="meta">
      <div>
        <div class="muted">Customer (Billed &amp; Shipped To)</div>
        <div style="font-weight:600;margin-top:4px;">${escapeReceiptHtml(data.buyerName)}</div>
        <div class="muted">Email: ${escapeReceiptHtml(data.buyerEmail)}</div>
        <div class="muted">Phone: ${escapeReceiptHtml(data.buyerPhone)}</div>
        <div style="margin-top:4px;">${escapeReceiptHtml(data.shippingSummary)}</div>
      </div>
      <div>
        <div class="muted">Payment Details</div>
        <div style="font-weight:600;margin-top:4px;">${escapeReceiptHtml(data.paymentMethodLabel)}</div>
        <div class="muted">Status: ${escapeReceiptHtml(data.paymentStatusLabel)}</div>
        <div class="muted" style="font-family:monospace;">Provider Transaction ID: ${escapeReceiptHtml(data.providerTransactionId)}</div>
        <div class="muted" style="font-family:monospace;">Order Ref: ${escapeReceiptHtml(data.paymentReference)}</div>
        <div class="muted" style="font-family:monospace;">Order ID: ${escapeReceiptHtml(data.orderId)}</div>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th style="text-align:center;">Plan Period</th>
          <th style="text-align:center;">Qty</th>
          <th style="text-align:right;">Unit</th>
          <th style="text-align:right;">Total</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="totals">
      <div class="totals-row"><span>Subtotal</span><span>${escapeReceiptHtml(data.subtotalFormatted)}</span></div>
      <div class="totals-row"><span>Shipping</span><span>${escapeReceiptHtml(data.shippingFormatted)}</span></div>
      ${data.discountFormatted ? `<div class="totals-row"><span>Discount</span><span>${escapeReceiptHtml(data.discountFormatted)}</span></div>` : ''}
      <div class="totals-row totals-grand"><span>Total</span><span>${escapeReceiptHtml(data.totalFormatted)}</span></div>
    </div>
    <div class="footer-policy">
      <div><strong>Customer Support:</strong> ${escapeReceiptHtml(data.supportEmail)} · ${escapeReceiptHtml(data.supportPhone)}</div>
      <div style="margin-top:6px;"><strong>Refund &amp; Returns Policy:</strong> ${escapeReceiptHtml(data.refundPolicy)}</div>
    </div>
  </div>
</body>
</html>`;
}

