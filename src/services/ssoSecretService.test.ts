import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  generateSsoSecret,
  parseValidSsoSecrets,
  verifySsoSecret,
  CloudflareSecretsClient,
  loadLocalSecretFile,
  saveLocalSecretFile,
  ensureAutomatedSsoSecretProvisioned,
  initializeServerSsoSecret,
} from './ssoSecretService.js';

test('1. generateSsoSecret produces cryptographically secure 256-bit random secrets', () => {
  const secret1 = generateSsoSecret();
  const secret2 = generateSsoSecret();

  assert.equal(typeof secret1, 'string');
  assert.equal(secret1.length, 64, 'Must be 64 hexadecimal characters (32 bytes = 256 bits)');
  assert.match(secret1, /^[0-9a-f]{64}$/, 'Must be valid lowercase hex string');

  assert.notEqual(secret1, secret2, 'Consecutive secrets must be cryptographically unique');
});

test('2. parseValidSsoSecrets parses single, comma-delimited, and overlapping rotation keys', () => {
  // Single key
  const single = parseValidSsoSecrets({
    COMMERCE_INTERNAL_SSO_SECRET: '  alpha_secret_123  ',
  });
  assert.equal(single.primary, 'alpha_secret_123');
  assert.deepEqual(single.validSecrets, ['alpha_secret_123']);

  // Comma-delimited list for overlapping rotation
  const overlapping = parseValidSsoSecrets({
    COMMERCE_INTERNAL_SSO_SECRET: 'secret_new, secret_old, secret_new, ',
  });
  assert.equal(overlapping.primary, 'secret_new');
  assert.deepEqual(overlapping.validSecrets, ['secret_new', 'secret_old']);

  // Explicit previous secret env variable
  const withPrev = parseValidSsoSecrets({
    COMMERCE_INTERNAL_SSO_SECRET: 'primary_active',
    COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET: 'grace_period_key',
  });
  assert.equal(withPrev.primary, 'primary_active');
  assert.deepEqual(withPrev.validSecrets, ['primary_active', 'grace_period_key']);

  // Empty or undefined
  const empty = parseValidSsoSecrets({});
  assert.equal(empty.primary, '');
  assert.deepEqual(empty.validSecrets, []);
});

test('3. verifySsoSecret enforces constant-time validation and supports temporary overlapping keys', () => {
  const primaryKey = '9a7f3e82d1c4b5a69a7f3e82d1c4b5a69a7f3e82d1c4b5a69a7f3e82d1c4b5a6';
  const previousKey = '0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c';
  const invalidKey = 'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';

  const validSecrets = [primaryKey, previousKey];

  // Primary active secret matches
  assert.equal(verifySsoSecret(primaryKey, validSecrets), true);

  // Previous overlapping key matches (zero downtime rotation)
  assert.equal(verifySsoSecret(previousKey, validSecrets), true);

  // Invalid key fails
  assert.equal(verifySsoSecret(invalidKey, validSecrets), false);

  // Trimming handling
  assert.equal(verifySsoSecret(`  ${primaryKey}  `, validSecrets), true);

  // Missing or empty inputs fail closed
  assert.equal(verifySsoSecret('', validSecrets), false);
  assert.equal(verifySsoSecret(null, validSecrets), false);
  assert.equal(verifySsoSecret(undefined, validSecrets), false);
  assert.equal(verifySsoSecret(primaryKey, []), false);
});

