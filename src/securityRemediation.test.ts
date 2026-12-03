import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import {
  verifyStripeWebhookSignature,
  verifyPaystackWebhookSignature,
  verifyFlutterwaveWebhookHash,
  verifyLoomaPayWebhookSignature,
  deriveDeterministicWebhookEventId,
  validatePaymentVerificationInvariants,
  computeCapturedLedgerBreakdown,
  computeRefundLedgerBreakdown,
  escapeHtml,
  safeInlineJson,
  sanitizeOAuthReturnUrl,
  computeServerShippingCents,
} from '../commerce/artifacts/api-server/src/services/payments/paymentSecurity.ts';
import {
  LoomaPayPaymentProvider,
  resolveLoomaPayBaseUrl,
} from '../commerce/artifacts/api-server/src/services/payments/LoomaPayPaymentProvider.ts';
import {
  runWithLoomaPayService,
} from '../commerce/artifacts/api-server/src/lib/loomaPayService.ts';

import {
  encryptCredential,
  decryptCredential,
  isEncryptedCredential,
  resetEphemeralDevKeyForTests,
} from '../commerce/artifacts/api-server/src/services/credentialVault.ts';

import {
  verifyMetaHubSignature,
  verifyDhlWebhookSignature,
  verifyTikTokWebhookSignature,
  isSensitiveSettingKey,
} from '../commerce/artifacts/api-server/src/services/externalWebhookSecurity.ts';

import {
  validateRasterImageBuffer,
  buildSafeUploadResponseHeaders,
} from '../commerce/artifacts/api-server/src/lib/uploadSecurity.ts';

import { resolveSafeStaticPath } from '../server.ts';
import {
  isSafePublicPreviewUrl,
  fetchSafePublicUrl,
} from './utils/linkPreviewLogic.ts';

const ROOT = process.cwd();

// ---------------------------------------------------------------------------
// 1. Payment Webhook Cryptography, Replay Window & Store Isolation (F-02, F-03)
// ---------------------------------------------------------------------------

test('Stripe webhook verification enforces per-store secret, HMAC, and timestamp tolerance', () => {
  const payload = JSON.stringify({ id: 'evt_123', type: 'checkout.session.completed' });
  const secretStoreA = 'whsec_store_a_secret_001';
  const secretStoreB = 'whsec_store_b_secret_002';
  const nowSec = 1_750_000_000;

  const sign = (secret: string, ts: number, body = payload) => {
    const sig = crypto.createHmac('sha256', secret).update(`${ts}.${body}`).digest('hex');
    return `t=${ts},v1=${sig}`;
  };

  // Valid signature for Store A
  const validA = verifyStripeWebhookSignature(payload, sign(secretStoreA, nowSec), secretStoreA, 300, nowSec);
  assert.equal(validA.valid, true);

  // Store A signature MUST FAIL against Store B secret (cross-store isolation)
  const crossStore = verifyStripeWebhookSignature(payload, sign(secretStoreA, nowSec), secretStoreB, 300, nowSec);
  assert.equal(crossStore.valid, false);

  // Tampered body MUST FAIL
  const tampered = verifyStripeWebhookSignature(payload + ' ', sign(secretStoreA, nowSec), secretStoreA, 300, nowSec);
  assert.equal(tampered.valid, false);

  // Expired timestamp (> 300s) MUST FAIL (replay attack)
  const expired = verifyStripeWebhookSignature(payload, sign(secretStoreA, nowSec - 600), secretStoreA, 300, nowSec);
  assert.equal(expired.valid, false);

  // Missing secret or missing header MUST FAIL closed
  assert.equal(verifyStripeWebhookSignature(payload, undefined, secretStoreA, 300, nowSec).valid, false);
  assert.equal(verifyStripeWebhookSignature(payload, sign(secretStoreA, nowSec), undefined, 300, nowSec).valid, false);
});

test('Paystack and Flutterwave webhook verifications fail closed and isolate store secrets', () => {
  const payload = JSON.stringify({ event: 'charge.success', data: { id: 987654, reference: 'REF_A' } });
  const secretA = 'sk_live_store_a';
  const secretB = 'sk_live_store_b';
  const sigA = crypto.createHmac('sha512', secretA).update(payload).digest('hex');

  assert.equal(verifyPaystackWebhookSignature(payload, sigA, secretA).valid, true);
  assert.equal(verifyPaystackWebhookSignature(payload, sigA, secretB).valid, false);
  assert.equal(verifyPaystackWebhookSignature(payload, undefined, secretA).valid, false);
  assert.equal(verifyPaystackWebhookSignature(payload, sigA, undefined).valid, false);

  assert.equal(verifyFlutterwaveWebhookHash('flw_hash_store_a', 'flw_hash_store_a').valid, true);
  assert.equal(verifyFlutterwaveWebhookHash('flw_hash_store_a', 'flw_hash_store_b').valid, false);
  assert.equal(verifyFlutterwaveWebhookHash(undefined, 'flw_hash_store_a').valid, false);
  assert.equal(verifyFlutterwaveWebhookHash('flw_hash_store_a', undefined).valid, false);
});

test('Deterministic webhook event IDs are stable across retries without Date.now() entropy', () => {
  const rawBody = JSON.stringify({ event: 'charge.success', data: { reference: 'REF_DET_1' } });
  const id1 = deriveDeterministicWebhookEventId('paystack', 'charge.success', 123456, rawBody);
  const id2 = deriveDeterministicWebhookEventId('paystack', 'charge.success', 123456, rawBody);
  assert.equal(id1, id2);
  assert.equal(id1, 'charge.success:123456');

  // Even without a provider event ID, fallback hash is deterministic on rawBody
  const fallback1 = deriveDeterministicWebhookEventId('flutterwave', 'charge.completed', undefined, rawBody);
  const fallback2 = deriveDeterministicWebhookEventId('flutterwave', 'charge.completed', undefined, rawBody);
  assert.equal(fallback1, fallback2);
  assert.match(fallback1, /^flutterwave:charge\.completed:[0-9a-f]{32}$/);
});

// ---------------------------------------------------------------------------
// 2. Payment Verification Invariants & Immutable Ledger Breakdown (F-04, F-05)
// ---------------------------------------------------------------------------

