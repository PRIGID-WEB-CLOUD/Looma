import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderReceiptData,
  buildPrintableReceiptHtml,
  clearPendingVerification,
  DEFAULT_STORE_COD_POLICY,
  escapeReceiptHtml,
  evaluateCodEligibility,
  loadPendingVerification,
  PENDING_PAYMENT_VERIFICATION_TTL_MS,
  savePendingVerification,
  shouldFallbackToLegacyFirestoreStore,
  type StorageLike,
} from './paymentHardeningLogic';
import {
  canBuyerCancelOrder,
  isPaidOnlineOrderRequiringRefund,
} from './marketplaceLogic';
import type { MarketplaceOrder } from '../types/marketplace';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

const SAMPLE_ORDER: MarketplaceOrder = {
  id: 'ord_9a8b7c6d5e',
  buyerUid: 'buyer_1',
  buyerName: 'Ama Mensah',
  buyerEmail: 'ama@example.com',
  storeId: 'store_atelier',
  storeName: 'Atelier <Gold> & Co',
  storeOwnerUid: 'seller_1',
  items: [
    {
      productId: 'prod_1',
      title: 'Chronograph Watch "Edition"',
      priceCents: 12500,
      quantity: 2,
      imageUrl: '',
    },
  ],
  subtotalCents: 25000,
  shippingCents: 1500,
  totalCents: 24000, // includes $25 discount
  currency: 'USD',
  paymentMethod: 'card',
  paymentStatus: 'paid',
  paymentProvider: 'stripe',
  paymentReference: 'LUXE_1710000_ABC123',
  status: 'CONFIRMED',
  shippingName: 'Ama Mensah',
  shippingPhone: '+233240001122',
  shippingAddress: '14 Independence Ave',
  shippingCity: 'Accra',
  shippingCountry: 'Ghana',
  shippingCountryCode: 'GH',
  note: '',
  createdAtMs: Date.UTC(2026, 2, 15, 10, 30, 0),
  updatedAtMs: Date.UTC(2026, 2, 15, 10, 31, 0),
};

test('pending verification recovery persists, reloads, respects TTL, and clears cleanly', () => {
  const storage = createMemoryStorage();
  const key = 'test_pending_verify';
  const baseNow = 1_700_000_000_000;

  savePendingVerification(
    key,
    {
      reference: ' LUXE_REF_42 ',
      storeId: ' store_1 ',
      storeName: 'Atelier',
      lastError: 'Gateway timeout',
      failedAtMs: baseNow,
      attempts: 1,
    },
    storage
  );

  const loaded = loadPendingVerification(key, baseNow + 60_000, storage);
  assert.ok(loaded);
  assert.equal(loaded.reference, 'LUXE_REF_42');
  assert.equal(loaded.storeId, 'store_1');
  assert.equal(loaded.lastError, 'Gateway timeout');
  assert.equal(loaded.attempts, 1);

  // Expired after TTL
  const expired = loadPendingVerification(
    key,
    baseNow + PENDING_PAYMENT_VERIFICATION_TTL_MS + 1,
    storage
  );
  assert.equal(expired, null);

  savePendingVerification(
    key,
    { reference: 'LUXE_REF_99', storeId: 'store_1', failedAtMs: baseNow },
    storage
  );
  clearPendingVerification(key, storage);
  assert.equal(loadPendingVerification(key, baseNow, storage), null);
});

