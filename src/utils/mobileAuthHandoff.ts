export type MobileAuthProvider = 'google' | 'apple';

export const MOBILE_AUTH_CALLBACK_SCHEME = 'com.looma.app';
export const MOBILE_AUTH_CALLBACK_HOST = 'auth-callback';
export const MOBILE_AUTH_HANDOFF_TTL_SECONDS = 120;
export const MOBILE_AUTH_ROUTE_PATH = '/mobile-auth';

export interface MobileAuthCredentials {
  provider: MobileAuthProvider;
  idToken?: string;
  accessToken?: string;
}

interface SealedMobileAuthEnvelope {
  kind: 'mobile-auth-handoff';
  provider: MobileAuthProvider;
  state: string;
  jti: string;
  idToken?: string;
  accessToken?: string;
  exp: number;
}

export function isValidMobileAuthProvider(value: unknown): value is MobileAuthProvider {
  return value === 'google' || value === 'apple';
}

export function isValidMobileAuthState(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{24,128}$/.test(value);
}

function normalizeOptionalToken(value: unknown, maxLength: number = 8192): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return undefined;
  return trimmed;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array | null {
  if (typeof input !== 'string' || !/^[A-Za-z0-9_-]+$/.test(input)) {
    return null;
  }
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  try {
    const binary = atob(padded + '='.repeat(padLen));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  const maxLen = Math.max(aBytes.length, bBytes.length);
  let diff = aBytes.length ^ bBytes.length;
  for (let i = 0; i < maxLen; i += 1) {
    diff |= (aBytes[i] ?? 0) ^ (bBytes[i] ?? 0);
  }
  return diff === 0;
}

function generateRandomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function deriveAesKey(secret: string): Promise<CryptoKey> {
  if (typeof secret !== 'string' || secret.trim().length < 8) {
    throw new Error('Mobile auth handoff secret is not configured.');
  }
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`looma-mobile-auth-aes:${secret}`)
  );
  return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt',
  ]);
}

export function buildMobileAuthBrowserUrl(
  origin: string,
  provider: MobileAuthProvider,
  state: string
): string {
  if (!isValidMobileAuthProvider(provider)) {
    throw new Error('Unsupported mobile auth provider.');
  }
  if (!isValidMobileAuthState(state)) {
    throw new Error('Invalid mobile auth state nonce.');
  }
  const base = new URL(origin);
  if (base.protocol !== 'https:' && base.protocol !== 'http:') {
    throw new Error('Mobile auth origin must use HTTP(S).');
  }
  const target = new URL(MOBILE_AUTH_ROUTE_PATH, base.origin);
  target.searchParams.set('provider', provider);
  target.searchParams.set('state', state);
  return target.toString();
}

export function buildMobileAuthDeepLink(handoff: string, state: string): string {
  if (!handoff || typeof handoff !== 'string' || !/^[A-Za-z0-9_-]{32,16384}$/.test(handoff)) {
    throw new Error('Invalid mobile auth handoff payload.');
  }
  if (!isValidMobileAuthState(state)) {
    throw new Error('Invalid mobile auth state nonce.');
  }
  const params = new URLSearchParams({ handoff, state });
  return `${MOBILE_AUTH_CALLBACK_SCHEME}://${MOBILE_AUTH_CALLBACK_HOST}?${params.toString()}`;
}

export function parseMobileAuthCallbackUrl(
  rawUrl: string
): { ok: true; handoff: string; state: string } | { ok: false; error: string } {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { ok: false, error: 'Missing mobile auth callback URL.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: 'Malformed mobile auth callback URL.' };
  }
  const expectedProtocol = `${MOBILE_AUTH_CALLBACK_SCHEME}:`;
  if (parsed.protocol.toLowerCase() !== expectedProtocol || parsed.hostname.toLowerCase() !== MOBILE_AUTH_CALLBACK_HOST) {
    return { ok: false, error: 'Unexpected mobile auth callback target.' };
  }
  const handoff = (parsed.searchParams.get('handoff') || '').trim();
  const state = (parsed.searchParams.get('state') || '').trim();
  if (!handoff || !/^[A-Za-z0-9_-]{32,16384}$/.test(handoff)) {
    return { ok: false, error: 'Missing or invalid handoff token in callback URL.' };
  }
  if (!isValidMobileAuthState(state)) {
    return { ok: false, error: 'Missing or invalid state nonce in callback URL.' };
  }
  return { ok: true, handoff, state };
}