test('validatePaymentVerificationInvariants rejects amount, currency, store, account, reference, and unpaid mismatches', () => {
  const expected = {
    reference: 'ORD-1001',
    storeId: 'store-a',
    amount: 15000,
    currency: 'USD',
    expectedSettlementAmount: 15000,
    expectedSettlementCurrency: 'USD',
    providerAccountId: 'acct_store_a',
  };

  const exactMatch = validatePaymentVerificationInvariants(expected, {
    success: true,
    status: 'paid',
    reference: 'ORD-1001',
    amount: 15000,
    currency: 'usd',
    storeId: 'store-a',
    providerAccountId: 'acct_store_a',
  });
  assert.equal(exactMatch.ok, true);

  // Underpayment tampering
  const underpaid = validatePaymentVerificationInvariants(expected, {
    success: true,
    status: 'paid',
    reference: 'ORD-1001',
    amount: 100,
    currency: 'USD',
    storeId: 'store-a',
    providerAccountId: 'acct_store_a',
  });
  assert.equal(underpaid.ok, false);
  assert.ok(underpaid.reasons.some((r) => r.includes('Amount mismatch')));

  // Currency tampering
  const wrongCurrency = validatePaymentVerificationInvariants(expected, {
    success: true,
    status: 'paid',
    reference: 'ORD-1001',
    amount: 15000,
    currency: 'NGN',
    storeId: 'store-a',
    providerAccountId: 'acct_store_a',
  });
  assert.equal(wrongCurrency.ok, false);
  assert.ok(wrongCurrency.reasons.some((r) => r.includes('Currency mismatch')));

  // Cross-store reference replay
  const wrongStore = validatePaymentVerificationInvariants(expected, {
    success: true,
    status: 'paid',
    reference: 'ORD-1001',
    amount: 15000,
    currency: 'USD',
    storeId: 'store-b',
    providerAccountId: 'acct_store_a',
  });
  assert.equal(wrongStore.ok, false);
  assert.ok(wrongStore.reasons.some((r) => r.includes('Store ID mismatch')));

  // Wrong Stripe Connect / provider account
  const wrongAccount = validatePaymentVerificationInvariants(expected, {
    success: true,
    status: 'paid',
    reference: 'ORD-1001',
    amount: 15000,
    currency: 'USD',
    storeId: 'store-a',
    providerAccountId: 'acct_store_b',
  });
  assert.equal(wrongAccount.ok, false);
  assert.ok(wrongAccount.reasons.some((r) => r.includes('Provider account mismatch')));

  // Stripe unpaid/open session status
  const unpaid = validatePaymentVerificationInvariants(expected, {
    success: true,
    status: 'unpaid',
    reference: 'ORD-1001',
    amount: 15000,
    currency: 'USD',
    storeId: 'store-a',
  });
  assert.equal(unpaid.ok, false);
});

test('Financial ledger capture and refund breakdowns preserve double-entry arithmetic', () => {
  const captured = computeCapturedLedgerBreakdown({
    grossAmount: 10000,
    commissionBps: 500, // 5%
    providerFeeAmount: 320,
  });
  assert.equal(captured.grossAmount, 10000);
  assert.equal(captured.loomaCommissionAmount, 500);
  assert.equal(captured.providerFeeAmount, 320);
  assert.equal(captured.vendorPayableAmount, 9180);
  assert.equal(captured.settlementAmount, 9180);
  assert.equal(captured.refundAmount, 0);

  const refund = computeRefundLedgerBreakdown({ refundAmount: 2500 });
  assert.equal(refund.refundAmount, 2500);
  assert.equal(refund.vendorPayableAmount, -2500);
  assert.equal(refund.settlementAmount, -2500);
});

// ---------------------------------------------------------------------------
// 3. OAuth XSS, Open Redirect & Server-Side Shipping Integrity (F-08, F-14)
// ---------------------------------------------------------------------------

test('OAuth HTML escaping, inline JSON serialization, and returnUrl sanitization prevent XSS and open redirects', () => {
  const xssPayload = '<script>alert("xss")</script>';
  const escaped = escapeHtml(xssPayload);
  assert.equal(escaped.includes('<script>'), false);
  assert.equal(escaped, '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');

  const inlineJson = safeInlineJson({ err: '</script><img src=x onerror=alert(1)>' });
  assert.equal(inlineJson.includes('</script>'), false);
  assert.ok(inlineJson.includes('\\u003c/script\\u003e'));

  const adminOrigin = 'https://seller.looma.app';
  // Malicious external return URLs must fall back to admin origin default
  assert.equal(
    sanitizeOAuthReturnUrl('https://evil.example/steal', adminOrigin).url,
    'https://seller.looma.app/seller/providers?tab=payments'
  );
  assert.equal(
    sanitizeOAuthReturnUrl('//evil.example/steal', adminOrigin).url,
    'https://seller.looma.app/seller/providers?tab=payments'
  );
  assert.equal(
    sanitizeOAuthReturnUrl('javascript:alert(1)', adminOrigin).url,
    'https://seller.looma.app/seller/providers?tab=payments'
  );
  // Safe same-origin path preserved
  assert.equal(
    sanitizeOAuthReturnUrl('/seller/settings/payments', adminOrigin).url,
    'https://seller.looma.app/seller/settings/payments'
  );
});

test('computeServerShippingCents enforces store shipping rules and free-shipping threshold', () => {
  assert.equal(
    computeServerShippingCents(4000, { shippingFeeCents: 1200, freeShippingThresholdCents: 10000 }),
    1200
  );
  assert.equal(
    computeServerShippingCents(10000, { shippingFeeCents: 1200, freeShippingThresholdCents: 10000 }),
    0
  );
  assert.equal(
    computeServerShippingCents(5000, { shippingFeeCents: -500, freeShippingThresholdCents: 0 }),
    0
  );
});

// ---------------------------------------------------------------------------
// 4. Credential Vault (No Static Hardcoded Key + Prod Fail-Closed) (F-07)
// ---------------------------------------------------------------------------

