import type { PlatformMode } from '../types/business';
import {
  ACTIVE_PROFILE_ID_HEADER,
  ACTIVE_PROFILE_TYPE_HEADER,
  resolveActiveProfileIdentity,
  type ActiveProfileType,
} from '../utils/profileIsolation';

export interface ActiveProfileHeaderState {
  profileType: ActiveProfileType;
  profileId: string;
}

let currentActiveProfileState: ActiveProfileHeaderState | null = null;

export function setActiveProfileHeaderContext(
  input:
    | {
        platformMode: PlatformMode;
        personalUid: string | null | undefined;
        activeBusinessProfileId: string | null | undefined;
      }
    | null
): void {
  if (!input) {
    currentActiveProfileState = null;
    return;
  }
  currentActiveProfileState = resolveActiveProfileIdentity(input);
}

export function getActiveProfileHeaderContext(): ActiveProfileHeaderState | null {
  return currentActiveProfileState;
}

export function getActiveProfileHeaders(): Record<string, string> {
  if (!currentActiveProfileState || !currentActiveProfileState.profileId) {
    return {};
  }
  return {
    [ACTIVE_PROFILE_ID_HEADER]: currentActiveProfileState.profileId,
    [ACTIVE_PROFILE_TYPE_HEADER]: currentActiveProfileState.profileType,
  };
}

type FetchHost = {
  fetch: typeof fetch;
  location?: { origin?: string };
};

const hookedTargets = new WeakSet<object>();

function isSameOriginApiUrl(input: RequestInfo | URL, origin?: string): boolean {
  const baseOrigin =
    origin || (typeof window !== 'undefined' ? window.location?.origin : undefined) || '';
  const rawUrl =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;
  if (!rawUrl) return false;
  try {
    if (!baseOrigin) {
      return rawUrl.startsWith('/api/');
    }
    const resolved = new URL(rawUrl, baseOrigin);
    return (
      resolved.origin === baseOrigin &&
      resolved.pathname.startsWith('/api/')
    );
  } catch {
    return rawUrl.startsWith('/api/');
  }
}

function tryInstallWrappedFetch(target: FetchHost, wrappedFetch: typeof fetch): boolean {
  try {
    const ownDesc = Object.getOwnPropertyDescriptor(target, 'fetch');
    if (!ownDesc || ownDesc.configurable !== false) {
      Object.defineProperty(target, 'fetch', {
        value: wrappedFetch,
        writable: true,
        enumerable: ownDesc?.enumerable ?? true,
        configurable: true,
      });
      return true;
    }
    if (ownDesc.writable || typeof ownDesc.set === 'function') {
      target.fetch = wrappedFetch;
      return true;
    }
  } catch {
    // Non-configurable or locked-down getter-only fetch (e.g. hardened iframe proxies);
    // API service helpers explicitly merge getActiveProfileHeaders() as fallback.
  }
  return false;
}

export function installGlobalApiProfileHeaderHook(targetWindow?: FetchHost): boolean {
  const target: FetchHost | undefined =
    targetWindow ?? (typeof window !== 'undefined' ? window : undefined);
  if (!target || typeof target.fetch !== 'function') return false;
  if (hookedTargets.has(target)) return true;

  const origFetch = target.fetch.bind(target);
  const origin = target.location?.origin;

  const wrappedFetch: typeof fetch = (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    if (!isSameOriginApiUrl(input, origin) || !currentActiveProfileState) {
      return origFetch(input, init);
    }

    const baseHeaders = new Headers(
      init?.headers || (input instanceof Request ? input.headers : undefined)
    );
    if (!baseHeaders.has(ACTIVE_PROFILE_ID_HEADER)) {
      baseHeaders.set(ACTIVE_PROFILE_ID_HEADER, currentActiveProfileState.profileId);
    }
    if (!baseHeaders.has(ACTIVE_PROFILE_TYPE_HEADER)) {
      baseHeaders.set(ACTIVE_PROFILE_TYPE_HEADER, currentActiveProfileState.profileType);
    }

    if (input instanceof Request && !init) {
      const nextReq = new Request(input, { headers: baseHeaders });
      return origFetch(nextReq);
    }

    return origFetch(input, {
      ...init,
      headers: baseHeaders,
    });
  };

  const installed = tryInstallWrappedFetch(target, wrappedFetch);
  if (installed) {
    hookedTargets.add(target);
  }
  return installed;
}

