import type {
  BusinessMembership,
  BusinessMembershipRole,
  BusinessProfile,
  PlatformMode,
} from '../types/business';
import type { AccountType } from '../types/social';

export interface PersonalCapabilities {
  viewFeed: boolean;
  createPersonalPost: boolean;
  manageOwnPersonalPosts: boolean;
  likePosts: boolean;
  bookmarkPosts: boolean;
  commentAsPersonal: boolean;
  sharePosts: boolean;
  reportContent: boolean;
  viewStories: boolean;
  createPersonalStory: boolean;
  replyToStories: boolean;
  sendPersonalDirectMessages: boolean;
  createGroupChats: boolean;
  sendChatGifs: boolean;
  sendChatVoiceNotes: boolean;
  startAudioVideoCalls: boolean;
  deleteOwnMessages: boolean;
  followAccountsAndBusinesses: boolean;
  managePersonalProfileSettings: boolean;
  requestPersonalVerification: boolean;
  browseMarketplace: boolean;
  placeBuyerOrders: boolean;
  manageOwnBuyerOrders: boolean;
  messageBusinessesAsCustomer: boolean;
}

export interface BusinessOnlyCapabilities {
  viewBusinessWorkspace: boolean;
  publishBusinessPost: boolean;
  publishBusinessStory: boolean;
  commentAsBusiness: boolean;
  replyAsBusinessInChat: boolean;
  manageBusinessInboxStatus: boolean;
  deleteAnyBusinessInboxMessage: boolean;
  deleteBusinessChatThread: boolean;
  configureBusinessMessagingSettings: boolean;
  editBusinessProfile: boolean;
  manageBusinessTeam: boolean;
  requestBusinessVerification: boolean;
  provisionCommerceStore: boolean;
  launchSellerPortal: boolean;
  manageMarketplaceCatalog: boolean;
  fulfillSellerOrders: boolean;
  deleteBusinessProfile: boolean;
}

export type PersonalCapabilityKey = keyof PersonalCapabilities;
export type BusinessCapabilityKey = keyof BusinessOnlyCapabilities;
export type AccountCapabilityKey = PersonalCapabilityKey | BusinessCapabilityKey;

export interface AccountCapabilitiesSnapshot {
  accountTier: AccountType;
  isBusinessUser: boolean;
  activeBusinessRole: BusinessMembershipRole | null;
  manageableBusinessIds: string[];
  adminBusinessIds: string[];
  personal: PersonalCapabilities;
  business: BusinessOnlyCapabilities;
}

export interface ResolveAccountCapabilitiesInput {
  isAuthenticated?: boolean;
  accountType?: AccountType;
  memberships?: BusinessMembership[];
  activeBusinessProfileId?: string | null;
  activeBusinessRole?: BusinessMembershipRole | null;
}

const ROLE_WEIGHT: Record<BusinessMembershipRole, number> = {
  VIEWER: 1,
  EDITOR: 2,
  ADMIN: 3,
  OWNER: 4,
};

export const PERSONAL_CAPABILITY_KEYS: PersonalCapabilityKey[] = [
  'viewFeed',
  'createPersonalPost',
  'manageOwnPersonalPosts',
  'likePosts',
  'bookmarkPosts',
  'commentAsPersonal',
  'sharePosts',
  'reportContent',
  'viewStories',
  'createPersonalStory',
  'replyToStories',
  'sendPersonalDirectMessages',
  'createGroupChats',
  'sendChatGifs',
  'sendChatVoiceNotes',
  'startAudioVideoCalls',
  'deleteOwnMessages',
  'followAccountsAndBusinesses',
  'managePersonalProfileSettings',
  'requestPersonalVerification',
  'browseMarketplace',
  'placeBuyerOrders',
  'manageOwnBuyerOrders',
  'messageBusinessesAsCustomer',
];

export const BUSINESS_CAPABILITY_KEYS: BusinessCapabilityKey[] = [
  'viewBusinessWorkspace',
  'publishBusinessPost',
  'publishBusinessStory',
  'commentAsBusiness',
  'replyAsBusinessInChat',
  'manageBusinessInboxStatus',
  'deleteAnyBusinessInboxMessage',
  'deleteBusinessChatThread',
  'configureBusinessMessagingSettings',
  'editBusinessProfile',
  'manageBusinessTeam',
  'requestBusinessVerification',
  'provisionCommerceStore',
  'launchSellerPortal',
  'manageMarketplaceCatalog',
  'fulfillSellerOrders',
  'deleteBusinessProfile',
];