test('credentialVault encrypts/decrypts via AES-256-GCM, rejects tampering, and fails closed in production without key', () => {
  const origNodeEnv = process.env.NODE_ENV;
  const origKey = process.env.CREDENTIAL_ENCRYPTION_KEY;
  const origSessionSecret = process.env.SESSION_SECRET;
  const origSsoSecret = process.env.COMMERCE_INTERNAL_SSO_SECRET;
  const origLegacyKey = process.env.LEGACY_CREDENTIAL_MIGRATION_KEY;

  try {
    process.env.CREDENTIAL_ENCRYPTION_KEY = 'test-vault-master-key-32bytes-ok!';
    const ct = encryptCredential('sk_live_vendor_secret_123');
    assert.equal(isEncryptedCredential(ct), true);
    assert.equal(decryptCredential(ct), 'sk_live_vendor_secret_123');

    // Tampered ciphertext must throw
    const parts = ct.split(':');
    parts[4] = Buffer.from('tampered').toString('base64url');
    assert.throws(() => decryptCredential(parts.join(':')), /Unable to decrypt credential/);

    // Production without any env key must fail closed
    process.env.NODE_ENV = 'production';
    delete process.env.CREDENTIAL_ENCRYPTION_KEY;
    delete process.env.SESSION_SECRET;
    delete process.env.COMMERCE_INTERNAL_SSO_SECRET;
    resetEphemeralDevKeyForTests();
    assert.throws(() => encryptCredential('secret'), /CREDENTIAL_ENCRYPTION_KEY/);

    // Legacy enc:<iv>:<tag>:<ct> migration rejects without LEGACY_CREDENTIAL_MIGRATION_KEY
    delete process.env.LEGACY_CREDENTIAL_MIGRATION_KEY;
    const legacyKeyStr = 'explicit-migration-secret-only-32';
    const keyBuf = Buffer.from(legacyKeyStr.padEnd(32, '0').slice(0, 32), 'utf8');
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', keyBuf, iv);
    const enc = Buffer.concat([cipher.update('legacy-token', 'utf8'), cipher.final()]);
    const legacyRow = `enc:${iv.toString('hex')}:${cipher.getAuthTag().toString('hex')}:${enc.toString('hex')}`;

    assert.throws(() => decryptCredential(legacyRow), /LEGACY_CREDENTIAL_MIGRATION_KEY/);

    // With explicit migration key set, legacy row decrypts cleanly
    process.env.LEGACY_CREDENTIAL_MIGRATION_KEY = legacyKeyStr;
    assert.equal(decryptCredential(legacyRow), 'legacy-token');
  } finally {
    if (origNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = origNodeEnv;
    if (origKey === undefined) delete process.env.CREDENTIAL_ENCRYPTION_KEY;
    else process.env.CREDENTIAL_ENCRYPTION_KEY = origKey;
    if (origSessionSecret === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = origSessionSecret;
    if (origSsoSecret === undefined) delete process.env.COMMERCE_INTERNAL_SSO_SECRET;
    else process.env.COMMERCE_INTERNAL_SSO_SECRET = origSsoSecret;
    if (origLegacyKey === undefined) delete process.env.LEGACY_CREDENTIAL_MIGRATION_KEY;
    else process.env.LEGACY_CREDENTIAL_MIGRATION_KEY = origLegacyKey;
    resetEphemeralDevKeyForTests();
  }
});

// ---------------------------------------------------------------------------
// 5. External Webhooks (Meta, DHL, TikTok) & Sensitive Settings (F-11, F-16)
// ---------------------------------------------------------------------------

test('Meta, DHL, and TikTok external webhook verifiers reject unsigned, tampered, and replayed requests', () => {
  const rawBody = JSON.stringify({ entry: [{ id: 'page_1' }] });
  const metaSecret = 'meta_app_secret_xyz';
  const metaSig = 'sha256=' + crypto.createHmac('sha256', metaSecret).update(rawBody).digest('hex');

  assert.equal(verifyMetaHubSignature(rawBody, metaSig, metaSecret).valid, true);
  assert.equal(verifyMetaHubSignature(rawBody, 'sha256=' + '0'.repeat(64), metaSecret).valid, false);
  assert.equal(verifyMetaHubSignature(rawBody, undefined, metaSecret).valid, false);
  assert.equal(verifyMetaHubSignature(rawBody, metaSig, undefined).valid, false);

  const dhlSecret = 'dhl_webhook_secret_xyz';
  const dhlSig = crypto.createHmac('sha256', dhlSecret).update(rawBody).digest('hex');
  assert.equal(verifyDhlWebhookSignature(rawBody, dhlSig, dhlSecret).valid, true);
  assert.equal(verifyDhlWebhookSignature(rawBody, 'wrong', dhlSecret).valid, false);
  assert.equal(verifyDhlWebhookSignature(rawBody, undefined, dhlSecret).valid, false);

  const ttSecret = 'tiktok_webhook_secret_xyz';
  const nowSec = 1_750_000_000;
  const ttSig = crypto.createHmac('sha256', ttSecret).update(`${nowSec}.${rawBody}`).digest('hex');
  assert.equal(verifyTikTokWebhookSignature(rawBody, ttSig, String(nowSec), ttSecret, 300, nowSec).valid, true);
  // Stale timestamp outside replay window must fail
  assert.equal(verifyTikTokWebhookSignature(rawBody, ttSig, String(nowSec - 600), ttSecret, 300, nowSec).valid, false);
  assert.equal(verifyTikTokWebhookSignature(rawBody, undefined, String(nowSec), ttSecret, 300, nowSec).valid, false);

  // Sensitive setting classification
  assert.equal(isSensitiveSettingKey('google_client_secret'), true);
  assert.equal(isSensitiveSettingKey('paypal_client_secret'), true);
  assert.equal(isSensitiveSettingKey('dhl_api_secret'), true);
  assert.equal(isSensitiveSettingKey('tiktok_app_secret'), true);
  assert.equal(isSensitiveSettingKey('stripe_publishable_key'), false);
  assert.equal(isSensitiveSettingKey('google_client_id'), false);
  assert.equal(isSensitiveSettingKey('paypal_client_id'), false);
});

// ---------------------------------------------------------------------------
// 6. SVG Stored XSS, SSRF Redirect Bypass & Path Traversal (F-10, F-17, F-18)
// ---------------------------------------------------------------------------

test('validateRasterImageBuffer blocks SVG and spoofed images, accepts real raster magic bytes', () => {
  const svgPayload = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>', 'utf8');
  assert.equal(validateRasterImageBuffer(svgPayload, 'image/svg+xml', 'xss.svg').valid, false);
  // Even if MIME and extension are spoofed as PNG, magic bytes + markup check rejects it
  assert.equal(validateRasterImageBuffer(svgPayload, 'image/png', 'xss.png').valid, false);

  // Valid PNG magic header
  const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52]);
  const pngRes = validateRasterImageBuffer(pngBuf, 'image/png', 'photo.png');
  assert.equal(pngRes.valid, true);
  assert.equal(pngRes.detectedMime, 'image/png');

  // Valid JPEG magic header
  const jpgBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
  assert.equal(validateRasterImageBuffer(jpgBuf, 'image/jpeg', 'photo.jpg').valid, true);

  // Safe response headers force attachment + sandbox CSP for legacy SVGs
  const svgHeaders = buildSafeUploadResponseHeaders('image/svg+xml');
  assert.equal(svgHeaders['Content-Type'], 'application/octet-stream');
  assert.equal(svgHeaders['Content-Disposition'], 'attachment');
  assert.equal(svgHeaders['X-Content-Type-Options'], 'nosniff');
  assert.ok(svgHeaders['Content-Security-Policy'].includes('sandbox'));
});

