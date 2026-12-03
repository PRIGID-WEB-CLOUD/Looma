import test from 'node:test';
import assert from 'node:assert/strict';
import type { BusinessMembership, BusinessProfile } from '../types/business';
import type { BusinessChatThread } from '../types/businessChat';
import type { ChatThread, UserProfile } from '../types/social';
import {
  authorizeActiveProfileHeader,
  isPersonalOnlyTab,
  isTabAllowedInMode,
  resolveActiveProfileIdentity,
  resolveSafeNotificationTarget,
  sanitizeActiveTabForMode,
  shouldDeliverRealtimeNotificationInMode,
} from './profileIsolation';
import {
  buildDirectoryTargets,
  buildUnifiedConversationList,
  canUseGroupChatInMode,
  countUnreadUnifiedConversations,
  filterUnifiedConversations,
} from './unifiedMessaging';
import { resolveRouteAccess } from './workspaceAccess';
import {
  installGlobalApiProfileHeaderHook,
  setActiveProfileHeaderContext,
} from '../services/activeProfileHeaders';

const alexUser: UserProfile = {
  uid: 'uid_alex',
  displayName: 'Alex Rivera',
  handle: 'alex.rivera',
  bio: 'Designer',
  avatarUrl: '/alex.jpg',
  location: 'San Francisco',
  interests: [],
  followersCount: 10,
  followingCount: 5,
  onboardingCompleted: true,
  isVerified: false,
  createdAtMs: 1000,
  updatedAtMs: 1000,
};

const sophiaUser: UserProfile = {
  uid: 'uid_sophia',
  displayName: 'Sophia Chen',
  handle: 'sophia.studio',
  bio: 'Architect',
  avatarUrl: '/sophia.jpg',
  location: 'Seattle',
  interests: [],
  followersCount: 100,
  followingCount: 50,
  onboardingCompleted: true,
  isVerified: true,
  createdAtMs: 1000,
  updatedAtMs: 1000,
};

const marcusUser: UserProfile = {
  uid: 'uid_marcus',
  displayName: 'Marcus Vance',
  handle: 'marcus.vance',
  bio: 'Photographer',
  avatarUrl: '/marcus.jpg',
  location: 'Portland',
  interests: [],
  followersCount: 20,
  followingCount: 10,
  onboardingCompleted: true,
  isVerified: true,
  createdAtMs: 1000,
  updatedAtMs: 1000,
};

const alexDesignBiz: BusinessProfile = {
  id: 'bp_alex_design',
  slug: 'alex-design-co',
  displayName: 'Alex Design Co.',
  category: 'Studio & Services',
  bio: 'Design studio',
  logoUrl: '/alex-biz.png',
  bannerUrl: '',
  currency: 'USD',
  ownerUid: 'uid_alex',
  status: 'ACTIVE',
  verified: true,
  followersCount: 50,
  createdAtMs: 1000,
  updatedAtMs: 1000,
};

const alexPrintsBiz: BusinessProfile = {
  id: 'bp_alex_prints',
  slug: 'alex-prints',
  displayName: 'Alex Print Shop',
  category: 'Art & Design',
  bio: 'Fine art prints',
  logoUrl: '/alex-prints.png',
  bannerUrl: '',
  currency: 'USD',
  ownerUid: 'uid_alex',
  status: 'ACTIVE',
  verified: false,
  followersCount: 15,
  createdAtMs: 1000,
  updatedAtMs: 1000,
};

const sophiaBiz: BusinessProfile = {
  id: 'bp_sophia_atelier',
  slug: 'sophia-atelier',
  displayName: 'Sophia Atelier',
  category: 'Home & Living',
  bio: 'Curated objects',
  logoUrl: '/sophia-atelier.png',
  bannerUrl: '',
  currency: 'USD',
  ownerUid: 'uid_sophia',
  status: 'ACTIVE',
  verified: true,
  followersCount: 310,
  createdAtMs: 1000,
  updatedAtMs: 1000,
};

const memberships: BusinessMembership[] = [
  {
    id: 'm1',
    businessProfileId: 'bp_alex_design',
    uid: 'uid_alex',
    role: 'OWNER',
    status: 'ACTIVE',
    invitedByUid: 'uid_alex',
    createdAtMs: 1000,
    updatedAtMs: 1000,
  },
  {
    id: 'm2',
    businessProfileId: 'bp_alex_prints',
    uid: 'uid_alex',
    role: 'OWNER',
    status: 'ACTIVE',
    invitedByUid: 'uid_alex',
    createdAtMs: 1000,
    updatedAtMs: 1000,
  },
];