function buildAllPersonalCapabilities(enabled: boolean): PersonalCapabilities {
  return {
    viewFeed: enabled,
    createPersonalPost: enabled,
    manageOwnPersonalPosts: enabled,
    likePosts: enabled,
    bookmarkPosts: enabled,
    commentAsPersonal: enabled,
    sharePosts: enabled,
    reportContent: enabled,
    viewStories: enabled,
    createPersonalStory: enabled,
    replyToStories: enabled,
    sendPersonalDirectMessages: enabled,
    createGroupChats: enabled,
    sendChatGifs: enabled,
    sendChatVoiceNotes: enabled,
    startAudioVideoCalls: enabled,
    deleteOwnMessages: enabled,
    followAccountsAndBusinesses: enabled,
    managePersonalProfileSettings: enabled,
    requestPersonalVerification: enabled,
    browseMarketplace: enabled,
    placeBuyerOrders: enabled,
    manageOwnBuyerOrders: enabled,
    messageBusinessesAsCustomer: enabled,
  };
}

function buildBlockedBusinessCapabilities(): BusinessOnlyCapabilities {
  return {
    viewBusinessWorkspace: false,
    publishBusinessPost: false,
    publishBusinessStory: false,
    commentAsBusiness: false,
    replyAsBusinessInChat: false,
    manageBusinessInboxStatus: false,
    deleteAnyBusinessInboxMessage: false,
    deleteBusinessChatThread: false,
    configureBusinessMessagingSettings: false,
    editBusinessProfile: false,
    manageBusinessTeam: false,
    requestBusinessVerification: false,
    provisionCommerceStore: false,
    launchSellerPortal: false,
    manageMarketplaceCatalog: false,
    fulfillSellerOrders: false,
    deleteBusinessProfile: false,
  };
}

export function isEditorOrHigher(role: BusinessMembershipRole | null | undefined): boolean {
  return role === 'OWNER' || role === 'ADMIN' || role === 'EDITOR';
}

export function isAdminOrOwner(role: BusinessMembershipRole | null | undefined): boolean {
  return role === 'OWNER' || role === 'ADMIN';
}

export function resolveHighestBusinessRole(
  memberships: BusinessMembership[]
): BusinessMembershipRole | null {
  let highest: BusinessMembershipRole | null = null;
  for (const m of memberships) {
    if (m.status !== 'ACTIVE') continue;
    if (!highest || ROLE_WEIGHT[m.role] > ROLE_WEIGHT[highest]) {
      highest = m.role;
    }
  }
  return highest;
}

/**
 * Single source of truth for Looma's Personal vs Business capability hierarchy:
 * - Business users ALWAYS retain 100% of personal abilities PLUS business-only abilities
 *   (scoped by their active business role).
 * - Personal users ONLY receive personal abilities and are strictly blocked from ALL
 *   business-only actions.
 */
export function resolveAccountCapabilities(
  input: ResolveAccountCapabilitiesInput
): AccountCapabilitiesSnapshot {
  const isAuthenticated = input.isAuthenticated ?? true;
  const activeMemberships = (input.memberships || []).filter(
    (m) => m.status === 'ACTIVE'
  );

  const manageableBusinessIds = activeMemberships
    .filter((m) => isEditorOrHigher(m.role))
    .map((m) => m.businessProfileId);

  const adminBusinessIds = activeMemberships
    .filter((m) => isAdminOrOwner(m.role))
    .map((m) => m.businessProfileId);

  const matchedActiveMembership = input.activeBusinessProfileId
    ? activeMemberships.find(
        (m) => m.businessProfileId === input.activeBusinessProfileId
      ) || null
    : null;

  const effectiveRole: BusinessMembershipRole | null =
    input.activeBusinessRole ??
    matchedActiveMembership?.role ??
    resolveHighestBusinessRole(activeMemberships);

  const isBusinessUser =
    isAuthenticated && (activeMemberships.length > 0 || Boolean(effectiveRole));

  // Business users ALWAYS get every single personal capability (strict superset).
  const personal = buildAllPersonalCapabilities(isAuthenticated);

  if (!isBusinessUser || !effectiveRole) {
    return {
      accountTier: 'personal',
      isBusinessUser: false,
      activeBusinessRole: null,
      manageableBusinessIds: [],
      adminBusinessIds: [],
      personal,
      business: buildBlockedBusinessCapabilities(),
    };
  }

  const editorPlus = isEditorOrHigher(effectiveRole);
  const adminPlus = isAdminOrOwner(effectiveRole);
  const isOwner = effectiveRole === 'OWNER';

  return {
    accountTier: 'business',
    isBusinessUser: true,
    activeBusinessRole: effectiveRole,
    manageableBusinessIds,
    adminBusinessIds,
    personal,
    business: {
      viewBusinessWorkspace: true,
      publishBusinessPost: editorPlus,
      publishBusinessStory: editorPlus,
      commentAsBusiness: editorPlus,
      replyAsBusinessInChat: editorPlus,
      manageBusinessInboxStatus: editorPlus,
      deleteAnyBusinessInboxMessage: editorPlus,
      deleteBusinessChatThread: adminPlus,
      configureBusinessMessagingSettings: editorPlus,
      editBusinessProfile: adminPlus,
      manageBusinessTeam: adminPlus,
      requestBusinessVerification: adminPlus,
      provisionCommerceStore: adminPlus,
      launchSellerPortal: editorPlus,
      manageMarketplaceCatalog: editorPlus,
      fulfillSellerOrders: editorPlus,
      deleteBusinessProfile: isOwner,
    },
  };
}