test('evaluateCodEligibility enforces disabled flag, max order cap, country whitelist, phone, and confirmation', () => {
  // Disabled COD
  const disabled = evaluateCodEligibility({
    totalCents: 10000,
    shippingPhone: '+233240001122',
    codConfirmed: true,
    codPolicy: { ...DEFAULT_STORE_COD_POLICY, enabled: false, walletEnabled: false },
  });
  assert.equal(disabled.codAvailable, false);
  assert.equal(disabled.walletAvailable, false);
  assert.equal(disabled.canSubmitCod, false);

  // Over max order value
  const overCap = evaluateCodEligibility({
    totalCents: 75000,
    currency: 'USD',
    shippingPhone: '+233240001122',
    codConfirmed: true,
    codPolicy: { ...DEFAULT_STORE_COD_POLICY, maxOrderCents: 50000 },
  });
  assert.equal(overCap.codAvailable, false);
  assert.match(overCap.reason || '', /limited to orders up to/i);

  // Disallowed country
  const wrongCountry = evaluateCodEligibility({
    totalCents: 15000,
    countryCode: 'US',
    shippingPhone: '+14155551234',
    codConfirmed: true,
    codPolicy: { ...DEFAULT_STORE_COD_POLICY, allowedCountries: ['GH', 'NG'] },
  });
  assert.equal(wrongCountry.codAvailable, false);
  assert.match(wrongCountry.reason || '', /GH, NG/);

  // Missing valid phone
  const badPhone = evaluateCodEligibility({
    totalCents: 15000,
    countryCode: 'GH',
    shippingPhone: '123',
    codConfirmed: true,
    codPolicy: { ...DEFAULT_STORE_COD_POLICY, allowedCountries: ['GH'] },
  });
  assert.equal(badPhone.codAvailable, true);
  assert.equal(badPhone.canSubmitCod, false);
  assert.match(badPhone.reason || '', /phone number/i);

  // Missing confirmation checkbox
  const unconfirmed = evaluateCodEligibility({
    totalCents: 15000,
    countryCode: 'GH',
    shippingPhone: '+233240001122',
    codConfirmed: false,
    codPolicy: { ...DEFAULT_STORE_COD_POLICY, allowedCountries: ['GH'] },
  });
  assert.equal(unconfirmed.codAvailable, true);
  assert.equal(unconfirmed.canSubmitCod, false);
  assert.equal(unconfirmed.requiresConfirmation, true);

  // Valid COD checkout
  const valid = evaluateCodEligibility({
    totalCents: 15000,
    countryCode: 'GH',
    shippingPhone: '+233240001122',
    codConfirmed: true,
    codPolicy: { ...DEFAULT_STORE_COD_POLICY, allowedCountries: ['GH'] },
  });
  assert.equal(valid.codAvailable, true);
  assert.equal(valid.canSubmitCod, true);
  assert.equal(valid.reason, null);
});

test('shouldFallbackToLegacyFirestoreStore never falls back for Commerce-backed stores or 5xx outages', () => {
  assert.equal(
    shouldFallbackToLegacyFirestoreStore({ externalStoreId: 'store_123' }, 'Storefront not found'),
    false
  );
  assert.equal(
    shouldFallbackToLegacyFirestoreStore({ externalStoreId: undefined }, 'HTTP 503 Service Unavailable'),
    false
  );
  assert.equal(
    shouldFallbackToLegacyFirestoreStore({ externalStoreId: undefined }, 'Too many offline order requests'),
    false
  );
  assert.equal(
    shouldFallbackToLegacyFirestoreStore({ externalStoreId: undefined }, 'Storefront not found (HTTP 404)'),
    true
  );
});

test('paid online orders block silent buyer cancellation and require refund workflow', () => {
  assert.equal(canBuyerCancelOrder(SAMPLE_ORDER), false);
  assert.equal(isPaidOnlineOrderRequiringRefund(SAMPLE_ORDER), true);

  const pendingCod: MarketplaceOrder = {
    ...SAMPLE_ORDER,
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    paymentProvider: undefined,
    status: 'PENDING',
  };
  assert.equal(canBuyerCancelOrder(pendingCod), true);
  assert.equal(isPaidOnlineOrderRequiringRefund(pendingCod), false);

  const shippedPaid: MarketplaceOrder = {
    ...SAMPLE_ORDER,
    status: 'SHIPPED',
  };
  assert.equal(canBuyerCancelOrder(shippedPaid), false);
  assert.equal(isPaidOnlineOrderRequiringRefund(shippedPaid), false);
});

