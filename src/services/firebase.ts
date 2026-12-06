import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  reload,
  deleteUser,
  updateProfile,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  isFirebaseConfigurationError,
  isTransientFirestoreError,
} from '../utils/firebaseResilience';
import {
  buildMobileAuthBrowserUrl,
  parseMobileAuthCallbackUrl,
  type MobileAuthProvider,
} from '../utils/mobileAuthHandoff';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const appleProvider = new OAuthProvider('apple.com');
appleProvider.addScope('email');
appleProvider.addScope('name');

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let inFlightConnectionTest: Promise<boolean> | null = null;

export async function testFirestoreConnection(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }

  if (inFlightConnectionTest) {
    return inFlightConnectionTest;
  }

  const probe = async () => {
    await getDocFromServer(doc(db, 'test', 'connection'));
  };

  inFlightConnectionTest = (async () => {
    try {
      await probe();
      return true;
    } catch (error) {
      if (isFirebaseConfigurationError(error)) {
        console.error('Please check your Firebase configuration.', error);
        return false;
      }
      if (!isTransientFirestoreError(error)) {
        return true;
      }

      // Retry once after brief delay
      try {
        await new Promise((resolve) => setTimeout(resolve, 600));
        await probe();
        return true;
      } catch (retryError) {
        if (isFirebaseConfigurationError(retryError)) {
          console.error('Please check your Firebase configuration.', retryError);
          return false;
        }
        if (!isTransientFirestoreError(retryError)) {
          return true;
        }
        return false;
      }
    } finally {
      inFlightConnectionTest = null;
    }
  })();

  return inFlightConnectionTest;
}

interface LoomaAuthListenerHandle {
  remove: () => Promise<void> | void;
}

interface LoomaAuthNativePlugin {
  openAuthBrowser(options: { url: string }): Promise<void>;
  getPendingCallback(): Promise<{ url?: string | null }>;
  addListener(
    eventName: 'authCallback',
    listenerFunc: (event: { url?: string }) => void
  ): Promise<LoomaAuthListenerHandle> | LoomaAuthListenerHandle;
}

interface CapacitorWindowBridge {
  isNativePlatform?: () => boolean;
  isPluginAvailable?: (name: string) => boolean;
  registerPlugin?: <T>(name: string) => T;
  Plugins?: Record<string, unknown>;
}

const MOBILE_AUTH_PENDING_STORAGE_KEY = 'looma_mobile_auth_pending_v1';
let cachedLoomaAuthPlugin: LoomaAuthNativePlugin | null = null;

function getCapacitorBridge(): CapacitorWindowBridge | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as { Capacitor?: CapacitorWindowBridge }).Capacitor;
  return cap && typeof cap === 'object' ? cap : null;
}

export function isCapacitorNativeApp(): boolean {
  const cap = getCapacitorBridge();
  return Boolean(cap?.isNativePlatform?.());
}

function getLoomaAuthPlugin(): LoomaAuthNativePlugin | null {
  if (cachedLoomaAuthPlugin) return cachedLoomaAuthPlugin;
  const cap = getCapacitorBridge();
  if (!cap?.isNativePlatform?.()) return null;

  const existing = cap.Plugins?.LoomaAuth as LoomaAuthNativePlugin | undefined;
  if (existing && typeof existing.openAuthBrowser === 'function') {
    cachedLoomaAuthPlugin = existing;
    return cachedLoomaAuthPlugin;
  }

  if (cap.isPluginAvailable?.('LoomaAuth') && typeof cap.registerPlugin === 'function') {
    cachedLoomaAuthPlugin = cap.registerPlugin<LoomaAuthNativePlugin>('LoomaAuth');
    return cachedLoomaAuthPlugin;
  }

  return null;
}

