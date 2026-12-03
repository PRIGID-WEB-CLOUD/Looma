import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface ValidSsoSecrets {
  primary: string;
  validSecrets: string[];
}

export interface ProvisionSsoOptions {
  forceRotate?: boolean;
  previousSecret?: string;
  cloudflareApiToken?: string;
  cloudflareAccountId?: string;
  loomaScriptName?: string;
  commerceScriptName?: string;
  storageFilePath?: string;
  skipCloudflareUpload?: boolean;
}

export interface ProvisionSsoResult {
  status: 'existing' | 'provisioned' | 'rotated' | 'skipped' | 'failed';
  provisioned: boolean;
  rotated: boolean;
  keyCount: number;
  message: string;
  cloudflareSynced?: boolean;
  storagePersisted?: boolean;
  error?: string;
}

const DEFAULT_LOOMA_SCRIPT = 'looma';
const DEFAULT_COMMERCE_SCRIPT = 'looma-commerce-api';
const DEFAULT_RUNTIME_SECRET_FILE = '.runtime/sso-secret.json';

/**
 * Generates a cryptographically secure 256-bit (32 bytes) random secret.
 * Returned as a 64-character lowercase hexadecimal string.
 */
export function generateSsoSecret(): string {
  if (typeof crypto.randomBytes === 'function') {
    return crypto.randomBytes(32).toString('hex');
  }
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Extracts and parses all valid SSO secrets from environment or configuration objects.
 * Supports:
 * - Single secret string: `COMMERCE_INTERNAL_SSO_SECRET="secret1"`
 * - Comma-delimited list for overlapping rotation: `COMMERCE_INTERNAL_SSO_SECRET="secret_new,secret_old"`
 * - Explicit previous secret variable: `COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET="secret_old"`
 *
 * Always returns the first active key as `primary` and all unique non-empty keys in `validSecrets`.
 */
export function parseValidSsoSecrets(
  env?: Record<string, unknown> | NodeJS.ProcessEnv
): ValidSsoSecrets {
  const safeEnv = (env || {}) as Record<string, unknown>;
  const rawPrimary =
    typeof safeEnv.COMMERCE_INTERNAL_SSO_SECRET === 'string'
      ? safeEnv.COMMERCE_INTERNAL_SSO_SECRET
      : '';
  const rawPrevious =
    typeof safeEnv.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET === 'string'
      ? safeEnv.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET
      : '';

  const candidates: string[] = [];

  // Parse comma-delimited strings or individual secrets
  for (const raw of [rawPrimary, rawPrevious]) {
    if (!raw) continue;
    const parts = raw.split(',');
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed && !candidates.includes(trimmed)) {
        candidates.push(trimmed);
      }
    }
  }

  const primary = candidates[0] || '';
  return {
    primary,
    validSecrets: candidates,
  };
}

/**
 * Hashes a string using SHA-256 for uniform length comparison.
 */
function sha256Buffer(val: string): Buffer {
  return crypto.createHash('sha256').update(val, 'utf8').digest();
}

/**
 * Constant-time comparison between a provided secret and all configured valid secrets.
 * Supports temporary overlapping keys: returns true if `providedSecret` matches ANY
 * valid active secret in `validSecrets`.
 *
 * Never leaks the secrets or timing information.
 */
export function verifySsoSecret(
  providedSecret: string | null | undefined,
  validSecrets: string[]
): boolean {
  if (typeof providedSecret !== 'string') return false;
  const trimmedProvided = providedSecret.trim();
  if (!trimmedProvided || !Array.isArray(validSecrets) || validSecrets.length === 0) {
    return false;
  }

  const providedHash = sha256Buffer(trimmedProvided);
  let matched = false;

  for (const candidate of validSecrets) {
    if (typeof candidate !== 'string') continue;
    const trimmedCandidate = candidate.trim();
    if (!trimmedCandidate) continue;

    const candidateHash = sha256Buffer(trimmedCandidate);
    if (
      providedHash.length === candidateHash.length &&
      crypto.timingSafeEqual(providedHash, candidateHash)
    ) {
      matched = true;
      // Do not return early to maintain timing consistency across candidate count
    }
  }

  return matched;
}