test('SSRF protection blocks private/metadata IPs, IPv6-mapped IPv4, and 302 redirects to metadata', async () => {
  assert.equal(isSafePublicPreviewUrl('https://example.com/article').valid, true);
  assert.equal(isSafePublicPreviewUrl('http://169.254.169.254/latest/meta-data/').valid, false);
  assert.equal(isSafePublicPreviewUrl('http://127.0.0.1:3000/api/internal').valid, false);
  assert.equal(isSafePublicPreviewUrl('http://[::1]/').valid, false);
  assert.equal(isSafePublicPreviewUrl('http://[::ffff:127.0.0.1]/').valid, false);
  assert.equal(isSafePublicPreviewUrl('http://[::ffff:169.254.169.254]/').valid, false);
  assert.equal(isSafePublicPreviewUrl('http://metadata.google.internal/computeMetadata/v1/').valid, false);
  assert.equal(isSafePublicPreviewUrl('http://0177.0.0.1/').valid, false);
  assert.equal(isSafePublicPreviewUrl('http://127.1/').valid, false);
  assert.equal(isSafePublicPreviewUrl('http://redis:6379/').valid, false);

  // Simulate public URL returning 302 redirect to AWS/GCP cloud metadata endpoint
  const fetchedUrls: string[] = [];
  const mockFetch: typeof fetch = async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    fetchedUrls.push(url);
    if (url === 'https://attacker.example/start') {
      return new Response(null, {
        status: 302,
        headers: { Location: 'http://169.254.169.254/latest/meta-data/iam/security-credentials/' },
      });
    }
    return new Response('SHOULD_NEVER_BE_FETCHED', { status: 200 });
  };

  const result = await fetchSafePublicUrl('https://attacker.example/start', {
    fetchImpl: mockFetch,
    maxRedirects: 3,
  });
  assert.equal(result.ok, false);
  assert.deepEqual(fetchedUrls, ['https://attacker.example/start']);
});

test('resolveSafeStaticPath blocks directory traversal, sibling-prefix escape, and null bytes', () => {
  const baseDir = '/srv/app/public';
  assert.equal(resolveSafeStaticPath(baseDir, 'assets/logo.png'), '/srv/app/public/assets/logo.png');
  assert.equal(resolveSafeStaticPath(baseDir, '../.env'), null);
  assert.equal(resolveSafeStaticPath(baseDir, '%2e%2e/.env'), null);
  assert.equal(resolveSafeStaticPath(baseDir, '../public-secret/key.pem'), null);
  assert.equal(resolveSafeStaticPath(baseDir, 'logo.png%00.txt'), null);
  assert.equal(resolveSafeStaticPath(baseDir, '%E0%A4%A'), null);
});

// ---------------------------------------------------------------------------
// 7. Static Security Invariants Across Rules, SQL Migration & API Source
// ---------------------------------------------------------------------------

test('Static codebase invariants confirm removal of audited critical vulnerabilities', () => {
  const commerceRules = fs.readFileSync(path.join(ROOT, 'commerce/firestore.rules'), 'utf8');
  assert.equal(commerceRules.includes('allow create:'), false, 'commerce/firestore.rules must not allow public create on /mail');
  assert.ok(commerceRules.includes('allow read, write: if false;'));

  const rootRules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
  assert.ok(
    rootRules.includes("!exists(/databases/$(database)/documents/posts/$(postId)/likes/$(request.auth.uid))"),
    'firestore.rules must guard post likesCount increment with !exists()'
  );
  assert.ok(
    rootRules.includes("!exists(/databases/$(database)/documents/businessProfiles/$(bpId)/followers/$(request.auth.uid))"),
    'firestore.rules must guard businessProfile followersCount increment with !exists()'
  );
  assert.ok(
    rootRules.includes("incoming().type in ['follow', 'comment', 'like', 'mention']"),
    'firestore.rules must restrict non-member business notifications to social types'
  );

  const channelsSrc = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/routes/channels.ts'), 'utf8');
  assert.equal(channelsSrc.includes('luxe-boutique-default-secret-key-32b'), false);

  const settingsSrc = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/routes/settings.ts'), 'utf8');
  assert.equal(settingsSrc.includes('clientSecret:'), false, 'settings.ts must not return raw clientSecret');

  const appSrc = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/app.ts'), 'utf8');
  assert.equal(appSrc.includes('error.stack'), false, 'commerce app.ts must never leak error.stack in HTTP responses');

  const paymentsRouteSrc = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/routes/payments.ts'), 'utf8');
  assert.equal(paymentsRouteSrc.includes('err.stack'), false, 'payments.ts must never leak err.stack in HTTP responses');
  assert.equal(paymentsRouteSrc.includes('postMessage'), true);
  assert.equal(paymentsRouteSrc.includes(', "*")'), false, 'payments.ts must not use wildcard postMessage targetOrigin');

  const twitterSrc = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/routes/twitter.ts'), 'utf8');
  assert.equal(twitterSrc.includes(', "*")'), false, 'twitter.ts must not use wildcard postMessage targetOrigin');

  const stripeSrc = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/services/payments/StripePaymentProvider.ts'), 'utf8');
  assert.equal(stripeSrc.includes('getPlatformSecretKey'), false, 'StripePaymentProvider must never fall back to platform secret key');

  const paystackSrc = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/services/payments/PaystackPaymentProvider.ts'), 'utf8');
  assert.equal(paystackSrc.includes('getPlatformSecretKey'), false, 'PaystackPaymentProvider must never fall back to platform secret key');

  const flwSrc = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/services/payments/FlutterwavePaymentProvider.ts'), 'utf8');
  assert.equal(flwSrc.includes('getPlatformSecretKey'), false, 'FlutterwavePaymentProvider must never fall back to platform secret key');

  const migrationSql = fs.readFileSync(path.join(ROOT, 'commerce/lib/db/drizzle/0001_security_tenant_integrity.sql'), 'utf8');
  assert.ok(migrationSql.includes('CREATE TABLE IF NOT EXISTS "financial_ledger_entries"'));
  assert.ok(migrationSql.includes('prevent_financial_ledger_mutation'));
  assert.ok(migrationSql.includes('payment_webhook_store_provider_event_uidx'));
  assert.ok(migrationSql.includes('products_stock_non_negative_check'));
});

