import type {
  BusinessMembership,
  BusinessMembershipRole,
  BusinessProfile,
  PlatformMode,
} from '../types/business';
import type {
  BusinessChatMessage,
  BusinessChatSenderType,
  BusinessChatStatus,
  BusinessChatThread,
} from '../types/businessChat';
import type { ChatThread, UserProfile } from '../types/social';
import {
  formatLastMessageSnippet,
  getThreadOnlineStatus,
  normalizeAssetUrl,
  sanitizeHandle,
} from './socialLogic';

export interface ActiveIdentityFilter {
  mode: PlatformMode;
  businessProfileId?: string | null;
}

export function canUseGroupChatInMode(mode: PlatformMode): boolean {
  return mode === 'normal';
}

export type UnifiedViewerRole =
  | 'personal_dm'
  | 'group'
  | 'business_customer'
  | 'business_staff';

export interface ActingBusinessContext {
  id: string;
  displayName: string;
  slug: string;
  avatarUrl: string;
  verified: boolean;
  role: BusinessMembershipRole;
}

export type SenderIdentityOption =
  | {
      type: 'personal';
      id: string;
      displayName: string;
      handle: string;
      avatarUrl: string;
      verified: boolean;
    }
  | {
      type: 'business';
      id: string;
      businessProfileId: string;
      displayName: string;
      slug: string;
      avatarUrl: string;
      verified: boolean;
      role: BusinessMembershipRole;
    };

export interface UnifiedConversationEntry {
  key: string;
  kind: 'personal' | 'business';
  viewerRole: UnifiedViewerRole;
  threadId: string;
  updatedAtMs: number;
  displayName: string;
  displayHandle: string;
  displayAvatar: string;
  displayVerified: boolean;
  counterpartyType: 'personal' | 'business' | 'group';
  counterpartyUid?: string;
  counterpartyBusinessProfileId?: string;
  counterpartyBusinessSlug?: string;
  actingAsBusiness: ActingBusinessContext | null;
  replyIdentityLabel: string;
  canReply: boolean;
  isReadOnlyViewer: boolean;
  isUnread: boolean;
  snippet: string;
  linkedProductTitle?: string;
  businessStatus?: BusinessChatStatus;
  isGroup: boolean;
  memberCount?: number;
  isOnline: boolean;
  personalThread?: ChatThread;
  businessThread?: BusinessChatThread;
}

export interface ResolvedBusinessThreadPerspective {
  viewerRole: 'business_customer' | 'business_staff';
  side: 'customer' | 'business';
  counterpartyType: 'personal' | 'business';
  counterpartyName: string;
  counterpartyHandle: string;
  counterpartyAvatar: string;
  counterpartyVerified: boolean;
  counterpartyUid?: string;
  counterpartyBusinessProfileId?: string;
  counterpartyBusinessSlug?: string;
  targetBusiness: {
    id: string;
    displayName: string;
    slug: string;
    avatarUrl: string;
    verified: boolean;
  };
  actingAsBusiness: ActingBusinessContext | null;
  canReply: boolean;
  isReadOnlyViewer: boolean;
  isUnread: boolean;
}