/**
 * Interface to Cloudflare Workers Secrets API.
 * Uses Cloudflare v4 REST API to manage Worker script secrets.
 */
export class CloudflareSecretsClient {
  private apiToken: string;
  private accountId: string;
  private baseUrl: string;

  constructor(options?: { apiToken?: string; accountId?: string; baseUrl?: string }) {
    this.apiToken = (
      options?.apiToken ||
      process.env.CLOUDFLARE_API_TOKEN ||
      process.env.CF_API_TOKEN ||
      ''
    ).trim();
    this.accountId = (
      options?.accountId ||
      process.env.CLOUDFLARE_ACCOUNT_ID ||
      process.env.CF_ACCOUNT_ID ||
      ''
    ).trim();
    this.baseUrl = (options?.baseUrl || 'https://api.cloudflare.com/client/v4').replace(/\/+$/, '');
  }

  public isConfigured(): boolean {
    return Boolean(this.apiToken && this.accountId);
  }

  /**
   * Lists the secret names present on a specific Worker script.
   */
  public async listSecrets(scriptName: string): Promise<string[]> {
    if (!this.isConfigured()) return [];
    try {
      const url = `${this.baseUrl}/accounts/${this.accountId}/workers/scripts/${encodeURIComponent(scriptName)}/secrets`;
      const res = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
      });
      if (!res.ok) {
        return [];
      }
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        result?: Array<{ name: string; type?: string }>;
      };
      if (data.success && Array.isArray(data.result)) {
        return data.result.map((s) => s.name);
      }
      return [];
    } catch {
      return [];
    }
  }

  /**
   * Puts/updates a secret on a specific Worker script.
   */
  public async putSecret(scriptName: string, name: string, secretText: string): Promise<boolean> {
    if (!this.isConfigured()) {
      throw new Error('Cloudflare API credentials (token + account ID) are not configured.');
    }
    const url = `${this.baseUrl}/accounts/${this.accountId}/workers/scripts/${encodeURIComponent(scriptName)}/secrets`;
    const res = await fetch(url, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${this.apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name,
        text: secretText,
        type: 'secret_text',
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(
        `Failed to put secret '${name}' on script '${scriptName}' (HTTP ${res.status}): ${body.slice(0, 200)}`
      );
    }
    const data = (await res.json().catch(() => ({}))) as { success?: boolean };
    return Boolean(data.success);
  }
}

interface LocalRuntimeSecretPayload {
  primary: string;
  previous?: string;
  validSecrets: string[];
  updatedAtMs: number;
}

function resolveStoragePath(explicitPath?: string): string {
  if (explicitPath) return path.resolve(explicitPath);
  const envPath = (process.env.SSO_SECRET_STORAGE_PATH || '').trim();
  if (envPath) return path.resolve(envPath);
  return path.resolve(process.cwd(), DEFAULT_RUNTIME_SECRET_FILE);
}

/**
 * Loads cached SSO secrets from secure local file storage if available.
 */