export function hasAccountCapability(
  snapshot: AccountCapabilitiesSnapshot,
  capability: AccountCapabilityKey
): boolean {
  if (capability in snapshot.personal) {
    return snapshot.personal[capability as PersonalCapabilityKey];
  }
  return snapshot.business[capability as BusinessCapabilityKey];
}

export function assertBusinessCapability(
  snapshot: AccountCapabilitiesSnapshot,
  capability: BusinessCapabilityKey,
  actionDescription?: string
): void {
  if (!snapshot.business[capability]) {
    const label = actionDescription || 'this business action';
    throw new Error(
      snapshot.isBusinessUser
        ? `Your current business role does not permit ${label}.`
        : `Personal accounts cannot perform ${label}. Switch to or create a Business Profile first.`
    );
  }
}

/**
 * Resolves the effective posting/story/comment identity:
 * - Personal users ALWAYS resolve to Personal (cannot publish as a business).
 * - Business VIEWERs ALWAYS resolve to Personal (blocked from publishing as business).
 * - Business OWNER/ADMIN/EDITOR can publish as either Business or Personal.
 */
export function resolveEffectivePublishIdentity(params: {
  platformMode: PlatformMode;
  activeBusinessProfile: BusinessProfile | null;
  activeBusinessRole: BusinessMembershipRole | null;
  preferPersonal?: boolean;
}): {
  mode: 'personal' | 'business';
  businessProfile: BusinessProfile | null;
  canSwitchBetweenPersonalAndBusiness: boolean;
} {
  const canPublishAsBusiness =
    Boolean(params.activeBusinessProfile) && isEditorOrHigher(params.activeBusinessRole);

  if (!canPublishAsBusiness) {
    return {
      mode: 'personal',
      businessProfile: null,
      canSwitchBetweenPersonalAndBusiness: false,
    };
  }

  if (params.preferPersonal || params.platformMode !== 'business') {
    return {
      mode: 'personal',
      businessProfile: null,
      canSwitchBetweenPersonalAndBusiness: true,
    };
  }

  return {
    mode: 'business',
    businessProfile: params.activeBusinessProfile,
    canSwitchBetweenPersonalAndBusiness: true,
  };
}

export function canManageMarketplaceProductForAccount(params: {
  capabilities: AccountCapabilitiesSnapshot;
  currentUid: string;
  productOwnerUid: string;
  productBusinessProfileId?: string;
}): boolean {
  if (!params.capabilities.business.manageMarketplaceCatalog) {
    return false;
  }
  if (params.productBusinessProfileId) {
    return params.capabilities.manageableBusinessIds.includes(
      params.productBusinessProfileId
    );
  }
  return params.productOwnerUid === params.currentUid;
}

export function canFulfillMarketplaceOrderForAccount(params: {
  capabilities: AccountCapabilitiesSnapshot;
  currentUid: string;
  orderStoreOwnerUid: string;
  orderStoreBusinessProfileId?: string;
}): boolean {
  if (!params.capabilities.business.fulfillSellerOrders) {
    return false;
  }
  if (params.orderStoreBusinessProfileId) {
    return params.capabilities.manageableBusinessIds.includes(
      params.orderStoreBusinessProfileId
    );
  }
  return params.orderStoreOwnerUid === params.currentUid;
}