test('Business mode isolates conversations: zero personal DMs, groups, personal inquiries, or other Pages appear in list or search', () => {
  const personalDm: ChatThread = {
    id: 'chat_alex_sophia',
    title: 'Sophia Chen',
    isGroup: false,
    memberIds: ['uid_alex', 'uid_sophia'],
    partnerUid: 'uid_sophia',
    partnerAvatar: '/sophia.jpg',
    partnerHandle: 'sophia.studio',
    lastMessageText: 'Lunch at noon?',
    lastMessageSenderId: 'uid_sophia',
    createdAtMs: 1000,
    updatedAtMs: 9000,
  };

  const personalGroup: ChatThread = {
    id: 'grp_weekend',
    title: 'Weekend Hike',
    isGroup: true,
    memberIds: ['uid_alex', 'uid_sophia', 'uid_marcus'],
    adminIds: ['uid_alex'],
    partnerAvatar: '',
    partnerHandle: '',
    lastMessageText: 'See you Saturday!',
    lastMessageSenderId: 'uid_marcus',
    createdAtMs: 1000,
    updatedAtMs: 8500,
  };

  const personalCustomerInquiry: BusinessChatThread = {
    id: 'bchat_bp_sophia_atelier_uid_alex',
    businessProfileId: 'bp_sophia_atelier',
    businessName: 'Sophia Atelier',
    businessAvatar: '/sophia-atelier.png',
    businessSlug: 'sophia-atelier',
    customerUid: 'uid_alex',
    customerName: 'Alex Rivera',
    customerAvatar: '/alex.jpg',
    customerHandle: 'alex.rivera',
    participantIds: ['uid_alex', 'uid_sophia'],
    status: 'open',
    labels: [],
    assignedUid: '',
    lastMessageText: 'Personal order question',
    lastMessageSenderId: 'uid_alex',
    lastMessageSenderType: 'customer',
    unreadByBusiness: false,
    unreadByCustomer: true,
    createdAtMs: 1000,
    updatedAtMs: 8000,
  };

  const activeBizInbox: BusinessChatThread = {
    id: 'bchat_bp_alex_design_uid_marcus',
    businessProfileId: 'bp_alex_design',
    businessName: 'Alex Design Co.',
    businessAvatar: '/alex-biz.png',
    businessSlug: 'alex-design-co',
    customerUid: 'uid_marcus',
    customerName: 'Marcus Vance',
    customerAvatar: '/marcus.jpg',
    customerHandle: 'marcus.vance',
    participantIds: ['uid_marcus', 'uid_alex'],
    status: 'open',
    labels: [],
    assignedUid: '',
    lastMessageText: 'Need 4 custom chairs',
    lastMessageSenderId: 'uid_marcus',
    lastMessageSenderType: 'customer',
    unreadByBusiness: true,
    unreadByCustomer: false,
    createdAtMs: 1000,
    updatedAtMs: 5000,
  };

  const otherOwnedBizInbox: BusinessChatThread = {
    id: 'bchat_bp_alex_prints_uid_sophia',
    businessProfileId: 'bp_alex_prints',
    businessName: 'Alex Print Shop',
    businessAvatar: '/alex-prints.png',
    businessSlug: 'alex-prints',
    customerUid: 'uid_sophia',
    customerName: 'Sophia Chen',
    customerAvatar: '/sophia.jpg',
    customerHandle: 'sophia.studio',
    participantIds: ['uid_sophia', 'uid_alex'],
    status: 'open',
    labels: [],
    assignedUid: '',
    lastMessageText: 'Print framing question',
    lastMessageSenderId: 'uid_sophia',
    lastMessageSenderType: 'customer',
    unreadByBusiness: true,
    unreadByCustomer: false,
    createdAtMs: 1000,
    updatedAtMs: 6000,
  };

  const b2bFromActivePage: BusinessChatThread = {
    id: 'bchat_bp_sophia_atelier_bp_bp_alex_design',
    businessProfileId: 'bp_sophia_atelier',
    businessName: 'Sophia Atelier',
    businessAvatar: '/sophia-atelier.png',
    businessSlug: 'sophia-atelier',
    customerUid: 'uid_alex',
    customerName: 'Alex Design Co.',
    customerAvatar: '/alex-biz.png',
    customerHandle: 'alex-design-co',
    customerType: 'business',
    customerBusinessProfileId: 'bp_alex_design',
    participantIds: ['uid_alex', 'uid_sophia'],
    status: 'open',
    labels: [],
    assignedUid: '',
    lastMessageText: 'Wholesale lighting quote?',
    lastMessageSenderId: 'uid_sophia',
    lastMessageSenderType: 'business',
    unreadByBusiness: false,
    unreadByCustomer: true,
    createdAtMs: 1000,
    updatedAtMs: 7000,
  };

  const allPersonal = [personalDm, personalGroup];
  const allBusiness = [
    personalCustomerInquiry,
    activeBizInbox,
    otherOwnedBizInbox,
    b2bFromActivePage,
  ];

  // In Business mode (Alex Design Co.): only activeBizInbox and b2bFromActivePage appear
  const businessEntries = buildUnifiedConversationList({
    currentUid: 'uid_alex',
    personalThreads: allPersonal,
    businessThreads: allBusiness,
    memberships,
    knownBusinesses: [alexDesignBiz, alexPrintsBiz, sophiaBiz],
    knownUsers: [alexUser, sophiaUser, marcusUser],
    onlineUserIds: ['uid_sophia', 'uid_marcus'],
    activeIdentityFilter: { mode: 'business', businessProfileId: 'bp_alex_design' },
  });

  assert.deepEqual(
    businessEntries.map((e) => e.threadId),
    ['bchat_bp_sophia_atelier_bp_bp_alex_design', 'bchat_bp_alex_design_uid_marcus']
  );
  assert.equal(businessEntries.some((e) => e.kind === 'personal'), false);
  assert.equal(countUnreadUnifiedConversations(businessEntries), 2);
  assert.equal(canUseGroupChatInMode('business'), false);

  // Searching in Business Inbox for personal friend "Lunch" / "Weekend" / "Sophia" must NOT leak personal DM or group
  assert.equal(filterUnifiedConversations(businessEntries, 'Lunch').length, 0);
  assert.equal(filterUnifiedConversations(businessEntries, 'Weekend').length, 0);
  assert.equal(filterUnifiedConversations(businessEntries, 'Marcus').length, 1);

  // Directory in Business mode hides personal users completely
  const businessDir = buildDirectoryTargets({
    currentUid: 'uid_alex',
    communityUsers: [alexUser, sophiaUser, marcusUser],
    businesses: [alexDesignBiz, alexPrintsBiz, sophiaBiz],
    onlineUserIds: ['uid_sophia'],
    searchQuery: '',
    excludeBusinessId: 'bp_alex_design',
    mode: 'business',
  });
  assert.equal(businessDir.some((t) => t.kind === 'personal'), false);
  assert.equal(businessDir.some((t) => t.kind === 'business' && t.business.id === 'bp_sophia_atelier'), true);

  // In Personal mode: personal DMs, groups, and personal customer inquiries appear; Page staff threads do NOT
  const personalEntries = buildUnifiedConversationList({
    currentUid: 'uid_alex',
    personalThreads: allPersonal,
    businessThreads: allBusiness,
    memberships,
    knownBusinesses: [alexDesignBiz, alexPrintsBiz, sophiaBiz],
    knownUsers: [alexUser, sophiaUser, marcusUser],
    onlineUserIds: ['uid_sophia'],
    activeIdentityFilter: { mode: 'normal' },
  });
  assert.deepEqual(
    personalEntries.map((e) => e.threadId),
    ['chat_alex_sophia', 'grp_weekend', 'bchat_bp_sophia_atelier_uid_alex']
  );
  assert.equal(personalEntries.some((e) => e.viewerRole === 'business_staff'), false);
  assert.equal(countUnreadUnifiedConversations(personalEntries), 1);
});