export function loadLocalSecretFile(filePath?: string): LocalRuntimeSecretPayload | null {
  const target = resolveStoragePath(filePath);
  try {
    if (!fs.existsSync(target)) return null;
    const content = fs.readFileSync(target, 'utf8');
    const parsed = JSON.parse(content) as LocalRuntimeSecretPayload;
    if (parsed && typeof parsed.primary === 'string' && parsed.primary.trim()) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Persists SSO secrets to secure local file storage with restricted permissions (0o600).
 */
export function saveLocalSecretFile(
  payload: { primary: string; previous?: string; validSecrets: string[] },
  filePath?: string
): boolean {
  const target = resolveStoragePath(filePath);
  try {
    const dir = path.dirname(target);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const toSave: LocalRuntimeSecretPayload = {
      primary: payload.primary,
      previous: payload.previous,
      validSecrets: payload.validSecrets,
      updatedAtMs: Date.now(),
    };
    fs.writeFileSync(target, JSON.stringify(toSave, null, 2), { mode: 0o600, encoding: 'utf8' });
    return true;
  } catch {
    return false;
  }
}

/**
 * Ensures that the internal SSO secret is automatically provisioned for both Looma and Looma Commerce.
 *
 * Requirements fulfilled:
 * 1. Cryptographically secure 256-bit random secret generation.
 * 2. Idempotent: does not overwrite or regenerate secrets if already present unless `forceRotate: true`.
 * 3. Supports zero-downtime secret rotation with overlapping keys (updates Commerce verifier first, then Looma sender).
 * 4. Pushes secrets to Cloudflare Secrets API when credentials available.
 * 5. Persists to secure local runtime file so Node.js processes never require manual env var configuration.
 * 6. Never exposes secrets in logs or return objects.
 */
export async function ensureAutomatedSsoSecretProvisioned(
  options: ProvisionSsoOptions = {}
): Promise<ProvisionSsoResult> {
  const loomaScript = options.loomaScriptName || DEFAULT_LOOMA_SCRIPT;
  const commerceScript = options.commerceScriptName || DEFAULT_COMMERCE_SCRIPT;
  const cfClient = new CloudflareSecretsClient({
    apiToken: options.cloudflareApiToken,
    accountId: options.cloudflareAccountId,
  });

  const currentLocal = loadLocalSecretFile(options.storageFilePath);
  const currentEnv = parseValidSsoSecrets(process.env);
  const existingPrimary = currentLocal?.primary || currentEnv.primary || '';

  // Step 1: Idempotency check (unless rotation is explicitly requested)
  if (!options.forceRotate && existingPrimary) {
    // If Cloudflare is configured, ensure secrets exist on both scripts
    if (cfClient.isConfigured() && !options.skipCloudflareUpload) {
      const [loomaSecrets, commerceSecrets] = await Promise.all([
        cfClient.listSecrets(loomaScript),
        cfClient.listSecrets(commerceScript),
      ]);
      const loomaHasIt = loomaSecrets.includes('COMMERCE_INTERNAL_SSO_SECRET');
      const commerceHasIt = commerceSecrets.includes('COMMERCE_INTERNAL_SSO_SECRET');

      if (loomaHasIt && commerceHasIt) {
        return {
          status: 'existing',
          provisioned: false,
          rotated: false,
          keyCount: currentEnv.validSecrets.length || 1,
          cloudflareSynced: true,
          storagePersisted: Boolean(currentLocal),
          message: 'Internal SSO secret is already provisioned and synchronized on Cloudflare Workers.',
        };
      }
    } else {
      // In local/Node environment, secret already present
      return {
        status: 'existing',
        provisioned: false,
        rotated: false,
        keyCount: currentEnv.validSecrets.length || 1,
        cloudflareSynced: false,
        storagePersisted: Boolean(currentLocal),
        message: 'Internal SSO secret is already provisioned in local runtime environment.',
      };
    }
  }

  // Step 2: Determine secrets to set
  let newPrimary: string;
  let previousSecret: string | undefined;
  let isRotation = false;

  if (options.forceRotate) {
    newPrimary = generateSsoSecret();
    previousSecret = options.previousSecret || existingPrimary || undefined;
    isRotation = true;
  } else if (existingPrimary) {
    // Sync existing primary secret to Cloudflare if it was missing from one of the scripts
    newPrimary = existingPrimary;
    previousSecret = options.previousSecret || currentEnv.validSecrets[1] || currentLocal?.previous;
  } else {
    // Fresh provisioning
    newPrimary = generateSsoSecret();
    previousSecret = undefined;
  }

  const validSecrets = previousSecret ? [newPrimary, previousSecret] : [newPrimary];

  let cloudflareSynced = false;
  if (cfClient.isConfigured() && !options.skipCloudflareUpload) {
    try {
      // ORDER IS CRITICAL FOR ZERO DOWNTIME ROTATION:
      // 1. Update Commerce (the verifier) FIRST with the previous secret (for overlap)
      //    and the new primary secret. Keeping COMMERCE_INTERNAL_SSO_SECRET as a single
      //    clean secret guarantees compatibility with both legacy and overlapping verifiers.
      if (previousSecret) {
        await cfClient.putSecret(
          commerceScript,
          'COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET',
          previousSecret
        );
      }
      await cfClient.putSecret(commerceScript, 'COMMERCE_INTERNAL_SSO_SECRET', newPrimary);

      // 2. Update Looma (the sender) SECOND with newPrimary.
      //    Looma immediately sends newPrimary, and Commerce recognizes both newPrimary and previousSecret.
      await cfClient.putSecret(loomaScript, 'COMMERCE_INTERNAL_SSO_SECRET', newPrimary);
      cloudflareSynced = true;
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      return {
        status: 'failed',
        provisioned: false,
        rotated: false,
        keyCount: 0,
        cloudflareSynced: false,
        error: `Failed to push ${isRotation ? 'rotated' : 'provisioned'} secret to Cloudflare: ${errMsg}`,
        message: isRotation ? 'Cloudflare secret rotation failed.' : 'Cloudflare secret provisioning failed.',
      };
    }
  }

  // Step 3: Persist to secure local runtime file & current process.env
  process.env.COMMERCE_INTERNAL_SSO_SECRET = newPrimary;
  if (previousSecret) {
    process.env.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET = previousSecret;
  }

  const storagePersisted = saveLocalSecretFile(
    {
      primary: newPrimary,
      previous: previousSecret,
      validSecrets,
    },
    options.storageFilePath
  );

  return {
    status: isRotation ? 'rotated' : 'provisioned',
    provisioned: true,
    rotated: isRotation,
    keyCount: validSecrets.length,
    cloudflareSynced,
    storagePersisted,
    message: isRotation
      ? 'Successfully rotated internal SSO secret with overlapping key support (zero downtime).'
      : 'Successfully generated and provisioned cryptographically secure internal SSO secret.',
  };
}

/**
 * Startup helper for Node.js servers (such as `server.ts`).
 * Automatically resolves or provisions a secure SSO secret so that administrators
 * never have to manually edit or configure `COMMERCE_INTERNAL_SSO_SECRET`.
 */
export async function initializeServerSsoSecret(options?: {
  storageFilePath?: string;
  skipCloudflareUpload?: boolean;
}): Promise<string> {
  // 1. Prefer managed local runtime secret store (synchronized with Cloudflare Workers)
  const local = loadLocalSecretFile(options?.storageFilePath);
  if (local?.primary && local.primary !== 'dev_sso_internal_secret') {
    process.env.COMMERCE_INTERNAL_SSO_SECRET = local.primary;
    if (local.previous) {
      process.env.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET = local.previous;
    } else {
      delete process.env.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET;
    }
    return local.primary;
  }

  // 2. Otherwise use process.env if configured
  const envSecrets = parseValidSsoSecrets(process.env);
  if (envSecrets.primary && envSecrets.primary !== 'dev_sso_internal_secret') {
    return envSecrets.primary;
  }

  // 3. Otherwise, automatically provision a fresh secure secret
  const res = await ensureAutomatedSsoSecretProvisioned({
    forceRotate: false,
    storageFilePath: options?.storageFilePath,
    skipCloudflareUpload: options?.skipCloudflareUpload,
  });

  return process.env.COMMERCE_INTERNAL_SSO_SECRET || '';
}