test('Re-audit invariants verify R-01 through R-06 remediations across Commerce routes', () => {
  // R-01: Meta Business OAuth callback escapes HTML/JSON, uses timingSafeEqual, and has no wildcard postMessage
  const metaSrc = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/routes/meta-business.ts'), 'utf8');
  assert.equal(metaSrc.includes(", '*')"), false, 'meta-business.ts must not use wildcard postMessage targetOrigin');
  assert.equal(metaSrc.includes('${errorMsg}'), false, 'meta-business.ts must not interpolate raw errorMsg into HTML');
  assert.ok(metaSrc.includes('escapeHtml(errorMsg)'), 'meta-business.ts must HTML-escape OAuth error messages');
  assert.ok(metaSrc.includes('safeInlineJson('), 'meta-business.ts must safely serialize inline script JSON');
  assert.ok(metaSrc.includes('timingSafeEqual('), 'meta-business.ts must verify OAuth state signatures in constant time');

  // R-02: Legacy POST /api/orders delegates strictly to paymentService without legacy Paystack bypass
  const storeSrc = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/routes/store.ts'), 'utf8');
  assert.equal(storeSrc.includes('verifyPaystackReference'), false, 'store.ts must not keep legacy verifyPaystackReference bypass');
  assert.equal(storeSrc.includes('paystackRequest'), false, 'store.ts must not keep legacy paystackRequest bypass');
  assert.ok(storeSrc.includes('paymentService.verifyCheckout('), 'store.ts POST /orders must verify through paymentService.verifyCheckout');
  assert.ok(storeSrc.includes('paymentService.finalizePaidTransaction('), 'store.ts must finalize orders and ledger via paymentService.finalizePaidTransaction');

  // R-03 & R-05: No unauthenticated coupon usedCount exhaustion and no 0-stock -> 999 fallback
  const ecomSrc = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/routes/ecommerce.ts'), 'utf8');
  assert.equal(ecomSrc.includes('? product.stock : 999'), false, 'ecommerce.ts must not treat 0 stock as 999');
  assert.equal(ecomSrc.includes('? baseProduct.stock : 999'), false, 'ecommerce.ts must not treat 0 baseProduct stock as 999');
  assert.equal(ecomSrc.includes('usedCount: sql`${couponsTable.usedCount} + 1`'), false, 'public /coupons/redeem must not mutate usedCount prior to payment');

  // R-04: Pinterest, Klaviyo, and GA4 secrets are encrypted at rest via credentialVault
  const pinterestSrc = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/routes/pinterest.ts'), 'utf8');
  assert.ok(pinterestSrc.includes('encryptCredential('), 'pinterest.ts must encrypt pinterest_app_secret');
  assert.ok(pinterestSrc.includes('id: randomUUID()'), 'pinterest.ts must provide UUID primary key on insert');

  const klaviyoSrc = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/routes/klaviyo.ts'), 'utf8');
  assert.ok(klaviyoSrc.includes('encryptCredential('), 'klaviyo.ts must encrypt klaviyo_private_key');
  assert.ok(klaviyoSrc.includes('id: randomUUID()'), 'klaviyo.ts must provide UUID primary key on insert');

  const ga4Src = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/routes/ga4.ts'), 'utf8');
  assert.ok(ga4Src.includes('encryptCredential('), 'ga4.ts must encrypt ga4_api_secret');

  // R-06: Geolocation lookup requires tenant storeId and Facebook reviews CSV neutralizes formula injection
  const geoSrc = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/routes/geolocation.ts'), 'utf8');
  assert.ok(geoSrc.includes('if (!storeId) {'), 'geolocation.ts must refuse DB lookup without storeId');
  assert.ok(geoSrc.includes('eq(appSettingsTable.storeId, storeId)'), 'geolocation.ts must strictly scope appSettingsTable lookup to storeId');
  assert.equal(geoSrc.includes('[storeId, "global"]'), false, 'geolocation.ts must not broaden query across global/all stores');

  const fbSrc = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/routes/facebook.ts'), 'utf8');
  assert.ok(fbSrc.includes('sanitizeCsvCell('), 'facebook.ts must sanitize CSV cells against spreadsheet formula injection');
  assert.ok(fbSrc.includes('/^[=+\\-@\\t\\r]/'), 'facebook.ts sanitizeCsvCell must neutralize leading formula characters');

  const loomaPaySrc = fs.readFileSync(path.join(ROOT, 'commerce/artifacts/api-server/src/services/payments/LoomaPayPaymentProvider.ts'), 'utf8');
  assert.equal(loomaPaySrc.includes('getPlatformSecretKey'), false, 'LoomaPayPaymentProvider must never fall back to platform secret key for merchant checkouts');
});