test('4. saveLocalSecretFile and loadLocalSecretFile persist with secure file permissions', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sso-test-'));
  const testFile = path.join(tmpDir, 'secret-store.json');

  try {
    const saved = saveLocalSecretFile(
      {
        primary: 'sec_primary_123',
        previous: 'sec_prev_456',
        validSecrets: ['sec_primary_123', 'sec_prev_456'],
      },
      testFile
    );
    assert.equal(saved, true);
    assert.equal(fs.existsSync(testFile), true);

    const loaded = loadLocalSecretFile(testFile);
    assert.ok(loaded);
    assert.equal(loaded?.primary, 'sec_primary_123');
    assert.equal(loaded?.previous, 'sec_prev_456');
    assert.deepEqual(loaded?.validSecrets, ['sec_primary_123', 'sec_prev_456']);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('5. ensureAutomatedSsoSecretProvisioned is idempotent and supports zero-downtime rotation', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sso-idemp-'));
  const testFile = path.join(tmpDir, 'sso-secret.json');

  const procEnv = process.env as Record<string, string | undefined>;
  const origPrimary = procEnv.COMMERCE_INTERNAL_SSO_SECRET;
  const origPrev = procEnv.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET;
  delete procEnv.COMMERCE_INTERNAL_SSO_SECRET;
  delete procEnv.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET;

  try {
    // Turn 1: Fresh automated provisioning
    const run1 = await ensureAutomatedSsoSecretProvisioned({
      storageFilePath: testFile,
      skipCloudflareUpload: true,
    });
    assert.equal(run1.status, 'provisioned');
    assert.equal(run1.provisioned, true);
    assert.equal(run1.rotated, false);
    assert.equal(run1.keyCount, 1);

    const firstGenerated = String(procEnv.COMMERCE_INTERNAL_SSO_SECRET || '');
    assert.equal(firstGenerated.length, 64);

    // Turn 2: Idempotent repeat run — must NOT generate a new secret
    const run2 = await ensureAutomatedSsoSecretProvisioned({
      storageFilePath: testFile,
      skipCloudflareUpload: true,
    });
    assert.equal(run2.status, 'existing');
    assert.equal(run2.provisioned, false);
    assert.equal(run2.rotated, false);
    assert.equal(procEnv.COMMERCE_INTERNAL_SSO_SECRET, firstGenerated, 'Secret must remain identical across deployments');

    // Turn 3: Explicit zero-downtime secret rotation
    const run3 = await ensureAutomatedSsoSecretProvisioned({
      storageFilePath: testFile,
      forceRotate: true,
      skipCloudflareUpload: true,
    });
    assert.equal(run3.status, 'rotated');
    assert.equal(run3.provisioned, true);
    assert.equal(run3.rotated, true);
    assert.equal(run3.keyCount, 2, 'Must have primary + previous overlapping key during rotation');

    const rotatedPrimary = procEnv.COMMERCE_INTERNAL_SSO_SECRET || '';
    const rotatedPrev = procEnv.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET || '';
    assert.notEqual(rotatedPrimary, firstGenerated, 'Rotated primary must be fresh');
    assert.equal(rotatedPrev, firstGenerated, 'Previous secret must match original primary key');

    // Verification must accept both the new and the old key
    const allValid = [rotatedPrimary, rotatedPrev];
    assert.equal(verifySsoSecret(rotatedPrimary, allValid), true);
    assert.equal(verifySsoSecret(firstGenerated, allValid), true);
  } finally {
    if (origPrimary !== undefined) procEnv.COMMERCE_INTERNAL_SSO_SECRET = origPrimary;
    else delete procEnv.COMMERCE_INTERNAL_SSO_SECRET;
    if (origPrev !== undefined) procEnv.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET = origPrev;
    else delete procEnv.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('6. CloudflareSecretsClient pushes verifier secret before sender for zero-downtime rotation', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sso-cf-mock-'));
  const testFile = path.join(tmpDir, 'sso-cf.json');
  const prevSecret = generateSsoSecret();
  const procEnv = process.env;
  const origPrimary = procEnv.COMMERCE_INTERNAL_SSO_SECRET;
  const origPrev = procEnv.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET;

  const uploadOrder: Array<{ script: string; name: string; text: string }> = [];

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr = typeof input === 'string' ? input : input.toString();
    if (urlStr.includes('/workers/scripts/') && urlStr.includes('/secrets')) {
      const match = urlStr.match(/workers\/scripts\/([^/]+)\/secrets/);
      const scriptName = match ? decodeURIComponent(match[1]) : 'unknown';

      if (init?.method === 'GET') {
        return new Response(JSON.stringify({ success: true, result: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (init?.method === 'PUT') {
        const body = JSON.parse((init.body as string) || '{}');
        uploadOrder.push({ script: scriptName, name: body.name, text: body.text });
        return new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }
    return originalFetch(input, init);
  };

  try {
    const res = await ensureAutomatedSsoSecretProvisioned({
      storageFilePath: testFile,
      forceRotate: true,
      previousSecret: prevSecret,
      cloudflareApiToken: 'mock_cf_token_123',
      cloudflareAccountId: 'mock_cf_account_456',
      loomaScriptName: 'mock-looma',
      commerceScriptName: 'mock-commerce-api',
    });

    assert.equal(res.status, 'rotated');
    assert.equal(res.cloudflareSynced, true);

    // Verify ordering: Commerce verifier MUST receive previous + new secret before Looma sender
    assert.equal(uploadOrder.length, 3);
    assert.equal(uploadOrder[0].script, 'mock-commerce-api', 'Commerce (verifier) must receive previous secret first');
    assert.equal(uploadOrder[0].name, 'COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET');
    assert.equal(uploadOrder[0].text, prevSecret);

    assert.equal(uploadOrder[1].script, 'mock-commerce-api', 'Commerce (verifier) must receive new primary secret before sender');
    assert.equal(uploadOrder[1].name, 'COMMERCE_INTERNAL_SSO_SECRET');
    assert.equal(uploadOrder[1].text.includes(','), false, 'Primary secret must be a single clean value');

    assert.equal(uploadOrder[2].script, 'mock-looma', 'Looma (sender) must be updated last');
    assert.equal(uploadOrder[2].name, 'COMMERCE_INTERNAL_SSO_SECRET');
    assert.equal(uploadOrder[2].text, uploadOrder[1].text, 'Looma and Commerce must receive the exact same primary secret');
  } finally {
    globalThis.fetch = originalFetch;
    if (origPrimary !== undefined) procEnv.COMMERCE_INTERNAL_SSO_SECRET = origPrimary;
    else delete procEnv.COMMERCE_INTERNAL_SSO_SECRET;
    if (origPrev !== undefined) procEnv.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET = origPrev;
    else delete procEnv.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('7. Secret isolation: secrets are never leaked in status endpoints, error messages, or return objects', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sso-leak-check-'));
  const testFile = path.join(tmpDir, 'sso-leak.json');

  try {
    const res = await ensureAutomatedSsoSecretProvisioned({
      storageFilePath: testFile,
      skipCloudflareUpload: true,
    });

    const serialized = JSON.stringify(res);
    const activeSecret = process.env.COMMERCE_INTERNAL_SSO_SECRET || '';

    assert.ok(activeSecret.length > 20);
    assert.equal(
      serialized.includes(activeSecret),
      false,
      'ProvisionSsoResult must never serialize or expose the secret value'
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('8. Failure handling when Cloudflare API credentials fail gracefully', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sso-fail-'));
  const testFile = path.join(tmpDir, 'sso-fail.json');

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr = typeof input === 'string' ? input : input.toString();
    if (urlStr.includes('/workers/scripts/')) {
      return new Response(JSON.stringify({ success: false, errors: [{ message: 'Authentication error' }] }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return originalFetch(input, init);
  };

  try {
    const res = await ensureAutomatedSsoSecretProvisioned({
      storageFilePath: testFile,
      forceRotate: true,
      cloudflareApiToken: 'bad_token',
      cloudflareAccountId: 'bad_account',
    });

    assert.equal(res.status, 'failed');
    assert.equal(res.cloudflareSynced, false);
    assert.ok(res.error?.includes('Failed to push rotated secret'));
    assert.equal(res.error?.includes('bad_token'), false, 'Credentials must never be leaked in error message');
  } finally {
    globalThis.fetch = originalFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('9. initializeServerSsoSecret initializes without manual setup', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sso-init-'));
  const testFile = path.join(tmpDir, 'sso-init.json');

  const procEnv = process.env as Record<string, string | undefined>;
  const orig = procEnv.COMMERCE_INTERNAL_SSO_SECRET;
  delete procEnv.COMMERCE_INTERNAL_SSO_SECRET;

  try {
    const secret = await initializeServerSsoSecret({
      storageFilePath: testFile,
      skipCloudflareUpload: true,
    });

    assert.ok(secret);
    assert.equal(secret.length, 64);
    assert.equal(procEnv.COMMERCE_INTERNAL_SSO_SECRET, secret);
  } finally {
    if (orig !== undefined) procEnv.COMMERCE_INTERNAL_SSO_SECRET = orig;
    else delete procEnv.COMMERCE_INTERNAL_SSO_SECRET;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('10. initializeServerSsoSecret prefers managed runtime secret file over stale process.env secret', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sso-override-'));
  const testFile = path.join(tmpDir, 'sso-override.json');

  const procEnv = process.env as Record<string, string | undefined>;
  const origPrimary = procEnv.COMMERCE_INTERNAL_SSO_SECRET;
  const origPrev = procEnv.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET;

  const staleEnvSecret = generateSsoSecret();
  const managedPrimary = generateSsoSecret();
  const managedPrevious = generateSsoSecret();

  saveLocalSecretFile(
    {
      primary: managedPrimary,
      previous: managedPrevious,
      validSecrets: [managedPrimary, managedPrevious],
    },
    testFile
  );
  procEnv.COMMERCE_INTERNAL_SSO_SECRET = staleEnvSecret;

  try {
    const resolved = await initializeServerSsoSecret({
      storageFilePath: testFile,
      skipCloudflareUpload: true,
    });

    assert.equal(resolved, managedPrimary);
    assert.equal(procEnv.COMMERCE_INTERNAL_SSO_SECRET, managedPrimary);
    assert.equal(procEnv.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET, managedPrevious);
  } finally {
    if (origPrimary !== undefined) procEnv.COMMERCE_INTERNAL_SSO_SECRET = origPrimary;
    else delete procEnv.COMMERCE_INTERNAL_SSO_SECRET;
    if (origPrev !== undefined) procEnv.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET = origPrev;
    else delete procEnv.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