export async function sealMobileAuthHandoff(
  input: {
    provider: unknown;
    state: unknown;
    idToken?: unknown;
    accessToken?: unknown;
  },
  secret: string,
  nowMs: number = Date.now()
): Promise<{ handoff: string; jti: string; expiresIn: number }> {
  if (!isValidMobileAuthProvider(input.provider)) {
    throw new Error('Unsupported authentication provider.');
  }
  if (!isValidMobileAuthState(input.state)) {
    throw new Error('Invalid authentication state nonce.');
  }
  const idToken = normalizeOptionalToken(input.idToken);
  const accessToken = normalizeOptionalToken(input.accessToken);
  if (!idToken && !accessToken) {
    throw new Error('Missing OAuth credential token.');
  }

  const jti = generateRandomHex(16);
  const envelope: SealedMobileAuthEnvelope = {
    kind: 'mobile-auth-handoff',
    provider: input.provider,
    state: input.state,
    jti,
    ...(idToken ? { idToken } : {}),
    ...(accessToken ? { accessToken } : {}),
    exp: Math.floor(nowMs / 1000) + MOBILE_AUTH_HANDOFF_TTL_SECONDS,
  };

  const key = await deriveAesKey(secret);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const plaintext = new TextEncoder().encode(JSON.stringify(envelope));
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext)
  );

  const combined = new Uint8Array(iv.length + encrypted.length);
  combined.set(iv, 0);
  combined.set(encrypted, iv.length);

  return {
    handoff: bytesToBase64Url(combined),
    jti,
    expiresIn: MOBILE_AUTH_HANDOFF_TTL_SECONDS,
  };
}

export async function openMobileAuthHandoff(
  handoff: unknown,
  expectedState: unknown,
  secret: string,
  nowMs: number = Date.now()
): Promise<
  | {
      ok: true;
      provider: MobileAuthProvider;
      idToken?: string;
      accessToken?: string;
      jti: string;
    }
  | { ok: false; error: string }
> {
  if (typeof handoff !== 'string' || handoff.length < 32 || handoff.length > 16384) {
    return { ok: false, error: 'Invalid mobile auth handoff token.' };
  }
  if (!isValidMobileAuthState(expectedState)) {
    return { ok: false, error: 'Invalid authentication state nonce.' };
  }
  const combined = base64UrlToBytes(handoff);
  if (!combined || combined.length <= 28) {
    return { ok: false, error: 'Malformed mobile auth handoff token.' };
  }

  try {
    const key = await deriveAesKey(secret);
    const iv = combined.slice(0, 12);
    const ciphertext = combined.slice(12);
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    );
    const parsed = JSON.parse(
      new TextDecoder().decode(decrypted)
    ) as Partial<SealedMobileAuthEnvelope>;

    if (
      !parsed ||
      parsed.kind !== 'mobile-auth-handoff' ||
      !isValidMobileAuthProvider(parsed.provider) ||
      !isValidMobileAuthState(parsed.state) ||
      typeof parsed.jti !== 'string' ||
      parsed.jti.length < 16 ||
      typeof parsed.exp !== 'number'
    ) {
      return { ok: false, error: 'Corrupted mobile auth handoff payload.' };
    }

    if (!constantTimeStringEqual(parsed.state, expectedState)) {
      return { ok: false, error: 'Authentication state mismatch.' };
    }

    if (parsed.exp <= Math.floor(nowMs / 1000)) {
      return { ok: false, error: 'Mobile sign-in handoff expired. Please try again.' };
    }

    const idToken = normalizeOptionalToken(parsed.idToken);
    const accessToken = normalizeOptionalToken(parsed.accessToken);
    if (!idToken && !accessToken) {
      return { ok: false, error: 'Handoff payload did not contain OAuth credentials.' };
    }

    return {
      ok: true,
      provider: parsed.provider,
      ...(idToken ? { idToken } : {}),
      ...(accessToken ? { accessToken } : {}),
      jti: parsed.jti,
    };
  } catch {
    return { ok: false, error: 'Unable to verify mobile auth handoff token.' };
  }
}