test('Looma Pay webhook signature verification, base URL normalization, OAuth URL, and webhook parsing work end-to-end', async () => {
  // Base URL normalization strips trailing / and /business
  assert.equal(
    resolveLoomaPayBaseUrl('https://looma-pay.prigidcollection.workers.dev/business'),
    'https://looma-pay.prigidcollection.workers.dev'
  );
  assert.equal(
    resolveLoomaPayBaseUrl('https://looma-pay.prigidcollection.workers.dev/business/'),
    'https://looma-pay.prigidcollection.workers.dev'
  );

  const payload = JSON.stringify({
    id: 'evt_8a4b21c903f1d2e4',
    object: 'event',
    event: 'payment.succeeded',
    type: 'payment.succeeded',
    data: {
      reference: 'ORDER-2026-9042',
      status: 'paid',
      amount: 32000,
      currency: 'USD',
      transactionId: 'tx_4e19a8c3102f',
      email: 'customer@example.com',
      metadata: {
        orderId: 'ord_9042',
        storeId: 'store-looma-1',
      },
    },
  });
  const secret = 'whsec_looma_pay_test_secret_123';
  const wrongSecret = 'whsec_wrong_secret_456';
  const nowSec = 1_796_046_300;

  // Option B: Timestamped X-Looma-Signature (t=...,v1=...)
  const v1 = crypto.createHmac('sha256', secret).update(`${nowSec}.${payload}`).digest('hex');
  const timestampedHeader = `t=${nowSec},v1=${v1}`;
  assert.equal(verifyLoomaPayWebhookSignature(payload, timestampedHeader, secret, 300, nowSec).valid, true);
  assert.equal(verifyLoomaPayWebhookSignature(payload, timestampedHeader, wrongSecret, 300, nowSec).valid, false);
  assert.equal(verifyLoomaPayWebhookSignature(payload, timestampedHeader, secret, 300, nowSec + 900).valid, false);

  // Option A: Raw-body HMAC-SHA256 from X-Looma-Signature-256 or X-Webhook-Signature
  const rawHmac = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  assert.equal(verifyLoomaPayWebhookSignature(payload, rawHmac, secret, 300, nowSec).valid, true);
  assert.equal(verifyLoomaPayWebhookSignature(payload + 'x', rawHmac, secret, 300, nowSec).valid, false);

  // Provider handleWebhook parses event, status, amount, currency, and storeId
  const provider = new LoomaPayPaymentProvider();
  assert.equal(provider.getProviderName(), 'loomapay');

  const eventRes = await provider.handleWebhook(
    payload,
    rawHmac,
    { 'x-looma-event': 'payment.succeeded', 'x-looma-signature-256': rawHmac },
    { secretOverride: secret, toleranceSeconds: 300 }
  );
  assert.equal(eventRes.eventId, 'payment.succeeded:evt_8a4b21c903f1d2e4');
  assert.equal(eventRes.eventType, 'payment.succeeded');
  assert.equal(eventRes.reference, 'ORDER-2026-9042');
  assert.equal(eventRes.status, 'paid');
  assert.equal(eventRes.amount, 32000);
  assert.equal(eventRes.currency, 'USD');
  assert.equal(eventRes.storeId, 'store-looma-1');

  const origClientId = process.env.LOOMA_PAY_OAUTH_CLIENT_ID;
  const origBaseUrl = process.env.LOOMA_PAY_BASE_URL;
  try {
    delete process.env.LOOMA_PAY_BASE_URL;
    assert.throws(
      () => resolveLoomaPayBaseUrl(),
      /LOOMA_PAY_BASE_URL is not configured/,
      'resolveLoomaPayBaseUrl must fail closed without a hardcoded fallback URL'
    );

    process.env.LOOMA_PAY_BASE_URL = 'https://looma-pay.prigidcollection.workers.dev';
    process.env.LOOMA_PAY_OAUTH_CLIENT_ID = 'ca_lp_d376eae19207fba4';
    const authUrl = await provider.getAuthorizationUrl(
      'store-looma-1',
      'state_123',
      'https://looma.prigidcollection.workers.dev/api/payments/oauth/callback'
    );
    const parsedAuth = new URL(authUrl);
    assert.equal(
      parsedAuth.searchParams.get('scope'),
      'account:read payments:write payments:read refunds:write'
    );
    assert.equal(parsedAuth.searchParams.get('scope')?.includes('read_write'), false);
  } finally {
    if (origClientId === undefined) delete process.env.LOOMA_PAY_OAUTH_CLIENT_ID;
    else process.env.LOOMA_PAY_OAUTH_CLIENT_ID = origClientId;
    if (origBaseUrl === undefined) delete process.env.LOOMA_PAY_BASE_URL;
    else process.env.LOOMA_PAY_BASE_URL = origBaseUrl;
  }
});