test('Business mode allows Feed, Marketplace, Messages, Notifications, and Business Page while blocking personal-only routes (/connections, /settings) and redirecting them to /feed', () => {
  const blockedRoutes = [
    '/connections',
    '/settings',
    '/business-workspace',
  ];

  for (const path of blockedRoutes) {
    const res = resolveRouteAccess({
      pathname: path,
      isAuthorized: true,
      onboardingCompleted: true,
      authReady: true,
      platformMode: 'business',
      activeBusinessProfileId: 'bp_alex_design',
      activeBusinessSlug: 'alex-design-co',
    });
    assert.equal(res.surface, 'workspace', `path ${path} should resolve to workspace`);
    assert.equal(res.tab, 'feed', `path ${path} should redirect to Business Home (/feed)`);
    assert.equal(res.redirectedFromPersonalRoute, true);
  }

  for (const [allowedPath, expectedTab] of [
    ['/', 'feed'],
    ['/feed', 'feed'],
    ['/marketplace', 'marketplace'],
    ['/marketplace/product/prod_1', 'product-detail'],
    ['/messages', 'messages'],
    ['/notifications', 'notifications'],
    ['/profile', 'profile'],
    ['/search', 'search'],
    ['/post/post_123/comments', 'post-comments'],
    ['/business/alex-design-co', 'business-profile'],
  ] as const) {
    const res = resolveRouteAccess({
      pathname: allowedPath,
      isAuthorized: true,
      onboardingCompleted: true,
      authReady: true,
      platformMode: 'business',
      activeBusinessProfileId: 'bp_alex_design',
      activeBusinessSlug: 'alex-design-co',
    });
    assert.equal(res.surface, 'workspace');
    assert.equal(res.tab, expectedTab);
    assert.ok(!res.redirectedFromPersonalRoute);
  }

  assert.equal(isPersonalOnlyTab('connections'), true);
  assert.equal(isPersonalOnlyTab('settings'), true);
  assert.equal(isPersonalOnlyTab('public-profile'), true);
  assert.equal(isPersonalOnlyTab('feed'), false);
  assert.equal(isPersonalOnlyTab('marketplace'), false);
  assert.equal(isTabAllowedInMode('connections', 'business'), false);
  assert.equal(isTabAllowedInMode('settings', 'business'), false);
  assert.equal(isTabAllowedInMode('feed', 'business'), true);
  assert.equal(isTabAllowedInMode('marketplace', 'business'), true);
  assert.equal(sanitizeActiveTabForMode('connections', 'business'), 'feed');
  assert.equal(sanitizeActiveTabForMode('settings', 'business'), 'feed');
  assert.equal(sanitizeActiveTabForMode('business-workspace', 'business'), 'feed');
  assert.equal(sanitizeActiveTabForMode('feed', 'business'), 'feed');
  assert.equal(sanitizeActiveTabForMode('marketplace', 'business'), 'marketplace');
  assert.equal(sanitizeActiveTabForMode('messages', 'business'), 'messages');
});

