import type { PlatformMode } from '../types/business';
import type { TabId } from '../types/social';

export const ACTIVE_PROFILE_ID_HEADER = 'X-Active-Profile-Id';
export const ACTIVE_PROFILE_TYPE_HEADER = 'X-Active-Profile-Type';

export type ActiveProfileType = 'personal' | 'business';

export const BUSINESS_ALLOWED_TABS: ReadonlySet<TabId> = new Set<TabId>([
  'feed',
  'marketplace',
  'product-detail',
  'messages',
  'notifications',
  'profile',
  'business-profile',
  'search',
  'post-comments',
]);

export const PERSONAL_ONLY_TABS: ReadonlySet<TabId> = new Set<TabId>([
  'connections',
  'settings',
  'public-profile',
]);

export function isPersonalOnlyTab(tab: TabId): boolean {
  return PERSONAL_ONLY_TABS.has(tab);
}

export function isTabAllowedInMode(tab: TabId, mode: PlatformMode): boolean {
  if (mode === 'normal') return true;
  if (tab === 'auth') return true;
  return BUSINESS_ALLOWED_TABS.has(tab);
}

export function sanitizeActiveTabForMode(tab: TabId, mode: PlatformMode): TabId {
  if (mode === 'business') {
    return BUSINESS_ALLOWED_TABS.has(tab) ? tab : 'feed';
  }
  return tab;
}

export function resolveActiveProfileIdentity(input: {
  platformMode: PlatformMode;
  personalUid: string | null | undefined;
  activeBusinessProfileId: string | null | undefined;
}): { profileType: ActiveProfileType; profileId: string } | null {
  const uid = (input.personalUid || '').trim();
  if (!uid) return null;

  if (input.platformMode === 'business') {
    const bpId = (input.activeBusinessProfileId || '').trim();
    if (bpId) {
      return { profileType: 'business', profileId: bpId };
    }
  }

  return { profileType: 'personal', profileId: uid };
}

export interface NotificationTargetCheckInput {
  platformMode: PlatformMode;
  activeBusinessProfileId: string | null | undefined;
  personalUid: string | null | undefined;
  targetScope: 'personal' | 'business';
  targetBusinessProfileId?: string | null;
  targetTab?: TabId;
  threadKind?: 'personal' | 'business';
}

export type NotificationTargetResolution =
  | { allowed: true; targetTab: TabId }
  | { allowed: false; reason: string; fallbackTab: TabId };

export function resolveSafeNotificationTarget(
  input: NotificationTargetCheckInput
): NotificationTargetResolution {
  if (input.platformMode === 'business') {
    if (input.targetScope === 'personal' || input.threadKind === 'personal') {
      return {
        allowed: false,
        reason: 'Personal chats and notifications are blocked in Business mode.',
        fallbackTab: 'feed',
      };
    }

    const activeBpId = (input.activeBusinessProfileId || '').trim();
    const targetBpId = (input.targetBusinessProfileId || '').trim();
    if (!activeBpId || !targetBpId || activeBpId !== targetBpId) {
      return {
        allowed: false,
        reason: 'Notification belongs to a different business profile.',
        fallbackTab: 'feed',
      };
    }

    const requestedTab = input.targetTab || 'feed';
    return {
      allowed: true,
      targetTab: BUSINESS_ALLOWED_TABS.has(requestedTab)
        ? requestedTab
        : 'feed',
    };
  }

  // Personal mode
  if (input.targetScope === 'business') {
    return {
      allowed: false,
      reason: 'Business workspace notifications require switching to Business mode.',
      fallbackTab: 'feed',
    };
  }

  return {
    allowed: true,
    targetTab: input.targetTab || 'feed',
  };
}

export function shouldDeliverRealtimeNotificationInMode(input: {
  platformMode: PlatformMode;
  activeBusinessProfileId: string | null | undefined;
  eventScope: 'personal' | 'business';
  eventBusinessProfileId?: string | null;
  viewerRole?: 'personal_dm' | 'group' | 'business_customer' | 'business_staff';
}): boolean {
  if (input.platformMode === 'business') {
    if (input.eventScope === 'personal') return false;
    if (
      input.viewerRole === 'personal_dm' ||
      input.viewerRole === 'group' ||
      input.viewerRole === 'business_customer'
    ) {
      // Allow B2B customer replies ONLY when acting as the active business profile
      if (
        input.viewerRole === 'business_customer' &&
        input.activeBusinessProfileId &&
        input.eventBusinessProfileId === input.activeBusinessProfileId
      ) {
        return true;
      }
      return false;
    }
    return Boolean(
      input.activeBusinessProfileId &&
        input.eventBusinessProfileId &&
        input.activeBusinessProfileId === input.eventBusinessProfileId
    );
  }

  // Personal mode
  if (input.eventScope === 'business' && input.viewerRole === 'business_staff') {
    return false;
  }
  return input.eventScope === 'personal' || input.viewerRole === 'business_customer';
}

export interface ServerProfileAuthInput {
  headerProfileId?: string | null;
  headerProfileType?: string | null;
  authenticatedUid: string;
  requireExplicitHeader?: boolean;
  hasBusinessAccess?: boolean;
}

export type ServerProfileAuthResult =
  | {
      ok: true;
      profileType: ActiveProfileType;
      profileId: string;
      explicit: boolean;
    }
  | {
      ok: false;
      status: 400 | 403;
      code: string;
      error: string;
    };

const SAFE_PROFILE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export function authorizeActiveProfileHeader(
  input: ServerProfileAuthInput
): ServerProfileAuthResult {
  const uid = (input.authenticatedUid || '').trim();
  const rawId = (input.headerProfileId || '').trim();
  const rawType = (input.headerProfileType || '').trim().toLowerCase();

  if (!rawId) {
    if (input.requireExplicitHeader) {
      return {
        ok: false,
        status: 400,
        code: 'MISSING_ACTIVE_PROFILE',
        error: `${ACTIVE_PROFILE_ID_HEADER} header is required.`,
      };
    }
    return {
      ok: true,
      profileType: 'personal',
      profileId: uid,
      explicit: false,
    };
  }

  if (!SAFE_PROFILE_ID_RE.test(rawId)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_ACTIVE_PROFILE_ID',
      error: `Invalid ${ACTIVE_PROFILE_ID_HEADER} format.`,
    };
  }

  if (rawType && rawType !== 'personal' && rawType !== 'business') {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_ACTIVE_PROFILE_TYPE',
      error: `${ACTIVE_PROFILE_TYPE_HEADER} must be 'personal' or 'business'.`,
    };
  }

  const inferredType: ActiveProfileType =
    rawType === 'business'
      ? 'business'
      : rawType === 'personal'
        ? 'personal'
        : rawId === uid
          ? 'personal'
          : 'business';

  if (inferredType === 'personal') {
    if (rawId !== uid) {
      return {
        ok: false,
        status: 403,
        code: 'PROFILE_OWNERSHIP_DENIED',
        error: 'You do not own the requested personal profile ID.',
      };
    }
    return {
      ok: true,
      profileType: 'personal',
      profileId: uid,
      explicit: true,
    };
  }

  // Business profile type: caller must have verified active membership/ownership
  if (!input.hasBusinessAccess) {
    return {
      ok: false,
      status: 403,
      code: 'BUSINESS_PROFILE_ACCESS_DENIED',
      error: 'You do not own or have active access to the requested business profile.',
    };
  }

  return {
    ok: true,
    profileType: 'business',
    profileId: rawId,
    explicit: true,
  };
}