test('LoomaPayPaymentProvider routes *.workers.dev requests via LOOMA_PAY_SERVICE binding, sends full Commerce customer handoff payload, and fails closed without fallbacks', async () => {
  const wranglerConfig = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'wrangler.commerce-api.jsonc'), 'utf8')
  );
  assert.ok(
    Array.isArray(wranglerConfig.services) &&
      wranglerConfig.services.some(
        (svc: { binding?: string; service?: string }) =>
          svc.binding === 'LOOMA_PAY_SERVICE' && svc.service === 'looma-pay'
      ),
    'wrangler.commerce-api.jsonc must bind LOOMA_PAY_SERVICE to looma-pay worker'
  );

  const commerceWorkerSrc = fs.readFileSync(
    path.join(ROOT, 'commerce/artifacts/api-server/src/worker.ts'),
    'utf8'
  );
  assert.ok(
    commerceWorkerSrc.includes('runWithLoomaPayService(env.LOOMA_PAY_SERVICE'),
    'commerce worker must wire env.LOOMA_PAY_SERVICE via runWithLoomaPayService'
  );

  // Zero-fallback static checks across Commerce + Looma checkout integration
  const loomaPaySrc = fs.readFileSync(
    path.join(ROOT, 'commerce/artifacts/api-server/src/services/payments/LoomaPayPaymentProvider.ts'),
    'utf8'
  );
  const paymentsRouteSrc = fs.readFileSync(
    path.join(ROOT, 'commerce/artifacts/api-server/src/routes/payments.ts'),
    'utf8'
  );
  const marketplaceRouteSrc = fs.readFileSync(
    path.join(ROOT, 'commerce/artifacts/api-server/src/routes/marketplace.ts'),
    'utf8'
  );
  const commerceClientSrc = fs.readFileSync(path.join(ROOT, 'src/services/commerce.ts'), 'utf8');
  assert.equal(loomaPaySrc.includes('DEFAULT_LOOMA_PAY_BASE_URL'), false, 'LoomaPayPaymentProvider must not hardcode a default base URL');
  assert.equal(paymentsRouteSrc.includes('.default("Guest")'), false, 'payments.ts must require explicit customerName instead of defaulting to Guest');
  assert.equal(marketplaceRouteSrc.includes('buyer@looma.app'), false, 'marketplace.ts must not fall back to buyer@looma.app');
  assert.equal(commerceClientSrc.includes('buyer@looma.app'), false, 'commerce.ts must not fall back to buyer@looma.app');
  assert.equal(commerceClientSrc.includes('Looma Buyer'), false, 'commerce.ts must not fall back to Looma Buyer');
  assert.equal(commerceClientSrc.includes('https://looma.app'), false, 'commerce.ts must not fall back to https://looma.app');

  const provider = new LoomaPayPaymentProvider();
  const capturedRequests: Array<{
    url: string;
    method: string;
    headers: Headers;
    body?: Record<string, any>;
  }> = [];
  const origPlatformSecret = process.env.LOOMA_PAY_SECRET_KEY;
  const origBaseUrl = process.env.LOOMA_PAY_BASE_URL;

  const mockService = {
    async fetch(input: RequestInfo | URL | Request, init?: RequestInit): Promise<Response> {
      const req = input instanceof Request ? input : new Request(input, init);
      let parsedBody: Record<string, any> | undefined;
      if (req.method === 'POST') {
        const text = await req.clone().text();
        if (text) {
          parsedBody = JSON.parse(text) as Record<string, any>;
        }
      }
      capturedRequests.push({
        url: req.url,
        method: req.method,
        headers: req.headers,
        body: parsedBody,
      });

      if (req.url.endsWith('/api/payments/initialize')) {
        if (req.headers.get('authorization') === 'Bearer lp_sec_test_bad_merchant') {
          return new Response(JSON.stringify({ error: 'Invalid merchant secret' }), {
            status: 401,
            headers: { 'content-type': 'application/json' },
          });
        }
        return new Response(
          JSON.stringify({
            status: true,
            reference: 'REF-100',
            checkoutUrl: 'http://localhost:3000/checkout/REF-100',
            checkoutPath: '/checkout/REF-100',
            sessionId: 'pi_test_100',
            amount: 1200,
            currency: 'USD',
            iconUrl: 'https://looma-pay.prigidcollection.workers.dev/looma-logo.svg',
            logoUrl: 'https://looma-pay.prigidcollection.workers.dev/api/connect/icon.svg',
          }),
          { status: 201, headers: { 'content-type': 'application/json' } }
        );
      }

      if (req.url.endsWith('/api/connect/account')) {
        return new Response(
          JSON.stringify({
            icon_url: 'https://looma-pay.prigidcollection.workers.dev/looma-logo.svg',
            account: {
              id: 'lp_acct_0a3e3936ee5a86',
              display_name: 'Connected Store',
              default_currency: 'USD',
              logo_url: 'https://looma-pay.prigidcollection.workers.dev/api/connect/icon.svg',
              livemode: false,
            },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }

      if (req.url.includes('/api/payments/verify/')) {
        return new Response(
          JSON.stringify({
            reference: 'REF-100',
            status: 'paid',
            paid: true,
            amount: 1200,
            currency: 'USD',
            transactionId: 'tx_100',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }

      return new Response(JSON.stringify({ error: 'Not found' }), {
        status: 404,
        headers: { 'content-type': 'application/json' },
      });
    },
  };

  const makeLoomaConn = (overrides: {
    id: string;
    storeId: string;
    accountId: string;
    accountName: string;
    accessToken: string;
  }) => ({
    ...overrides,
    provider: 'loomapay' as const,
    status: 'CONNECTED' as const,
    accountEmail: null,
    accountCurrency: 'USD',
    livemode: false,
    refreshToken: null,
    publishableKey: null,
    webhookSecret: null,
    tokenExpiresAt: null,
    scope: null,
    metadata: {},
    isActive: true,
    connectedAt: new Date(),
  });

  try {
    process.env.LOOMA_PAY_BASE_URL = 'https://looma-pay.prigidcollection.workers.dev';
    process.env.LOOMA_PAY_SECRET_KEY = 'lp_sec_test_platform_secret';

    // 0. Fail closed when customerName or customerEmail is missing
    await assert.rejects(
      () =>
        runWithLoomaPayService(mockService, () =>
          provider.initializePayment(
            'store-1',
            makeLoomaConn({
              id: 'conn-1',
              storeId: 'store-1',
              accountId: 'acct_manual_store1',
              accountName: 'Store 1',
              accessToken: 'lp_sec_test_merchant_only',
            }),
            {
              storeId: 'store-1',
              reference: 'REF-MISSING-NAME',
              amount: 1200,
              baseCurrency: 'USD',
              currency: 'USD',
              customerEmail: 'buyer@example.com',
              callbackUrl: 'https://looma.prigidcollection.workers.dev/callback',
            }
          )
        ),
      /Customer name and email are required/
    );
    assert.equal(capturedRequests.length, 0, 'Must reject missing customerName before calling upstream');

    // 1. Direct merchant secret key: routes via Service Binding, sends full Commerce customer handoff payload
    const initDirect = await runWithLoomaPayService(mockService, () =>
      provider.initializePayment(
        'store-1',
        makeLoomaConn({
          id: 'conn-1',
          storeId: 'store-1',
          accountId: 'acct_manual_store1',
          accountName: 'Store 1',
          accessToken: 'lp_sec_test_merchant_only',
        }),
        {
          storeId: 'store-1',
          reference: 'REF-100',
          amount: 1200,
          baseCurrency: 'USD',
          currency: 'USD',
          customerName: 'Ama Mensah',
          customerEmail: 'buyer@example.com',
          customerPhone: '+233201234567',
          shippingAddress: {
            name: 'Ama Mensah',
            phone: '+233201234567',
            address: '14 Oxford St',
            city: 'Accra',
            country: 'Ghana',
            countryCode: 'GH',
          },
          billingAddress: {
            name: 'Ama Mensah',
            address: '14 Oxford St',
            city: 'Accra',
            country: 'Ghana',
          },
          note: 'Leave at reception',
          shippingFeeMinor: 200,
          discountMinor: 100,
          items: [{ productId: 'prod-1', name: 'Kente Tote', price: 11, quantity: 1 }],
          checkoutSource: 'looma_commerce',
          customerIdentity: {
            model: 'looma_account',
            loomaUserId: 'uid_ama_123',
            customerId: 'cust_123',
            businessProfileId: 'bp_1',
          },
          callbackUrl: 'https://looma.prigidcollection.workers.dev/callback',
        }
      )
    );
    assert.equal(
      initDirect.authorizationUrl,
      'https://looma-pay.prigidcollection.workers.dev/checkout/REF-100'
    );
    assert.equal(
      initDirect.iconUrl,
      'https://looma-pay.prigidcollection.workers.dev/looma-logo.svg'
    );
    assert.equal(
      initDirect.logoUrl,
      'https://looma-pay.prigidcollection.workers.dev/api/connect/icon.svg'
    );
    assert.equal(capturedRequests.length, 1);
    assert.equal(capturedRequests[0].headers.get('authorization'), 'Bearer lp_sec_test_merchant_only');
    assert.equal(capturedRequests[0].headers.get('x-looma-secret-key'), 'lp_sec_test_merchant_only');
    assert.equal(capturedRequests[0].headers.get('looma-account'), null);

    const initBody = capturedRequests[0].body;
    assert.ok(initBody, 'initializePayment must send JSON body');
    assert.equal(initBody.customerName, 'Ama Mensah');
    assert.equal(initBody.customerEmail, 'buyer@example.com');
    assert.equal(initBody.email, 'buyer@example.com');
    assert.equal(initBody.customerPhone, '+233201234567');
    assert.equal(initBody.note, 'Leave at reception');
    assert.equal(initBody.shippingMinor, 200);
    assert.equal(initBody.discountMinor, 100);
    assert.equal(initBody.checkoutSource, 'looma_commerce');
    assert.equal(initBody.skipCustomerForm, true);
    assert.deepEqual(initBody.checkoutCustomerFields, []);
    assert.deepEqual(initBody.customerIdentity, {
      model: 'looma_account',
      loomaUserId: 'uid_ama_123',
      customerId: 'cust_123',
      businessProfileId: 'bp_1',
    });
    assert.deepEqual(initBody.lineItems, [
      {
        name: 'Kente Tote',
        quantity: 1,
        unitAmountMinor: 1100,
        totalAmountMinor: 1100,
        productId: 'prod-1',
      },
    ]);
    assert.equal(initBody.shippingAddress?.city, 'Accra');
    assert.equal(initBody.billingAddress?.city, 'Accra');

    // 2. OAuth Connect access token (lp_acct_...): omits X-Looma-Secret-Key and Looma-Account
    await runWithLoomaPayService(mockService, () =>
      provider.verifyPayment(
        'store-2',
        makeLoomaConn({
          id: 'conn-2',
          storeId: 'store-2',
          accountId: 'lp_acct_0a3e3936ee5a86',
          accountName: 'Connected Store',
          accessToken: 'lp_acct_0a3e3936ee5a86',
        }),
        { storeId: 'store-2', reference: 'REF-100' }
      )
    );
    assert.equal(capturedRequests.length, 2);
    assert.equal(capturedRequests[1].headers.get('authorization'), 'Bearer lp_acct_0a3e3936ee5a86');
    assert.equal(capturedRequests[1].headers.get('x-looma-secret-key'), null);
    assert.equal(capturedRequests[1].headers.get('looma-account'), null);

    // 2b. getAccountDetails extracts data.icon_url and data.account.logo_url
    const acctDetails = await runWithLoomaPayService(mockService, () =>
      provider.getAccountDetails(
        'store-2',
        makeLoomaConn({
          id: 'conn-2',
          storeId: 'store-2',
          accountId: 'lp_acct_0a3e3936ee5a86',
          accountName: 'Connected Store',
          accessToken: 'lp_acct_0a3e3936ee5a86',
        })
      )
    );
    assert.equal(
      acctDetails.iconUrl,
      'https://looma-pay.prigidcollection.workers.dev/looma-logo.svg'
    );
    assert.equal(
      acctDetails.logoUrl,
      'https://looma-pay.prigidcollection.workers.dev/api/connect/icon.svg'
    );
    assert.equal(capturedRequests.length, 3);

    // 3. Multi-tenant OAuth platform secret + lp_acct_ accountId: attaches Looma-Account header
    await runWithLoomaPayService(mockService, () =>
      provider.initializePayment(
        'store-3',
        makeLoomaConn({
          id: 'conn-3',
          storeId: 'store-3',
          accountId: 'lp_acct_0a3e3936ee5a86',
          accountName: 'OAuth Platform Store',
          accessToken: 'lp_sec_test_platform_secret',
        }),
        {
          storeId: 'store-3',
          reference: 'REF-100',
          amount: 1200,
          baseCurrency: 'USD',
          currency: 'USD',
          customerName: 'Ama Mensah',
          customerEmail: 'buyer@example.com',
          callbackUrl: 'https://looma.prigidcollection.workers.dev/callback',
        }
      )
    );
    assert.equal(capturedRequests.length, 4);
    assert.equal(capturedRequests[3].headers.get('looma-account'), 'lp_acct_0a3e3936ee5a86');

    // 3b. Standalone secret key with synthetic timestamp accountId (lp_acct_1796094178635): must OMIT Looma-Account
    await runWithLoomaPayService(mockService, () =>
      provider.initializePayment(
        'store-3b',
        makeLoomaConn({
          id: 'conn-3b',
          storeId: 'store-3b',
          accountId: 'lp_acct_1796094178635',
          accountName: 'Primary Business Store',
          accessToken: 'lp_sec_test_platform_secret',
        }),
        {
          storeId: 'store-3b',
          reference: 'REF-100',
          amount: 1200,
          baseCurrency: 'USD',
          currency: 'USD',
          customerName: 'Ama Mensah',
          customerEmail: 'buyer@example.com',
          callbackUrl: 'https://looma.prigidcollection.workers.dev/callback',
        }
      )
    );
    assert.equal(capturedRequests.length, 5);
    assert.equal(capturedRequests[4].headers.get('looma-account'), null);

    // 4. Fail-closed: bad merchant key MUST NOT retry with platform secret key
    await assert.rejects(
      () =>
        runWithLoomaPayService(mockService, () =>
          provider.initializePayment(
            'store-4',
            makeLoomaConn({
              id: 'conn-4',
              storeId: 'store-4',
              accountId: 'acct_manual_store4',
              accountName: 'Broken Store',
              accessToken: 'lp_sec_test_bad_merchant',
            }),
            {
              storeId: 'store-4',
              reference: 'REF-100',
              amount: 1200,
              baseCurrency: 'USD',
              currency: 'USD',
              customerName: 'Ama Mensah',
              customerEmail: 'buyer@example.com',
              callbackUrl: 'https://looma.prigidcollection.workers.dev/callback',
            }
          )
        ),
      /Looma Pay authentication failed/
    );
    assert.equal(
      capturedRequests.length,
      6,
      'Must make exactly one call and never fall back to platform secret key'
    );
  } finally {
    if (origPlatformSecret === undefined) delete process.env.LOOMA_PAY_SECRET_KEY;
    else process.env.LOOMA_PAY_SECRET_KEY = origPlatformSecret;
    if (origBaseUrl === undefined) delete process.env.LOOMA_PAY_BASE_URL;
    else process.env.LOOMA_PAY_BASE_URL = origBaseUrl;
  }
});