test('Cross-profile push/deep-link notification taps and realtime badges are strictly isolated', () => {
  // Tapping a personal chat notification while in Business mode is blocked
  const personalTapInBiz = resolveSafeNotificationTarget({
    platformMode: 'business',
    activeBusinessProfileId: 'bp_alex_design',
    personalUid: 'uid_alex',
    targetScope: 'personal',
    threadKind: 'personal',
    targetTab: 'messages',
  });
  assert.equal(personalTapInBiz.allowed, false);
  if (!personalTapInBiz.allowed) {
    assert.equal(personalTapInBiz.fallbackTab, 'feed');
  }

  // Tapping another owned Page's notification while acting as bp_alex_design is blocked
  const otherBizTap = resolveSafeNotificationTarget({
    platformMode: 'business',
    activeBusinessProfileId: 'bp_alex_design',
    personalUid: 'uid_alex',
    targetScope: 'business',
    targetBusinessProfileId: 'bp_alex_prints',
    targetTab: 'messages',
  });
  assert.equal(otherBizTap.allowed, false);

  // Tapping active business notification succeeds cleanly
  const validBizTap = resolveSafeNotificationTarget({
    platformMode: 'business',
    activeBusinessProfileId: 'bp_alex_design',
    personalUid: 'uid_alex',
    targetScope: 'business',
    targetBusinessProfileId: 'bp_alex_design',
    targetTab: 'messages',
  });
  assert.deepEqual(validBizTap, { allowed: true, targetTab: 'messages' });

  // Personal events never raise badges/toasts in Business mode; business staff events never raise personal alerts
  assert.equal(
    shouldDeliverRealtimeNotificationInMode({
      platformMode: 'business',
      activeBusinessProfileId: 'bp_alex_design',
      eventScope: 'personal',
      viewerRole: 'personal_dm',
    }),
    false
  );
  assert.equal(
    shouldDeliverRealtimeNotificationInMode({
      platformMode: 'business',
      activeBusinessProfileId: 'bp_alex_design',
      eventScope: 'business',
      eventBusinessProfileId: 'bp_alex_design',
      viewerRole: 'business_staff',
    }),
    true
  );
  assert.equal(
    shouldDeliverRealtimeNotificationInMode({
      platformMode: 'normal',
      activeBusinessProfileId: null,
      eventScope: 'business',
      eventBusinessProfileId: 'bp_alex_design',
      viewerRole: 'business_staff',
    }),
    false
  );

  assert.deepEqual(
    resolveActiveProfileIdentity({
      platformMode: 'business',
      personalUid: 'uid_alex',
      activeBusinessProfileId: 'bp_alex_design',
    }),
    { profileType: 'business', profileId: 'bp_alex_design' }
  );
});