function createMobileAuthNonce(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function savePendingMobileAuthState(state: string, provider: MobileAuthProvider): void {
  try {
    sessionStorage.setItem(
      MOBILE_AUTH_PENDING_STORAGE_KEY,
      JSON.stringify({ state, provider, createdAt: Date.now() })
    );
  } catch {
    // Ignore storage unavailability
  }
}

function readPendingMobileAuthState(): {
  state: string;
  provider: MobileAuthProvider;
  createdAt: number;
} | null {
  try {
    const raw = sessionStorage.getItem(MOBILE_AUTH_PENDING_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      state?: string;
      provider?: MobileAuthProvider;
      createdAt?: number;
    };
    if (
      typeof parsed.state === 'string' &&
      (parsed.provider === 'google' || parsed.provider === 'apple') &&
      typeof parsed.createdAt === 'number' &&
      Date.now() - parsed.createdAt < 5 * 60_000
    ) {
      return {
        state: parsed.state,
        provider: parsed.provider,
        createdAt: parsed.createdAt,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function clearPendingMobileAuthState(): void {
  try {
    sessionStorage.removeItem(MOBILE_AUTH_PENDING_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function redeemMobileAuthCallbackUrl(
  callbackUrl: string,
  expectedState: string
): Promise<User> {
  const parsed = parseMobileAuthCallbackUrl(callbackUrl);
  if (!parsed.ok) {
    throw new Error(parsed.error);
  }
  if (parsed.state !== expectedState) {
    throw new Error('Authentication state mismatch. Please try signing in again.');
  }

  const res = await fetch('/api/auth/mobile-handoff/exchange', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      handoff: parsed.handoff,
      state: parsed.state,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    provider?: MobileAuthProvider;
    idToken?: string;
    accessToken?: string;
    error?: string;
  };
  if (!res.ok || (!data.idToken && !data.accessToken)) {
    throw new Error(data.error || 'Unable to verify mobile sign-in credentials.');
  }

  const credential =
    data.provider === 'apple'
      ? new OAuthProvider('apple.com').credential({
          idToken: data.idToken,
          accessToken: data.accessToken,
        })
      : GoogleAuthProvider.credential(data.idToken ?? null, data.accessToken ?? null);

  const result = await signInWithCredential(auth, credential);
  clearPendingMobileAuthState();
  return result.user;
}

export async function completePendingNativeMobileAuth(): Promise<User | null> {
  const plugin = getLoomaAuthPlugin();
  if (!plugin) return null;

  const pending = await plugin.getPendingCallback().catch(() => null);
  const callbackUrl = pending?.url?.trim();
  if (!callbackUrl) return null;

  const saved = readPendingMobileAuthState();
  if (!saved) return null;

  return redeemMobileAuthCallbackUrl(callbackUrl, saved.state);
}

async function signInWithNativeMobileBrowser(
  provider: MobileAuthProvider
): Promise<User> {
  const plugin = getLoomaAuthPlugin();
  const providerLabel = provider === 'apple' ? 'Apple' : 'Google';
  if (!plugin) {
    throw new Error(
      `Update to the latest Looma Android build to sign in with ${providerLabel}, or sign in with email and password.`
    );
  }

  const state = createMobileAuthNonce();
  savePendingMobileAuthState(state, provider);
  const browserUrl = buildMobileAuthBrowserUrl(window.location.origin, provider, state);

  return new Promise<User>((resolve, reject) => {
    let settled = false;
    let listenerHandle: LoomaAuthListenerHandle | null = null;
    let returnCancelTimer: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (returnCancelTimer) {
        clearTimeout(returnCancelTimer);
        returnCancelTimer = null;
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      if (listenerHandle) {
        void Promise.resolve(listenerHandle.remove()).catch(() => {});
        listenerHandle = null;
      }
    };

    const finishResolve = (user: User) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(user);
    };

    const finishReject = (err: unknown) => {
      if (settled) return;
      settled = true;
      cleanup();
      clearPendingMobileAuthState();
      reject(err instanceof Error ? err : new Error(String(err)));
    };

    const handleVisibilityChange = () => {
      if (settled || document.visibilityState !== 'visible') return;
      if (returnCancelTimer) clearTimeout(returnCancelTimer);
      returnCancelTimer = setTimeout(() => {
        if (!settled) {
          finishReject(new Error(`${providerLabel} sign-in was cancelled.`));
        }
      }, 2500);
    };

    Promise.resolve(
      plugin.addListener('authCallback', (event) => {
        if (settled || !event?.url) return;
        if (returnCancelTimer) {
          clearTimeout(returnCancelTimer);
          returnCancelTimer = null;
        }
        void redeemMobileAuthCallbackUrl(event.url, state)
          .then(finishResolve)
          .catch(finishReject);
      })
    )
      .then((handle) => {
        if (settled) {
          void Promise.resolve(handle.remove()).catch(() => {});
          return;
        }
        listenerHandle = handle;
        if (typeof document !== 'undefined') {
          document.addEventListener('visibilitychange', handleVisibilityChange);
        }
        return plugin.openAuthBrowser({ url: browserUrl });
      })
      .catch(finishReject);
  });
}

export async function signInWithGoogle(): Promise<User> {
  if (isCapacitorNativeApp()) {
    return signInWithNativeMobileBrowser('google');
  }
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInWithApple(): Promise<User> {
  if (isCapacitorNativeApp()) {
    return signInWithNativeMobileBrowser('apple');
  }
  const result = await signInWithPopup(auth, appleProvider);
  return result.user;
}

export async function signInWithEmail(email: string, pass: string): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email, pass);
  return result.user;
}

export async function signUpWithEmail(
  email: string,
  pass: string,
  displayName: string
): Promise<User> {
  const result = await createUserWithEmailAndPassword(auth, email, pass);
  if (result.user && displayName) {
    await updateProfile(result.user, { displayName });
  }
  if (result.user && !result.user.emailVerified) {
    await sendEmailVerification(result.user).catch((err) => {
      console.warn('Unable to dispatch initial verification email:', err);
    });
  }
  return result.user;
}

export async function resendVerificationEmail(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('No active signed-in account found.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function reloadCurrentUser(): Promise<User | null> {
  if (!auth.currentUser) return null;
  await reload(auth.currentUser);
  return auth.currentUser;
}

export async function updateAuthUserProfile(
  displayName?: string,
  photoURL?: string
): Promise<void> {
  if (!auth.currentUser) return;
  const payload: { displayName?: string; photoURL?: string } = {};
  if (typeof displayName === 'string' && displayName.trim()) {
    payload.displayName = displayName.trim().slice(0, 60);
  }
  if (
    typeof photoURL === 'string' &&
    /^https?:\/\//i.test(photoURL.trim()) &&
    photoURL.trim().length <= 1500
  ) {
    payload.photoURL = photoURL.trim();
  }
  if (Object.keys(payload).length === 0) return;
  await updateProfile(auth.currentUser, payload);
}

export async function deleteCurrentAuthUser(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('No signed-in Firebase account to delete.');
  }
  await deleteUser(auth.currentUser);
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

