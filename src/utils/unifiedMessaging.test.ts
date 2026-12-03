import test from 'node:test';
import assert from 'node:assert/strict';
import type { BusinessMembership, BusinessProfile } from '../types/business';
import type { BusinessChatThread } from '../types/businessChat';
import type { ChatThread, UserProfile } from '../types/social';
import {
  buildBusinessChatDocId,
  buildDirectoryTargets,
  buildSenderIdentityOptions,
  buildUnifiedConversationList,
  canDeleteBusinessChatMessage,
  canDeleteBusinessChatThread,
  canDeletePersonalChatMessage,
  computePersonalThreadPreviewAfterMessageDelete,
  computeThreadPreviewAfterMessageDelete,
  countUnreadUnifiedConversations,
  filterUnifiedConversations,
  resolveBusinessThreadPerspective,
  resolveOutboundBusinessMessageActor,
} from './unifiedMessaging';

const alexPersonal: UserProfile = {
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

const sophiaPersonal: UserProfile = {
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

const marcusPersonal: UserProfile = {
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
  createdAtMs: 1000,
  updatedAtMs: 1000,
};

const alexBiz: BusinessProfile = {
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

const alexSecondBiz: BusinessProfile = {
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
  followersCount: 12,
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

test('unifies personal DM and business threads chronologically without separation and preserves simultaneous owner/business conversations', () => {
  const personalToSophia: ChatThread = {
    id: 'chat_alex_sophia',
    title: 'Sophia Chen',
    isGroup: false,
    memberIds: ['uid_alex', 'uid_sophia'],
    partnerUid: 'uid_sophia',
    partnerAvatar: '/sophia.jpg',
    partnerHandle: 'sophia.studio',
    lastMessageText: 'See you at 3pm!',
    lastMessageSenderId: 'uid_sophia',
    createdAtMs: 1000,
    updatedAtMs: 2000,
  };

  const inquiryToSophiaAtelier: BusinessChatThread = {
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
    linkedProductTitle: 'Brass Desk Lamp',
    lastMessageText: 'Yes, ships tomorrow!',
    lastMessageSenderId: 'uid_sophia',
    lastMessageSenderType: 'business',
    unreadByBusiness: false,
    unreadByCustomer: true,
    createdAtMs: 1000,
    updatedAtMs: 5000,
  };

  const incomingForAlexDesign: BusinessChatThread = {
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
    lastMessageText: 'Can you quote a custom desk?',
    lastMessageSenderId: 'uid_marcus',
    lastMessageSenderType: 'customer',
    unreadByBusiness: true,
    unreadByCustomer: false,
    createdAtMs: 1000,
    updatedAtMs: 3500,
  };

  const memberships: BusinessMembership[] = [
    {
      id: 'bp_alex_design_uid_alex',
      businessProfileId: 'bp_alex_design',
      uid: 'uid_alex',
      role: 'OWNER',
      status: 'ACTIVE',
      invitedByUid: 'uid_alex',
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
  ];

  const unified = buildUnifiedConversationList({
    currentUid: 'uid_alex',
    personalThreads: [personalToSophia],
    businessThreads: [inquiryToSophiaAtelier, incomingForAlexDesign],
    memberships,
    knownBusinesses: [alexBiz, sophiaBiz],
    knownUsers: [alexPersonal, sophiaPersonal, marcusPersonal],
    onlineUserIds: ['uid_sophia'],
  });

  assert.equal(unified.length, 3);
  assert.deepEqual(
    unified.map((u) => u.threadId),
    [
      'bchat_bp_sophia_atelier_uid_alex',
      'bchat_bp_alex_design_uid_marcus',
      'chat_alex_sophia',
    ]
  );

  // Customer view of Sophia Atelier shows business identity, not Sophia's personal profile
  assert.equal(unified[0].viewerRole, 'business_customer');
  assert.equal(unified[0].displayName, 'Sophia Atelier');
  assert.equal(unified[0].displayHandle, 'sophia-atelier');
  assert.equal(unified[0].displayAvatar, '/sophia-atelier.png');
  assert.equal(unified[0].counterpartyType, 'business');
  assert.equal(unified[0].actingAsBusiness, null);
  assert.equal(unified[0].isUnread, true);

  // Staff view of Alex Design Co. shows Marcus and acts as Alex Design Co.
  assert.equal(unified[1].viewerRole, 'business_staff');
  assert.equal(unified[1].displayName, 'Marcus Vance');
  assert.equal(unified[1].displayHandle, 'marcus.vance');
  assert.equal(unified[1].actingAsBusiness?.displayName, 'Alex Design Co.');
  assert.equal(unified[1].actingAsBusiness?.slug, 'alex-design-co');
  assert.equal(unified[1].canReply, true);
  assert.equal(unified[1].isUnread, true);

  // Simultaneous personal DM with Sophia remains completely distinct
  assert.equal(unified[2].viewerRole, 'personal_dm');
  assert.equal(unified[2].displayName, 'Sophia Chen');
  assert.equal(unified[2].displayHandle, 'sophia.studio');
  assert.equal(unified[2].isOnline, true);

  assert.equal(countUnreadUnifiedConversations(unified), 2);
});

test('enforces business reply identity and RBAC permissions (VIEWER cannot reply, EDITOR/ADMIN/OWNER reply as business)', () => {
  const thread: BusinessChatThread = {
    id: 'bchat_bp_alex_design_uid_marcus',
    businessProfileId: 'bp_alex_design',
    businessName: 'Alex Design Co.',
    businessAvatar: '/alex-biz.png',
    businessSlug: 'alex-design-co',
    customerUid: 'uid_marcus',
    customerName: 'Marcus Vance',
    customerAvatar: '/marcus.jpg',
    customerHandle: 'marcus.vance',
    participantIds: ['uid_marcus', 'uid_editor', 'uid_viewer'],
    status: 'open',
    labels: [],
    assignedUid: '',
    lastMessageText: 'Hello',
    lastMessageSenderId: 'uid_marcus',
    lastMessageSenderType: 'customer',
    unreadByBusiness: true,
    unreadByCustomer: false,
    createdAtMs: 1000,
    updatedAtMs: 2000,
  };

  const editorMembership: BusinessMembership[] = [
    {
      id: 'bp_alex_design_uid_editor',
      businessProfileId: 'bp_alex_design',
      uid: 'uid_editor',
      role: 'EDITOR',
      status: 'ACTIVE',
      invitedByUid: 'uid_alex',
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
  ];
  const editorUser: UserProfile = {
    ...alexPersonal,
    uid: 'uid_editor',
    displayName: 'Sam Staff',
    handle: 'sam.staff',
    avatarUrl: '/sam.jpg',
  };

  const editorPerspective = resolveBusinessThreadPerspective(thread, {
    currentUid: 'uid_editor',
    memberships: editorMembership,
    knownBusinesses: [alexBiz],
    knownUsers: [marcusPersonal, editorUser],
  });
  assert.equal(editorPerspective.canReply, true);
  assert.equal(editorPerspective.isReadOnlyViewer, false);

  const actor = resolveOutboundBusinessMessageActor(editorPerspective, editorUser);
  assert.equal(actor.senderType, 'business');
  // Reply MUST use the business identity, not Sam Staff's personal identity
  assert.equal(actor.senderName, 'Alex Design Co.');
  assert.equal(actor.senderAvatar, '/alex-biz.png');

  const viewerMembership: BusinessMembership[] = [
    {
      id: 'bp_alex_design_uid_viewer',
      businessProfileId: 'bp_alex_design',
      uid: 'uid_viewer',
      role: 'VIEWER',
      status: 'ACTIVE',
      invitedByUid: 'uid_alex',
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
  ];
  const viewerPerspective = resolveBusinessThreadPerspective(thread, {
    currentUid: 'uid_viewer',
    memberships: viewerMembership,
    knownBusinesses: [alexBiz],
    knownUsers: [marcusPersonal],
  });
  assert.equal(viewerPerspective.canReply, false);
  assert.equal(viewerPerspective.isReadOnlyViewer, true);
});

test('supports multiple business profiles owned by one user and filters across personal & business identities', () => {
  const memberships: BusinessMembership[] = [
    {
      id: 'm1',
      businessProfileId: alexBiz.id,
      uid: alexPersonal.uid,
      role: 'OWNER',
      status: 'ACTIVE',
      invitedByUid: alexPersonal.uid,
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
    {
      id: 'm2',
      businessProfileId: alexSecondBiz.id,
      uid: alexPersonal.uid,
      role: 'OWNER',
      status: 'ACTIVE',
      invitedByUid: alexPersonal.uid,
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
  ];

  const options = buildSenderIdentityOptions(alexPersonal, memberships, [
    alexBiz,
    alexSecondBiz,
    sophiaBiz,
  ]);
  assert.equal(options.length, 3);
  assert.equal(options[0].type, 'personal');
  assert.equal(options[1].type, 'business');
  assert.equal(options[2].type, 'business');

  assert.equal(
    buildBusinessChatDocId('bp_sophia_atelier', 'uid_alex'),
    'bchat_bp_sophia_atelier_uid_alex'
  );
  assert.equal(
    buildBusinessChatDocId('bp_sophia_atelier', 'uid_alex', 'bp_alex_design'),
    'bchat_bp_sophia_atelier_bp_bp_alex_design'
  );

  const list = buildUnifiedConversationList({
    currentUid: 'uid_alex',
    personalThreads: [],
    businessThreads: [
      {
        id: 'b1',
        businessProfileId: alexSecondBiz.id,
        businessName: alexSecondBiz.displayName,
        businessAvatar: alexSecondBiz.logoUrl,
        businessSlug: alexSecondBiz.slug,
        customerUid: 'uid_marcus',
        customerName: 'Marcus Vance',
        customerAvatar: '/marcus.jpg',
        customerHandle: 'marcus.vance',
        participantIds: ['uid_marcus', 'uid_alex'],
        status: 'open',
        labels: [],
        assignedUid: '',
        lastMessageText: 'Framing options?',
        lastMessageSenderId: 'uid_marcus',
        lastMessageSenderType: 'customer',
        unreadByBusiness: true,
        unreadByCustomer: false,
        createdAtMs: 1000,
        updatedAtMs: 2000,
      },
    ],
    memberships,
    knownBusinesses: [alexBiz, alexSecondBiz],
    knownUsers: [marcusPersonal],
    onlineUserIds: [],
  });

  assert.equal(filterUnifiedConversations(list, 'alex-prints').length, 1);
  assert.equal(filterUnifiedConversations(list, 'marcus').length, 1);
  assert.equal(filterUnifiedConversations(list, 'nonexistent').length, 0);

  const targets = buildDirectoryTargets({
    currentUid: 'uid_alex',
    communityUsers: [alexPersonal, sophiaPersonal, marcusPersonal],
    businesses: [alexBiz, sophiaBiz],
    onlineUserIds: ['uid_sophia'],
    searchQuery: 'sophia',
  });
  // Directory shows BOTH Sophia's personal account AND Sophia Atelier business profile
  assert.equal(targets.length, 2);
  assert.equal(targets[0].kind, 'personal');
  assert.equal(targets[1].kind, 'business');
});

test('enforces RBAC for deleting business chat messages and threads', () => {
  const b2cThread: BusinessChatThread = {
    id: 'bchat_bp_alex_design_uid_marcus',
    businessProfileId: 'bp_alex_design',
    businessName: 'Alex Design Co.',
    businessAvatar: '/alex-biz.png',
    businessSlug: 'alex-design-co',
    customerUid: 'uid_marcus',
    customerName: 'Marcus Vance',
    customerAvatar: '/marcus.jpg',
    customerHandle: 'marcus.vance',
    participantIds: ['uid_marcus', 'uid_alex', 'uid_admin', 'uid_editor', 'uid_viewer'],
    status: 'open',
    labels: [],
    assignedUid: '',
    lastMessageText: 'Hello',
    lastMessageSenderId: 'uid_marcus',
    lastMessageSenderType: 'customer',
    unreadByBusiness: true,
    unreadByCustomer: false,
    createdAtMs: 1000,
    updatedAtMs: 2000,
  };

  const memberships: BusinessMembership[] = [
    {
      id: 'm_owner',
      businessProfileId: 'bp_alex_design',
      uid: 'uid_alex',
      role: 'OWNER',
      status: 'ACTIVE',
      invitedByUid: 'uid_alex',
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
    {
      id: 'm_admin',
      businessProfileId: 'bp_alex_design',
      uid: 'uid_admin',
      role: 'ADMIN',
      status: 'ACTIVE',
      invitedByUid: 'uid_alex',
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
    {
      id: 'm_editor',
      businessProfileId: 'bp_alex_design',
      uid: 'uid_editor',
      role: 'EDITOR',
      status: 'ACTIVE',
      invitedByUid: 'uid_alex',
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
    {
      id: 'm_viewer',
      businessProfileId: 'bp_alex_design',
      uid: 'uid_viewer',
      role: 'VIEWER',
      status: 'ACTIVE',
      invitedByUid: 'uid_alex',
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
    {
      id: 'm_sophia_owner',
      businessProfileId: 'bp_sophia_atelier',
      uid: 'uid_sophia',
      role: 'OWNER',
      status: 'ACTIVE',
      invitedByUid: 'uid_sophia',
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
    {
      id: 'm_sophia_viewer',
      businessProfileId: 'bp_sophia_atelier',
      uid: 'uid_sophia_viewer',
      role: 'VIEWER',
      status: 'ACTIVE',
      invitedByUid: 'uid_sophia',
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
  ];

  const bizMsg = { senderType: 'business' as const, senderUid: 'uid_alex' };
  const custMsg = { senderType: 'customer' as const, senderUid: 'uid_marcus' };
  const sysMsg = { senderType: 'system' as const, senderUid: 'uid_marcus' };

  const ownerPerspective = resolveBusinessThreadPerspective(b2cThread, {
    currentUid: 'uid_alex',
    memberships,
    knownBusinesses: [alexBiz, sophiaBiz],
    knownUsers: [alexPersonal, marcusPersonal],
  });
  const adminPerspective = resolveBusinessThreadPerspective(b2cThread, {
    currentUid: 'uid_admin',
    memberships,
    knownBusinesses: [alexBiz, sophiaBiz],
    knownUsers: [alexPersonal, marcusPersonal],
  });
  const editorPerspective = resolveBusinessThreadPerspective(b2cThread, {
    currentUid: 'uid_editor',
    memberships,
    knownBusinesses: [alexBiz, sophiaBiz],
    knownUsers: [alexPersonal, marcusPersonal],
  });
  const viewerPerspective = resolveBusinessThreadPerspective(b2cThread, {
    currentUid: 'uid_viewer',
    memberships,
    knownBusinesses: [alexBiz, sophiaBiz],
    knownUsers: [alexPersonal, marcusPersonal],
  });
  const customerPerspective = resolveBusinessThreadPerspective(b2cThread, {
    currentUid: 'uid_marcus',
    memberships,
    knownBusinesses: [alexBiz, sophiaBiz],
    knownUsers: [alexPersonal, marcusPersonal],
  });

  // Target business OWNER, ADMIN, EDITOR can delete any message in their business inbox
  for (const p of [ownerPerspective, adminPerspective, editorPerspective]) {
    assert.equal(canDeleteBusinessChatMessage(p, bizMsg), true);
    assert.equal(canDeleteBusinessChatMessage(p, custMsg), true);
    assert.equal(canDeleteBusinessChatMessage(p, sysMsg), true);
  }

  // VIEWER cannot delete messages
  assert.equal(canDeleteBusinessChatMessage(viewerPerspective, bizMsg, 'uid_viewer'), false);
  assert.equal(canDeleteBusinessChatMessage(viewerPerspective, custMsg, 'uid_viewer'), false);

  // Personal customer can delete their own sent messages in a business chat, but not business or system messages
  assert.equal(canDeleteBusinessChatMessage(customerPerspective, custMsg, 'uid_marcus'), true);
  assert.equal(canDeleteBusinessChatMessage(customerPerspective, custMsg, 'uid_other'), false);
  assert.equal(canDeleteBusinessChatMessage(customerPerspective, bizMsg, 'uid_marcus'), false);
  assert.equal(canDeleteBusinessChatMessage(customerPerspective, sysMsg, 'uid_marcus'), false);

  // Thread deletion: only OWNER and ADMIN on target business
  assert.equal(canDeleteBusinessChatThread(ownerPerspective), true);
  assert.equal(canDeleteBusinessChatThread(adminPerspective), true);
  assert.equal(canDeleteBusinessChatThread(editorPerspective), false);
  assert.equal(canDeleteBusinessChatThread(viewerPerspective), false);
  assert.equal(canDeleteBusinessChatThread(customerPerspective), false);

  // B2B thread: initiator business OWNER can delete own ('customer' side) messages only, not target business messages or thread
  const b2bThread: BusinessChatThread = {
    ...b2cThread,
    id: 'bchat_bp_alex_design_bp_bp_sophia_atelier',
    customerUid: 'uid_sophia',
    customerName: 'Sophia Atelier',
    customerType: 'business',
    customerBusinessProfileId: 'bp_sophia_atelier',
    participantIds: ['uid_sophia', 'uid_sophia_viewer', 'uid_alex'],
  };

  const b2bInitiatorOwner = resolveBusinessThreadPerspective(b2bThread, {
    currentUid: 'uid_sophia',
    memberships,
    knownBusinesses: [alexBiz, sophiaBiz],
    knownUsers: [alexPersonal, sophiaPersonal],
  });
  const b2bInitiatorViewer = resolveBusinessThreadPerspective(b2bThread, {
    currentUid: 'uid_sophia_viewer',
    memberships,
    knownBusinesses: [alexBiz, sophiaBiz],
    knownUsers: [alexPersonal, sophiaPersonal],
  });

  assert.equal(
    canDeleteBusinessChatMessage(b2bInitiatorOwner, {
      senderType: 'customer',
      senderUid: 'uid_sophia',
    }),
    true
  );
  assert.equal(canDeleteBusinessChatMessage(b2bInitiatorOwner, bizMsg), false);
  assert.equal(canDeleteBusinessChatThread(b2bInitiatorOwner), false);
  assert.equal(
    canDeleteBusinessChatMessage(b2bInitiatorViewer, {
      senderType: 'customer',
      senderUid: 'uid_sophia',
    }),
    false
  );
});

test('recomputes business thread preview accurately after message deletion', () => {
  const remaining = [
    {
      id: 'm1',
      text: 'First inquiry',
      senderUid: 'uid_marcus',
      senderType: 'customer' as const,
      createdAtMs: 1000,
    },
    {
      id: 'm3',
      text: 'Latest remaining reply',
      senderUid: 'uid_alex',
      senderType: 'business' as const,
      createdAtMs: 3000,
    },
    {
      id: 'm2',
      text: 'Middle message',
      senderUid: 'uid_marcus',
      senderType: 'customer' as const,
      createdAtMs: 2000,
    },
  ];

  const preview = computeThreadPreviewAfterMessageDelete(remaining, 'uid_alex');
  assert.equal(preview.lastMessageText, 'Latest remaining reply');
  assert.equal(preview.lastMessageSenderId, 'uid_alex');
  assert.equal(preview.lastMessageSenderType, 'business');

  const emptyPreview = computeThreadPreviewAfterMessageDelete([], 'uid_alex');
  assert.equal(emptyPreview.lastMessageText, 'No messages yet');
  assert.equal(emptyPreview.lastMessageSenderId, 'uid_alex');
  assert.equal(emptyPreview.lastMessageSenderType, 'system');
});

test('enforces authorization and preview updates for deleting personal DM and group messages', () => {
  const dmThread: ChatThread = {
    id: 'dm_alex_sophia',
    title: 'Sophia Chen',
    isGroup: false,
    memberIds: ['uid_alex', 'uid_sophia'],
    partnerUid: 'uid_sophia',
    partnerAvatar: '/sophia.jpg',
    partnerHandle: 'sophia.studio',
    lastMessageText: 'Hey!',
    lastMessageSenderId: 'uid_alex',
    createdAtMs: 1000,
    updatedAtMs: 2000,
  };

  // In a DM, users can delete only their own messages; non-members cannot delete anything
  assert.equal(canDeletePersonalChatMessage(dmThread, { senderId: 'uid_alex' }, 'uid_alex'), true);
  assert.equal(canDeletePersonalChatMessage(dmThread, { senderId: 'uid_sophia' }, 'uid_alex'), false);
  assert.equal(canDeletePersonalChatMessage(dmThread, { senderId: 'uid_alex' }, 'uid_marcus'), false);

  const groupThread: ChatThread = {
    id: 'grp_design',
    title: 'Design Team',
    isGroup: true,
    memberIds: ['uid_alex', 'uid_sophia', 'uid_marcus'],
    adminIds: ['uid_alex'],
    partnerAvatar: '',
    partnerHandle: '',
    lastMessageText: 'Updates',
    lastMessageSenderId: 'uid_marcus',
    createdAtMs: 1000,
    updatedAtMs: 3000,
  };

  // Group members can delete their own messages; group admins can also delete other members' messages
  assert.equal(canDeletePersonalChatMessage(groupThread, { senderId: 'uid_marcus' }, 'uid_marcus'), true);
  assert.equal(canDeletePersonalChatMessage(groupThread, { senderId: 'uid_sophia' }, 'uid_marcus'), false);
  assert.equal(canDeletePersonalChatMessage(groupThread, { senderId: 'uid_marcus' }, 'uid_alex'), true);

  const preview = computePersonalThreadPreviewAfterMessageDelete(
    [
      { id: 'm1', text: 'Earlier note', senderId: 'uid_alex', createdAtMs: 1000 },
      { id: 'm2', text: 'Newest remaining note', senderId: 'uid_sophia', createdAtMs: 2500 },
    ],
    'uid_alex'
  );
  assert.equal(preview.lastMessageText, 'Newest remaining note');
  assert.equal(preview.lastMessageSenderId, 'uid_sophia');

  const empty = computePersonalThreadPreviewAfterMessageDelete([], 'uid_alex');
  assert.equal(empty.lastMessageText, 'No messages yet');
  assert.equal(empty.lastMessageSenderId, 'uid_alex');
});