export function buildBusinessChatDocId(
  businessProfileId: string,
  customerUid: string,
  customerBusinessProfileId?: string
): string {
  const cleanBp = (businessProfileId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const cleanCustBp = (customerBusinessProfileId || '').replace(
    /[^a-zA-Z0-9_-]/g,
    ''
  );
  if (cleanCustBp) {
    return `bchat_${cleanBp}_bp_${cleanCustBp}`.slice(0, 128);
  }
  const cleanCust = (customerUid || '').replace(/[^a-zA-Z0-9_-]/g, '');
  return `bchat_${cleanBp}_${cleanCust}`.slice(0, 128);
}

export function canBusinessRoleReply(role?: BusinessMembershipRole | null): boolean {
  return role === 'OWNER' || role === 'ADMIN' || role === 'EDITOR';
}

export function canBusinessRoleDeleteThread(role?: BusinessMembershipRole | null): boolean {
  return role === 'OWNER' || role === 'ADMIN';
}

export function canDeleteBusinessChatMessage(
  perspective: ResolvedBusinessThreadPerspective | null | undefined,
  message: Pick<BusinessChatMessage, 'senderType' | 'senderUid'> | null | undefined,
  currentUid?: string | null
): boolean {
  if (!perspective || !message) return false;
  if (!perspective.canReply || perspective.isReadOnlyViewer) return false;

  // Target business staff (OWNER, ADMIN, EDITOR) can remove any message in their business inbox thread
  if (perspective.viewerRole === 'business_staff') {
    return Boolean(
      perspective.actingAsBusiness &&
        canBusinessRoleReply(perspective.actingAsBusiness.role)
    );
  }

  // Initiator side (either B2B business staff or personal customer)
  if (perspective.viewerRole === 'business_customer') {
    if (perspective.actingAsBusiness) {
      return (
        canBusinessRoleReply(perspective.actingAsBusiness.role) &&
        message.senderType === 'customer'
      );
    }
    return (
      message.senderType === 'customer' &&
      Boolean(currentUid) &&
      message.senderUid === currentUid
    );
  }

  return false;
}

export function canDeleteBusinessChatThread(
  perspective: ResolvedBusinessThreadPerspective | null | undefined
): boolean {
  if (!perspective) return false;
  if (perspective.viewerRole !== 'business_staff') return false;
  if (!perspective.actingAsBusiness) return false;
  return canBusinessRoleDeleteThread(perspective.actingAsBusiness.role);
}

export function canDeletePersonalChatMessage(
  thread: Pick<ChatThread, 'memberIds' | 'isGroup' | 'adminIds'> | null | undefined,
  message: Pick<import('../types/social').ChatMessage, 'senderId'> | null | undefined,
  currentUid: string | null | undefined
): boolean {
  if (!thread || !message || !currentUid) return false;
  if (!Array.isArray(thread.memberIds) || !thread.memberIds.includes(currentUid)) {
    return false;
  }
  if (message.senderId === currentUid) return true;
  if (
    thread.isGroup &&
    Array.isArray(thread.adminIds) &&
    thread.adminIds.includes(currentUid)
  ) {
    return true;
  }
  return false;
}

export function computePersonalThreadPreviewAfterMessageDelete(
  remainingMessages: ReadonlyArray<
    Pick<import('../types/social').ChatMessage, 'id' | 'text' | 'senderId' | 'createdAtMs'>
  >,
  fallbackSenderId: string
): {
  lastMessageText: string;
  lastMessageSenderId: string;
} {
  if (remainingMessages.length === 0) {
    return {
      lastMessageText: 'No messages yet',
      lastMessageSenderId: (fallbackSenderId || '').slice(0, 128),
    };
  }
  const latest = [...remainingMessages].sort((a, b) => a.createdAtMs - b.createdAtMs)[
    remainingMessages.length - 1
  ];
  return {
    lastMessageText: (latest.text || 'Message').trim().slice(0, 400) || 'Message',
    lastMessageSenderId: (latest.senderId || fallbackSenderId || '').slice(0, 128),
  };
}

export function computeThreadPreviewAfterMessageDelete(
  remainingMessages: ReadonlyArray<
    Pick<BusinessChatMessage, 'id' | 'text' | 'senderUid' | 'senderType' | 'createdAtMs'>
  >,
  fallbackSenderId: string
): {
  lastMessageText: string;
  lastMessageSenderId: string;
  lastMessageSenderType: BusinessChatSenderType;
} {
  if (remainingMessages.length === 0) {
    return {
      lastMessageText: 'No messages yet',
      lastMessageSenderId: (fallbackSenderId || '').slice(0, 128),
      lastMessageSenderType: 'system',
    };
  }
  const latest = [...remainingMessages].sort((a, b) => a.createdAtMs - b.createdAtMs)[
    remainingMessages.length - 1
  ];
  return {
    lastMessageText: (latest.text || 'Message').trim().slice(0, 500) || 'Message',
    lastMessageSenderId: (latest.senderUid || fallbackSenderId || '').slice(0, 128),
    lastMessageSenderType: latest.senderType,
  };
}

function findActiveRoleForBusiness(
  bpId: string,
  currentUid: string,
  memberships: BusinessMembership[],
  knownBusinesses: BusinessProfile[],
  fallbackOwnerUid?: string
): BusinessMembershipRole | null {
  const activeMembership = memberships.find(
    (m) =>
      m.businessProfileId === bpId &&
      m.uid === currentUid &&
      m.status === 'ACTIVE'
  );
  if (activeMembership) return activeMembership.role;
  const biz = knownBusinesses.find((b) => b.id === bpId);
  if (biz && biz.ownerUid === currentUid) return 'OWNER';
  if (fallbackOwnerUid && fallbackOwnerUid === currentUid) return 'OWNER';
  return null;
}

export function resolveBusinessThreadPerspective(
  thread: BusinessChatThread,
  params: {
    currentUid: string;
    memberships: BusinessMembership[];
    knownBusinesses: BusinessProfile[];
    knownUsers: UserProfile[];
    activeBusinessProfileId?: string | null;
  }
): ResolvedBusinessThreadPerspective {
  const { currentUid, memberships, knownBusinesses, knownUsers, activeBusinessProfileId } = params;
  const targetBizRecord = knownBusinesses.find(
    (b) => b.id === thread.businessProfileId
  );
  const targetBusiness = {
    id: thread.businessProfileId,
    displayName: targetBizRecord?.displayName?.trim() || thread.businessName,
    slug: targetBizRecord?.slug?.trim() || thread.businessSlug,
    avatarUrl: normalizeAssetUrl(
      targetBizRecord?.logoUrl || thread.businessAvatar || ''
    ),
    verified: Boolean(targetBizRecord?.verified),
  };

  const initiatorBizId =
    thread.customerType === 'business' && thread.customerBusinessProfileId
      ? thread.customerBusinessProfileId
      : '';
  const initiatorBizRecord = initiatorBizId
    ? knownBusinesses.find((b) => b.id === initiatorBizId)
    : undefined;

  const targetRole = findActiveRoleForBusiness(
    thread.businessProfileId,
    currentUid,
    memberships,
    knownBusinesses
  );
  const initiatorRole = initiatorBizId
    ? findActiveRoleForBusiness(
        initiatorBizId,
        currentUid,
        memberships,
        knownBusinesses
      )
    : null;

  // If the user belongs to BOTH businesses in a B2B thread, disambiguate using activeBusinessProfileId
  const preferInitiatorSide = Boolean(
    activeBusinessProfileId &&
      initiatorBizId === activeBusinessProfileId &&
      thread.businessProfileId !== activeBusinessProfileId
  );

  const isTargetStaff = Boolean(
    !preferInitiatorSide &&
      targetRole &&
      (initiatorBizId
        ? initiatorBizId !== thread.businessProfileId
        : thread.customerUid !== currentUid)
  );

  if (isTargetStaff && targetRole) {
    const liveCustomerUser =
      !initiatorBizId
        ? knownUsers.find((u) => u.uid === thread.customerUid)
        : undefined;
    const counterpartyName = initiatorBizId
      ? initiatorBizRecord?.displayName?.trim() || thread.customerName
      : liveCustomerUser?.displayName?.trim() || thread.customerName;
    const counterpartyHandle = initiatorBizId
      ? initiatorBizRecord?.slug?.trim() || thread.customerHandle
      : liveCustomerUser?.handle?.trim()
        ? sanitizeHandle(liveCustomerUser.handle)
        : thread.customerHandle;
    const counterpartyAvatar = normalizeAssetUrl(
      initiatorBizId
        ? initiatorBizRecord?.logoUrl || thread.customerAvatar || ''
        : liveCustomerUser?.avatarUrl || thread.customerAvatar || ''
    );
    const counterpartyVerified = initiatorBizId
      ? Boolean(initiatorBizRecord?.verified)
      : Boolean(liveCustomerUser?.isVerified);

    return {
      viewerRole: 'business_staff',
      side: 'business',
      counterpartyType: initiatorBizId ? 'business' : 'personal',
      counterpartyName,
      counterpartyHandle,
      counterpartyAvatar,
      counterpartyVerified,
      counterpartyUid: initiatorBizId ? undefined : thread.customerUid,
      counterpartyBusinessProfileId: initiatorBizId || undefined,
      counterpartyBusinessSlug: initiatorBizId ? counterpartyHandle : undefined,
      targetBusiness,
      actingAsBusiness: {
        id: targetBusiness.id,
        displayName: targetBusiness.displayName,
        slug: targetBusiness.slug,
        avatarUrl: targetBusiness.avatarUrl,
        verified: targetBusiness.verified,
        role: targetRole,
      },
      canReply: canBusinessRoleReply(targetRole),
      isReadOnlyViewer: targetRole === 'VIEWER',
      isUnread: Boolean(thread.unreadByBusiness),
    };
  }

  // Customer side (either Personal customer -> targetBusiness, or Initiator Business -> targetBusiness)
  const actingInitBusiness: ActingBusinessContext | null =
    initiatorBizId && initiatorRole
      ? {
          id: initiatorBizId,
          displayName:
            initiatorBizRecord?.displayName?.trim() || thread.customerName,
          slug: initiatorBizRecord?.slug?.trim() || thread.customerHandle,
          avatarUrl: normalizeAssetUrl(
            initiatorBizRecord?.logoUrl || thread.customerAvatar || ''
          ),
          verified: Boolean(initiatorBizRecord?.verified),
          role: initiatorRole,
        }
      : null;

  const canReplyAsCustomer = actingInitBusiness
    ? canBusinessRoleReply(actingInitBusiness.role)
    : thread.customerUid === currentUid;

  return {
    viewerRole: 'business_customer',
    side: 'customer',
    counterpartyType: 'business',
    counterpartyName: targetBusiness.displayName,
    counterpartyHandle: targetBusiness.slug,
    counterpartyAvatar: targetBusiness.avatarUrl,
    counterpartyVerified: targetBusiness.verified,
    counterpartyBusinessProfileId: targetBusiness.id,
    counterpartyBusinessSlug: targetBusiness.slug,
    targetBusiness,
    actingAsBusiness: actingInitBusiness,
    canReply: canReplyAsCustomer,
    isReadOnlyViewer: Boolean(
      actingInitBusiness && actingInitBusiness.role === 'VIEWER'
    ),
    isUnread: Boolean(thread.unreadByCustomer),
  };
}

export function resolveOutboundBusinessMessageActor(
  perspective: ResolvedBusinessThreadPerspective,
  personalProfile: Pick<UserProfile, 'displayName' | 'avatarUrl'>
): {
  senderType: 'customer' | 'business';
  senderName: string;
  senderAvatar: string;
  canSend: boolean;
} {
  if (perspective.side === 'business' && perspective.actingAsBusiness) {
    return {
      senderType: 'business',
      senderName: perspective.actingAsBusiness.displayName,
      senderAvatar: perspective.actingAsBusiness.avatarUrl,
      canSend: perspective.canReply,
    };
  }
  if (perspective.actingAsBusiness) {
    return {
      senderType: 'customer',
      senderName: perspective.actingAsBusiness.displayName,
      senderAvatar: perspective.actingAsBusiness.avatarUrl,
      canSend: perspective.canReply,
    };
  }
  return {
    senderType: 'customer',
    senderName: personalProfile.displayName,
    senderAvatar: personalProfile.avatarUrl,
    canSend: perspective.canReply,
  };
}

export function buildSenderIdentityOptions(
  profile: UserProfile,
  memberships: BusinessMembership[],
  businesses: BusinessProfile[]
): SenderIdentityOption[] {
  const options: SenderIdentityOption[] = [
    {
      type: 'personal',
      id: profile.uid,
      displayName: profile.displayName,
      handle: sanitizeHandle(profile.handle),
      avatarUrl: normalizeAssetUrl(profile.avatarUrl),
      verified: Boolean(profile.isVerified),
    },
  ];

  const seenBp = new Set<string>();
  for (const m of memberships) {
    if (m.uid !== profile.uid || m.status !== 'ACTIVE') continue;
    if (!canBusinessRoleReply(m.role)) continue;
    if (seenBp.has(m.businessProfileId)) continue;
    const biz = businesses.find((b) => b.id === m.businessProfileId);
    if (!biz) continue;
    seenBp.add(biz.id);
    options.push({
      type: 'business',
      id: biz.id,
      businessProfileId: biz.id,
      displayName: biz.displayName,
      slug: biz.slug,
      avatarUrl: normalizeAssetUrl(biz.logoUrl),
      verified: Boolean(biz.verified),
      role: m.role,
    });
  }

  for (const biz of businesses) {
    if (biz.ownerUid === profile.uid && !seenBp.has(biz.id)) {
      seenBp.add(biz.id);
      options.push({
        type: 'business',
        id: biz.id,
        businessProfileId: biz.id,
        displayName: biz.displayName,
        slug: biz.slug,
        avatarUrl: normalizeAssetUrl(biz.logoUrl),
        verified: Boolean(biz.verified),
        role: 'OWNER',
      });
    }
  }

  return options;
}

export function isBusinessThreadVisibleForIdentity(
  thread: BusinessChatThread,
  perspective: ResolvedBusinessThreadPerspective,
  currentUid: string,
  filter?: ActiveIdentityFilter
): boolean {
  if (!filter) return true;

  if (filter.mode === 'business') {
    const activeBpId = (filter.businessProfileId || '').trim();
    if (!activeBpId) return false;
    // In business mode, ONLY show threads belonging to the active business profile (either as recipient Page inbox or B2B sender Page)
    if (
      perspective.viewerRole === 'business_staff' &&
      thread.businessProfileId === activeBpId &&
      perspective.actingAsBusiness?.id === activeBpId
    ) {
      return true;
    }
    if (
      perspective.viewerRole === 'business_customer' &&
      thread.customerType === 'business' &&
      thread.customerBusinessProfileId === activeBpId &&
      perspective.actingAsBusiness?.id === activeBpId
    ) {
      return true;
    }
    return false;
  }

  // Personal mode: exclude staff inbox threads and B2B Page-sent threads; keep personal customer inquiries only
  if (perspective.viewerRole === 'business_staff') return false;
  if (thread.customerType === 'business' || perspective.actingAsBusiness) return false;
  return thread.customerUid === currentUid;
}

export function buildUnifiedConversationList(params: {
  currentUid: string;
  personalThreads: ChatThread[];
  businessThreads: BusinessChatThread[];
  memberships: BusinessMembership[];
  knownBusinesses: BusinessProfile[];
  knownUsers: UserProfile[];
  onlineUserIds: string[];
  activeIdentityFilter?: ActiveIdentityFilter;
}): UnifiedConversationEntry[] {
  const {
    currentUid,
    personalThreads,
    businessThreads,
    memberships,
    knownBusinesses,
    knownUsers,
    onlineUserIds,
    activeIdentityFilter,
  } = params;

  const entries: UnifiedConversationEntry[] = [];
  const includePersonalThreads = !activeIdentityFilter || activeIdentityFilter.mode === 'normal';

  if (includePersonalThreads) {
    for (const thread of personalThreads) {
      const status = getThreadOnlineStatus(thread, currentUid, onlineUserIds);
      const partner = !thread.isGroup && thread.partnerUid
        ? knownUsers.find((u) => u.uid === thread.partnerUid)
        : undefined;
      const displayName = partner?.displayName?.trim() || thread.title;
      const displayHandle = partner?.handle?.trim()
        ? sanitizeHandle(partner.handle)
        : thread.partnerHandle;
      const displayAvatar = normalizeAssetUrl(
        partner?.avatarUrl || thread.partnerAvatar || ''
      );
      const displayVerified = Boolean(!thread.isGroup && partner?.isVerified);

      entries.push({
        key: `personal:${thread.id}`,
        kind: 'personal',
        viewerRole: thread.isGroup ? 'group' : 'personal_dm',
        threadId: thread.id,
        updatedAtMs: thread.updatedAtMs,
        displayName,
        displayHandle,
        displayAvatar,
        displayVerified,
        counterpartyType: thread.isGroup ? 'group' : 'personal',
        counterpartyUid: thread.partnerUid,
        actingAsBusiness: null,
        replyIdentityLabel: 'Personal',
        canReply: true,
        isReadOnlyViewer: false,
        isUnread: false,
        snippet: formatLastMessageSnippet(thread.lastMessageText),
        isGroup: thread.isGroup,
        memberCount: thread.memberIds.length,
        isOnline: Boolean(status.isOnline),
        personalThread: thread,
      });
    }
  }

  for (const bThread of businessThreads) {
    const perspective = resolveBusinessThreadPerspective(bThread, {
      currentUid,
      memberships,
      knownBusinesses,
      knownUsers,
      activeBusinessProfileId:
        activeIdentityFilter?.mode === 'business'
          ? activeIdentityFilter.businessProfileId
          : null,
    });
    if (!isBusinessThreadVisibleForIdentity(bThread, perspective, currentUid, activeIdentityFilter)) {
      continue;
    }

    const isPersonalCounterpartyOnline =
      perspective.counterpartyType === 'personal' &&
      Boolean(perspective.counterpartyUid) &&
      onlineUserIds.includes(perspective.counterpartyUid!);

    entries.push({
      key: `business:${bThread.id}`,
      kind: 'business',
      viewerRole: perspective.viewerRole,
      threadId: bThread.id,
      updatedAtMs: bThread.updatedAtMs,
      displayName: perspective.counterpartyName,
      displayHandle: perspective.counterpartyHandle,
      displayAvatar: perspective.counterpartyAvatar,
      displayVerified: perspective.counterpartyVerified,
      counterpartyType: perspective.counterpartyType,
      counterpartyUid: perspective.counterpartyUid,
      counterpartyBusinessProfileId: perspective.counterpartyBusinessProfileId,
      counterpartyBusinessSlug: perspective.counterpartyBusinessSlug,
      actingAsBusiness: perspective.actingAsBusiness,
      replyIdentityLabel: perspective.actingAsBusiness
        ? perspective.actingAsBusiness.displayName
        : 'Personal',
      canReply: perspective.canReply,
      isReadOnlyViewer: perspective.isReadOnlyViewer,
      isUnread: perspective.isUnread,
      snippet: formatLastMessageSnippet(bThread.lastMessageText),
      linkedProductTitle: bThread.linkedProductTitle,
      businessStatus: bThread.status,
      isGroup: false,
      isOnline: isPersonalCounterpartyOnline,
      businessThread: bThread,
    });
  }

  entries.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  return entries;
}

export function filterUnifiedConversations(
  entries: UnifiedConversationEntry[],
  rawQuery: string
): UnifiedConversationEntry[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return entries;
  return entries.filter((entry) => {
    if (entry.displayName.toLowerCase().includes(q)) return true;
    if (entry.displayHandle.toLowerCase().includes(q)) return true;
    if (entry.snippet.toLowerCase().includes(q)) return true;
    if (
      entry.actingAsBusiness &&
      (entry.actingAsBusiness.displayName.toLowerCase().includes(q) ||
        entry.actingAsBusiness.slug.toLowerCase().includes(q))
    ) {
      return true;
    }
    if (
      entry.linkedProductTitle &&
      entry.linkedProductTitle.toLowerCase().includes(q)
    ) {
      return true;
    }
    return false;
  });
}

export function countUnreadUnifiedConversations(
  entries: UnifiedConversationEntry[]
): number {
  return entries.filter((e) => e.isUnread).length;
}

export type UnifiedDirectoryTarget =
  | {
      key: string;
      kind: 'personal';
      user: UserProfile;
      displayName: string;
      handle: string;
      avatarUrl: string;
      bio: string;
      location: string;
      verified: boolean;
      online: boolean;
    }
  | {
      key: string;
      kind: 'business';
      business: BusinessProfile;
      displayName: string;
      handle: string;
      avatarUrl: string;
      bio: string;
      location: string;
      category: string;
      verified: boolean;
      online: boolean;
    };

export function buildDirectoryTargets(params: {
  currentUid: string;
  communityUsers: UserProfile[];
  businesses: BusinessProfile[];
  onlineUserIds: string[];
  searchQuery: string;
  onlineOnly?: boolean;
  excludeBusinessId?: string | null;
  mode?: PlatformMode;
}): UnifiedDirectoryTarget[] {
  const {
    currentUid,
    communityUsers,
    businesses,
    onlineUserIds,
    searchQuery,
    onlineOnly = false,
    excludeBusinessId = null,
    mode = 'normal',
  } = params;

  const q = searchQuery.trim().toLowerCase();
  const list: UnifiedDirectoryTarget[] = [];

  // In Business mode, personal member profiles are never listed in directory/chat discovery
  if (mode === 'normal') {
    for (const user of communityUsers) {
      if (!user.uid || user.uid === currentUid) continue;
      const online = onlineUserIds.includes(user.uid);
      if (onlineOnly && !online) continue;
      if (q) {
        const hay = `${user.displayName} ${user.handle} ${user.bio || ''} ${user.location || ''}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      list.push({
        key: `personal:${user.uid}`,
        kind: 'personal',
        user,
        displayName: user.displayName,
        handle: sanitizeHandle(user.handle),
        avatarUrl: normalizeAssetUrl(user.avatarUrl),
        bio: user.bio || '',
        location: user.location || '',
        verified: Boolean(user.isVerified),
        online,
      });
    }
  }

  for (const biz of businesses) {
    if (!biz.id || biz.status === 'SUSPENDED') continue;
    if (excludeBusinessId && biz.id === excludeBusinessId) continue;
    if (!excludeBusinessId && biz.ownerUid === currentUid) continue;
    if (onlineOnly) continue;
    if (q) {
      const hay = `${biz.displayName} ${biz.slug} ${biz.category} ${biz.bio || ''} ${biz.location || ''}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }
    list.push({
      key: `business:${biz.id}`,
      kind: 'business',
      business: biz,
      displayName: biz.displayName,
      handle: biz.slug,
      avatarUrl: normalizeAssetUrl(biz.logoUrl),
      bio: biz.bio || '',
      location: biz.location || '',
      category: biz.category,
      verified: Boolean(biz.verified),
      online: false,
    });
  }

  return list;
}