test('Server-side profile header authorization validates personal ownership and active business access', () => {
  // Missing explicit header rejected when requireExplicitHeader is true
  const missingReq = authorizeActiveProfileHeader({
    authenticatedUid: 'uid_alex',
    requireExplicitHeader: true,
  });
  assert.equal(missingReq.ok, false);
  if (!missingReq.ok) assert.equal(missingReq.status, 400);

  // Spoofing another user's personal UID rejected 403
  const spoofedPersonal = authorizeActiveProfileHeader({
    headerProfileId: 'uid_sophia',
    headerProfileType: 'personal',
    authenticatedUid: 'uid_alex',
  });
  assert.equal(spoofedPersonal.ok, false);
  if (!spoofedPersonal.ok) assert.equal(spoofedPersonal.status, 403);

  // Matching personal UID allowed
  const validPersonal = authorizeActiveProfileHeader({
    headerProfileId: 'uid_alex',
    headerProfileType: 'personal',
    authenticatedUid: 'uid_alex',
  });
  assert.deepEqual(validPersonal, {
    ok: true,
    profileType: 'personal',
    profileId: 'uid_alex',
    explicit: true,
  });

  // Unauthorized business ID rejected 403
  const unauthorizedBiz = authorizeActiveProfileHeader({
    headerProfileId: 'bp_sophia_atelier',
    headerProfileType: 'business',
    authenticatedUid: 'uid_alex',
    hasBusinessAccess: false,
  });
  assert.equal(unauthorizedBiz.ok, false);
  if (!unauthorizedBiz.ok) assert.equal(unauthorizedBiz.status, 403);

  // Authorized business ID allowed
  const authorizedBiz = authorizeActiveProfileHeader({
    headerProfileId: 'bp_alex_design',
    headerProfileType: 'business',
    authenticatedUid: 'uid_alex',
    hasBusinessAccess: true,
  });
  assert.deepEqual(authorizedBiz, {
    ok: true,
    profileType: 'business',
    profileId: 'bp_alex_design',
    explicit: true,
  });
});

test('Global API profile header hook wraps getter-only configurable fetch and never crashes on non-configurable fetch', async () => {
  const captured: Array<{ url: string; headers: Headers }> = [];
  const baseFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    captured.push({ url, headers: new Headers(init?.headers) });
    return new Response(null, { status: 200 });
  }) as typeof fetch;

  // 1. Prototype or own getter-only configurable fetch (the exact Window getter shape that throws on `window.fetch =`)
  const configurableHost = {
    location: { origin: 'https://looma.example' },
  } as { fetch: typeof fetch; location: { origin: string } };
  Object.defineProperty(configurableHost, 'fetch', {
    get: () => baseFetch,
    configurable: true,
    enumerable: true,
  });

  setActiveProfileHeaderContext({
    platformMode: 'business',
    personalUid: 'uid_alex',
    activeBusinessProfileId: 'bp_alex_design',
  });

  assert.equal(installGlobalApiProfileHeaderHook(configurableHost), true);
  await configurableHost.fetch('/api/marketplace/products');
  assert.equal(captured.length, 1);
  assert.equal(captured[0].headers.get('X-Active-Profile-Id'), 'bp_alex_design');
  assert.equal(captured[0].headers.get('X-Active-Profile-Type'), 'business');

  // 2. Non-configurable getter-only fetch must safely return false instead of throwing TypeError
  const lockedHost = {
    location: { origin: 'https://looma.example' },
  } as { fetch: typeof fetch; location: { origin: string } };
  Object.defineProperty(lockedHost, 'fetch', {
    get: () => baseFetch,
    configurable: false,
    enumerable: true,
  });

  assert.doesNotThrow(() => {
    const ok = installGlobalApiProfileHeaderHook(lockedHost);
    assert.equal(ok, false);
  });

  setActiveProfileHeaderContext(null);
});