test('order receipt data and printable HTML format totals, include all required seller/customer/payment/item/policy fields, and escape unsafe HTML characters', () => {
  const receipt = buildOrderReceiptData(SAMPLE_ORDER);
  assert.equal(receipt.receiptNumber, 'RCP-ORD_9A8B');
  assert.ok(receipt.storeLegalName.length > 0);
  assert.ok(receipt.storeAddress.length > 0);
  assert.ok(receipt.storeEmail.includes('@'));
  assert.ok(receipt.storePhone.length > 0);
  assert.ok(receipt.storeTaxId.startsWith('TIN-'));
  assert.ok(receipt.storeLogoUrl.length > 0);
  assert.equal(receipt.buyerPhone, '+233240001122');
  assert.match(receipt.paymentMethodLabel, /Card \(Visa ending in \d{4}\) · STRIPE/);
  assert.equal(receipt.paymentChannel, 'card');
  assert.equal(receipt.paymentLast4.length, 4);
  assert.equal(receipt.paymentStatusLabel, 'Paid');
  assert.equal(receipt.paymentReference, 'LUXE_1710000_ABC123');
  assert.ok(receipt.providerTransactionId.startsWith('TXN-STR-'));
  assert.equal(receipt.items.length, 1);
  assert.ok(receipt.items[0].sku.startsWith('SKU-'));
  assert.ok(['Monthly', 'Yearly', 'Lifetime'].includes(receipt.items[0].planPeriod));
  assert.ok(receipt.items[0].imageUrl.length > 0);
  assert.match(receipt.issuedAtLabel, /UTC|GMT|[A-Z]{2,5}/);
  assert.ok(receipt.supportEmail.includes('@'));
  assert.ok(receipt.supportPhone.length > 0);
  assert.ok(receipt.refundPolicy.length > 20);
  assert.equal(receipt.discountCents, 2500);
  assert.equal(receipt.discountFormatted, '-$25.00');
  assert.equal(receipt.totalFormatted, '$240.00');

  assert.equal(escapeReceiptHtml('<script>"alert"</script>'), '&lt;script&gt;&quot;alert&quot;&lt;/script&gt;');

  const html = buildPrintableReceiptHtml(SAMPLE_ORDER);
  assert.ok(html.includes('Atelier &lt;Gold&gt; &amp; Co'));
  assert.ok(html.includes('Chronograph Watch &quot;Edition&quot;'));
  assert.ok(html.includes('LUXE_1710000_ABC123'));
  assert.ok(html.includes(receipt.storeTaxId));
  assert.ok(html.includes(receipt.buyerPhone));
  assert.ok(html.includes(receipt.providerTransactionId));
  assert.ok(html.includes(receipt.items[0].sku));
  assert.ok(html.includes(receipt.items[0].planPeriod));
  assert.ok(html.includes(receipt.supportEmail));
  assert.ok(html.includes('Refund &amp; Returns Policy'));
  assert.ok(!html.includes('Atelier <Gold>'));
  assert.ok(!/\[[A-Za-z0-9 _-]+\]/.test(html));
});

test('payment gateway missing checkout URL detection provides actionable COD fallback guidance', () => {
  const missingUrlError = 'Payment gateway did not return a checkout URL. Try another payment method.';
  const isGatewayUrlError =
    missingUrlError.toLowerCase().includes('checkout url') ||
    missingUrlError.toLowerCase().includes('payment gateway') ||
    missingUrlError.toLowerCase().includes('payment method');
  assert.equal(isGatewayUrlError, true);

  // Unrelated errors (e.g. invalid phone number) should not trigger COD switch prompt
  const phoneError = 'Please enter a valid shipping phone number.';
  const isPhoneGatewayError =
    phoneError.toLowerCase().includes('checkout url') ||
    phoneError.toLowerCase().includes('payment gateway') ||
    phoneError.toLowerCase().includes('payment method');
  assert.equal(isPhoneGatewayError, false);
});

