import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMobileAuthBrowserUrl,
  buildMobileAuthDeepLink,
  isValidMobileAuthProvider,
  isValidMobileAuthState,
  MOBILE_AUTH_HANDOFF_TTL_SECONDS,
  openMobileAuthHandoff,
  parseMobileAuthCallbackUrl,
  sealMobileAuthHandoff,
} from './mobileAuthHandoff';

const TEST_SECRET = 'test-mobile-auth-handoff-secret-2026';
const TEST_STATE = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';

test('validates mobile auth providers and state nonces', () => {
  assert.equal(isValidMobileAuthProvider('google'), true);
  assert.equal(isValidMobileAuthProvider('apple'), true);
  assert.equal(isValidMobileAuthProvider('github'), false);

  assert.equal(isValidMobileAuthState(TEST_STATE), true);
  assert.equal(isValidMobileAuthState('too-short'), false);
  assert.equal(isValidMobileAuthState('bad state with spaces 1234567890'), false);
});

test('builds and parses mobile auth browser and deep-link URLs', () => {
  const browserUrl = buildMobileAuthBrowserUrl(
    'https://looma.prigidcollection.workers.dev',
    'google',
    TEST_STATE
  );
  assert.equal(
    browserUrl,
    `https://looma.prigidcollection.workers.dev/mobile-auth?provider=google&state=${TEST_STATE}`
  );

  const sampleHandoff = 'A'.repeat(64);
  const deepLink = buildMobileAuthDeepLink(sampleHandoff, TEST_STATE);
  assert.equal(
    deepLink,
    `com.looma.app://auth-callback?handoff=${sampleHandoff}&state=${TEST_STATE}`
  );

  const parsed = parseMobileAuthCallbackUrl(deepLink);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.handoff, sampleHandoff);
    assert.equal(parsed.state, TEST_STATE);
  }

  const wrongScheme = parseMobileAuthCallbackUrl(
    `https://evil.example/auth-callback?handoff=${sampleHandoff}&state=${TEST_STATE}`
  );
  assert.equal(wrongScheme.ok, false);
});

test('seals and opens AES-256-GCM mobile auth handoff round-trip', async () => {
  const now = 1_760_000_000_000;
  const sealed = await sealMobileAuthHandoff(
    {
      provider: 'google',
      state: TEST_STATE,
      idToken: 'eyJhbGciOiJSUzI1NiJ9.payload.sig',
      accessToken: 'ya29.test-access-token',
    },
    TEST_SECRET,
    now
  );

  assert.equal(sealed.expiresIn, MOBILE_AUTH_HANDOFF_TTL_SECONDS);
  assert.ok(sealed.handoff.length > 48);
  assert.ok(!sealed.handoff.includes('ya29.test-access-token'));

  const opened = await openMobileAuthHandoff(
    sealed.handoff,
    TEST_STATE,
    TEST_SECRET,
    now + 30_000
  );
  assert.equal(opened.ok, true);
  if (opened.ok) {
    assert.equal(opened.provider, 'google');
    assert.equal(opened.idToken, 'eyJhbGciOiJSUzI1NiJ9.payload.sig');
    assert.equal(opened.accessToken, 'ya29.test-access-token');
    assert.equal(opened.jti, sealed.jti);
  }
});

test('rejects mismatched state, tampered ciphertext, wrong secret, and expired handoff', async () => {
  const now = 1_760_000_000_000;
  const sealed = await sealMobileAuthHandoff(
    {
      provider: 'apple',
      state: TEST_STATE,
      idToken: 'apple-id-token-value',
    },
    TEST_SECRET,
    now
  );

  const badState = await openMobileAuthHandoff(
    sealed.handoff,
    'ffffffffffffffffffffffffffffffff',
    TEST_SECRET,
    now + 1000
  );
  assert.equal(badState.ok, false);

  const wrongSecret = await openMobileAuthHandoff(
    sealed.handoff,
    TEST_STATE,
    'different-secret-value-9999',
    now + 1000
  );
  assert.equal(wrongSecret.ok, false);

  const tampered =
    sealed.handoff.slice(0, -2) + (sealed.handoff.endsWith('A') ? 'B' : 'A');
  const tamperedRes = await openMobileAuthHandoff(
    tampered,
    TEST_STATE,
    TEST_SECRET,
    now + 1000
  );
  assert.equal(tamperedRes.ok, false);

  const expired = await openMobileAuthHandoff(
    sealed.handoff,
    TEST_STATE,
    TEST_SECRET,
    now + (MOBILE_AUTH_HANDOFF_TTL_SECONDS + 5) * 1000
  );
  assert.equal(expired.ok, false);
});
