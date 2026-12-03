import type {
  BusinessMembership,
  BusinessNotification,
  BusinessProfile,
} from '../types/business';
import type {
  BusinessChatMessage,
  BusinessChatMessageType,
  BusinessChatProductAttachment,
  BusinessChatSenderType,
  BusinessChatStatus,
  BusinessChatThread,
} from '../types/businessChat';
import type { UserProfile } from '../types/social';
import { buildBusinessChatDocId } from '../utils/unifiedMessaging';

const STORAGE_BIZ_CHATS = 'looma_autostart_biz_chats_v1';
const STORAGE_BIZ_MSGS = 'looma_autostart_biz_msgs_v1';
const STORAGE_BIZ_NOTIFICATIONS = 'looma_autostart_biz_notifications_v1';
const SYNC_EVENT = 'looma-autostart-biz-chats-updated';
const NOTIF_SYNC_EVENT = 'looma-autostart-biz-notifications-updated';

export function getAutostartSeedBusinesses(
  currentProfile: Pick<UserProfile, 'uid' | 'displayName' | 'handle' | 'avatarUrl'>
): BusinessProfile[] {
  const now = Date.now();
  return [
    {
      id: 'bp_alex_design',
      slug: 'alex-design-co',
      displayName: 'Alex Design Co.',
      category: 'Studio & Services',
      bio: 'Independent industrial design studio & custom tactile lighting commissions.',
      logoUrl: '/images/post_cafe_workspace_1794518949649.jpg',
      bannerUrl: '/images/post_architecture_1794518948238.jpg',
      location: 'San Francisco, CA',
      currency: 'USD',
      ownerUid: currentProfile.uid,
      status: 'ACTIVE',
      verified: true,
      followersCount: 148,
      createdAtMs: now - 86400000 * 40,
      updatedAtMs: now - 1000 * 60 * 30,
    },
    {
      id: 'bp_sophia_atelier',
      slug: 'sophia-atelier',
      displayName: 'Sophia Atelier',
      category: 'Home & Living',
      bio: 'Architectural ceramics, brass lighting, and spatial objects from San Francisco.',
      logoUrl: '/images/post_architecture_1794518948238.jpg',
      bannerUrl: '/images/post_cafe_workspace_1794518949649.jpg',
      location: 'San Francisco, CA',
      currency: 'USD',
      ownerUid: 'creator_sophia',
      status: 'ACTIVE',
      verified: true,
      followersCount: 640,
      createdAtMs: now - 86400000 * 60,
      updatedAtMs: now - 1000 * 60 * 20,
    },
    {
      id: 'bp_marcus_optics',
      slug: 'vance-optics',
      displayName: 'Vance Optics',
      category: 'Photography & Gear',
      bio: 'Alpine field camera straps, brass lens hoods, and fine art darkroom prints.',
      logoUrl: '/images/post_alpine_trail_1794518949014.jpg',
      bannerUrl: '/images/post_alpine_trail_1794518949014.jpg',
      location: 'Seattle, WA',
      currency: 'USD',
      ownerUid: 'creator_marcus',
      status: 'ACTIVE',
      verified: false,
      followersCount: 295,
      createdAtMs: now - 86400000 * 20,
      updatedAtMs: now - 1000 * 60 * 45,
    },
  ];
}

export function getAutostartSeedMemberships(
  currentProfile: Pick<UserProfile, 'uid' | 'displayName' | 'handle' | 'avatarUrl'>
): BusinessMembership[] {
  const now = Date.now();
  return [
    {
      id: `bp_alex_design_${currentProfile.uid}`,
      businessProfileId: 'bp_alex_design',
      uid: currentProfile.uid,
      role: 'OWNER',
      status: 'ACTIVE',
      invitedByUid: currentProfile.uid,
      displayName: currentProfile.displayName,
      handle: currentProfile.handle,
      avatarUrl: currentProfile.avatarUrl,
      createdAtMs: now - 86400000 * 40,
      updatedAtMs: now - 1000 * 60 * 30,
    },
  ];
}

function buildSeedBusinessState(
  currentProfile: UserProfile
): {
  threads: BusinessChatThread[];
  messagesByChat: Record<string, BusinessChatMessage[]>;
} {
  const now = Date.now();
  const threadToSophiaBizId = buildBusinessChatDocId('bp_sophia_atelier', currentProfile.uid);
  const threadFromMarcusToAlexBizId = buildBusinessChatDocId('bp_alex_design', 'creator_marcus');

  const threads: BusinessChatThread[] = [
    {
      id: threadToSophiaBizId,
      businessProfileId: 'bp_sophia_atelier',
      businessName: 'Sophia Atelier',
      businessAvatar: '/images/post_architecture_1794518948238.jpg',
      businessSlug: 'sophia-atelier',
      customerUid: currentProfile.uid,
      customerName: currentProfile.displayName,
      customerAvatar: currentProfile.avatarUrl,
      customerHandle: currentProfile.handle,
      participantIds: [currentProfile.uid, 'creator_sophia'],
      status: 'open',
      labels: ['product'],
      assignedUid: '',
      linkedProductId: 'prod_atelier_lamp',
      linkedProductTitle: 'Brushed Brass Atelier Desk Lamp',
      linkedProductPrice: '$240.00',
      linkedProductImage: '/images/post_architecture_1794518948238.jpg',
      lastMessageText: 'Yes! Warm 2700K LED bulb is included and ships in 24h.',
      lastMessageSenderId: 'creator_sophia',
      lastMessageSenderType: 'business',
      unreadByBusiness: false,
      unreadByCustomer: true,
      createdAtMs: now - 1000 * 60 * 45,
      updatedAtMs: now - 1000 * 60 * 2,
    },
    {
      id: threadFromMarcusToAlexBizId,
      businessProfileId: 'bp_alex_design',
      businessName: 'Alex Design Co.',
      businessAvatar: '/images/post_cafe_workspace_1794518949649.jpg',
      businessSlug: 'alex-design-co',
      customerUid: 'creator_marcus',
      customerName: 'Marcus Vance',
      customerAvatar: '/images/avatar_kenji_1794518947553.jpg',
      customerHandle: 'marcus.vance',
      participantIds: ['creator_marcus', currentProfile.uid],
      status: 'open',
      labels: ['custom-order'],
      assignedUid: '',
      lastMessageText: 'Hi Alex Design Co., do you accept custom walnut desk commissions?',
      lastMessageSenderId: 'creator_marcus',
      lastMessageSenderType: 'customer',
      unreadByBusiness: true,
      unreadByCustomer: false,
      createdAtMs: now - 1000 * 60 * 25,
      updatedAtMs: now - 1000 * 60 * 8,
    },
  ];

  const messagesByChat: Record<string, BusinessChatMessage[]> = {
    [threadToSophiaBizId]: [
      {
        id: 'bmsg_seed_sa_1',
        chatId: threadToSophiaBizId,
        businessProfileId: 'bp_sophia_atelier',
        customerUid: currentProfile.uid,
        senderUid: currentProfile.uid,
        senderType: 'customer',
        senderName: currentProfile.displayName,
        senderAvatar: currentProfile.avatarUrl,
        text: 'Hi Sophia Atelier! Does the Brushed Brass Atelier Desk Lamp include the warm 2700K bulb?',
        messageType: 'product',
        productAttachment: {
          productId: 'prod_atelier_lamp',
          title: 'Brushed Brass Atelier Desk Lamp',
          priceCents: 24000,
          currency: 'USD',
          imageUrl: '/images/post_architecture_1794518948238.jpg',
          storeSlug: 'sophia-atelier',
        },
        participantIds: [currentProfile.uid, 'creator_sophia'],
        createdAtMs: now - 1000 * 60 * 44,
      },
      {
        id: 'bmsg_seed_sa_2',
        chatId: threadToSophiaBizId,
        businessProfileId: 'bp_sophia_atelier',
        customerUid: currentProfile.uid,
        senderUid: 'creator_sophia',
        senderType: 'business',
        senderName: 'Sophia Atelier',
        senderAvatar: '/images/post_architecture_1794518948238.jpg',
        text: 'Yes! Warm 2700K LED bulb is included and ships in 24h.',
        messageType: 'text',
        participantIds: [currentProfile.uid, 'creator_sophia'],
        createdAtMs: now - 1000 * 60 * 2,
      },
    ],
    [threadFromMarcusToAlexBizId]: [
      {
        id: 'bmsg_seed_ad_1',
        chatId: threadFromMarcusToAlexBizId,
        businessProfileId: 'bp_alex_design',
        customerUid: 'creator_marcus',
        senderUid: 'creator_marcus',
        senderType: 'customer',
        senderName: 'Marcus Vance',
        senderAvatar: '/images/avatar_kenji_1794518947553.jpg',
        text: 'Hi Alex Design Co., do you accept custom walnut desk commissions?',
        messageType: 'text',
        participantIds: ['creator_marcus', currentProfile.uid],
        createdAtMs: now - 1000 * 60 * 8,
      },
    ],
  };

  return { threads, messagesByChat };
}

function readLocalState(currentProfile: UserProfile): {
  threads: BusinessChatThread[];
  messagesByChat: Record<string, BusinessChatMessage[]>;
} {
  if (typeof window === 'undefined') {
    return buildSeedBusinessState(currentProfile);
  }
  try {
    const rawThreads = window.localStorage.getItem(STORAGE_BIZ_CHATS);
    const rawMsgs = window.localStorage.getItem(STORAGE_BIZ_MSGS);
    if (rawThreads && rawMsgs) {
      const parsedThreads = JSON.parse(rawThreads);
      const parsedMsgs = JSON.parse(rawMsgs);
      if (Array.isArray(parsedThreads) && parsedMsgs && typeof parsedMsgs === 'object') {
        return {
          threads: parsedThreads as BusinessChatThread[],
          messagesByChat: parsedMsgs as Record<string, BusinessChatMessage[]>,
        };
      }
    }
  } catch {
    // Fall back to deterministic seed
  }
  const seed = buildSeedBusinessState(currentProfile);
  writeLocalState(seed.threads, seed.messagesByChat);
  return seed;
}

function writeLocalState(
  threads: BusinessChatThread[],
  messagesByChat: Record<string, BusinessChatMessage[]>
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_BIZ_CHATS, JSON.stringify(threads));
    window.localStorage.setItem(STORAGE_BIZ_MSGS, JSON.stringify(messagesByChat));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  } catch {
    // Ignore storage quota issues
  }
}

export function subscribeLocalAutostartBusinessChats(
  currentProfile: UserProfile,
  onChange: (threads: BusinessChatThread[]) => void
): () => void {
  const emit = () => {
    const state = readLocalState(currentProfile);
    onChange(
      [...state.threads].sort((a, b) => b.updatedAtMs - a.updatedAtMs)
    );
  };
  emit();
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(SYNC_EVENT, emit);
  return () => window.removeEventListener(SYNC_EVENT, emit);
}

export function subscribeLocalAutostartBusinessMessages(
  currentProfile: UserProfile,
  chatId: string,
  onChange: (messages: BusinessChatMessage[]) => void
): () => void {
  const emit = () => {
    const state = readLocalState(currentProfile);
    const list = state.messagesByChat[chatId] || [];
    onChange([...list].sort((a, b) => a.createdAtMs - b.createdAtMs));
  };
  emit();
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(SYNC_EVENT, emit);
  return () => window.removeEventListener(SYNC_EVENT, emit);
}

export function startOrOpenLocalAutostartBusinessChat(
  currentProfile: UserProfile,
  params: {
    businessProfileId: string;
    businessName: string;
    businessAvatar: string;
    businessSlug: string;
    businessOwnerUid: string;
    customerUid: string;
    customerName: string;
    customerAvatar: string;
    customerHandle: string;
    customerType?: 'personal' | 'business';
    customerBusinessProfileId?: string;
    actorUid: string;
    initialMessage?: string;
    linkedProduct?: {
      id: string;
      title: string;
      priceFormatted: string;
      imageUrl?: string;
      priceCents?: number;
      currency?: string;
      storeSlug?: string;
    };
  }
): BusinessChatThread {
  const state = readLocalState(currentProfile);
  const isBusinessInitiator =
    params.customerType === 'business' && Boolean(params.customerBusinessProfileId);
  const chatId = buildBusinessChatDocId(
    params.businessProfileId,
    params.customerUid,
    isBusinessInitiator ? params.customerBusinessProfileId : undefined
  );
  const now = Date.now();
  let thread = state.threads.find((t) => t.id === chatId);
  const isTargetBusinessActor =
    !isBusinessInitiator &&
    params.actorUid !== params.customerUid &&
    params.actorUid === params.businessOwnerUid;

  if (!thread) {
    thread = {
      id: chatId,
      businessProfileId: params.businessProfileId,
      businessName: params.businessName,
      businessAvatar: params.businessAvatar,
      businessSlug: params.businessSlug,
      customerUid: params.customerUid,
      customerName: params.customerName,
      customerAvatar: params.customerAvatar,
      customerHandle: params.customerHandle,
      ...(isBusinessInitiator && params.customerBusinessProfileId
        ? {
            customerType: 'business' as const,
            customerBusinessProfileId: params.customerBusinessProfileId,
          }
        : {}),
      participantIds: Array.from(
        new Set([params.customerUid, params.businessOwnerUid, params.actorUid].filter(Boolean))
      ),
      status: 'open',
      labels: [],
      assignedUid: '',
      ...(params.linkedProduct
        ? {
            linkedProductId: params.linkedProduct.id,
            linkedProductTitle: params.linkedProduct.title,
            linkedProductPrice: params.linkedProduct.priceFormatted,
            ...(params.linkedProduct.imageUrl
              ? { linkedProductImage: params.linkedProduct.imageUrl }
              : {}),
          }
        : {}),
      lastMessageText: params.initialMessage?.trim() || 'Started a conversation',
      lastMessageSenderId: params.actorUid,
      lastMessageSenderType: isTargetBusinessActor ? 'business' : 'customer',
      unreadByBusiness: !isTargetBusinessActor,
      unreadByCustomer: isTargetBusinessActor,
      createdAtMs: now,
      updatedAtMs: now,
    };
    state.threads = [thread, ...state.threads];
  } else if (params.linkedProduct) {
    thread = {
      ...thread,
      linkedProductId: params.linkedProduct.id,
      linkedProductTitle: params.linkedProduct.title,
      linkedProductPrice: params.linkedProduct.priceFormatted,
      ...(params.linkedProduct.imageUrl
        ? { linkedProductImage: params.linkedProduct.imageUrl }
        : {}),
      updatedAtMs: now,
    };
    state.threads = state.threads.map((t) => (t.id === chatId ? thread! : t));
  }

  if (params.initialMessage?.trim()) {
    const cleanText = params.initialMessage.trim();
    const msg: BusinessChatMessage = {
      id: `bmsg_local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      chatId,
      businessProfileId: thread.businessProfileId,
      customerUid: thread.customerUid,
      senderUid: params.actorUid,
      senderType: isTargetBusinessActor ? 'business' : 'customer',
      senderName: isTargetBusinessActor ? params.businessName : params.customerName,
      senderAvatar: isTargetBusinessActor ? params.businessAvatar : params.customerAvatar,
      text: cleanText,
      messageType: params.linkedProduct ? 'product' : 'text',
      ...(params.linkedProduct && typeof params.linkedProduct.priceCents === 'number'
        ? {
            productAttachment: {
              productId: params.linkedProduct.id,
              title: params.linkedProduct.title,
              priceCents: params.linkedProduct.priceCents,
              currency: params.linkedProduct.currency || 'USD',
              imageUrl: params.linkedProduct.imageUrl || '',
              ...(params.linkedProduct.storeSlug
                ? { storeSlug: params.linkedProduct.storeSlug }
                : {}),
            },
          }
        : {}),
      participantIds: thread.participantIds,
      createdAtMs: now,
    };
    state.messagesByChat[chatId] = [...(state.messagesByChat[chatId] || []), msg];
    thread = {
      ...thread,
      lastMessageText: cleanText,
      lastMessageSenderId: params.actorUid,
      lastMessageSenderType: msg.senderType,
      unreadByBusiness: msg.senderType === 'customer',
      unreadByCustomer: msg.senderType === 'business',
      updatedAtMs: now,
    };
    state.threads = state.threads.map((t) => (t.id === chatId ? thread! : t));
  }

  writeLocalState(state.threads, state.messagesByChat);
  return thread;
}

export function sendLocalAutostartBusinessMessage(
  currentProfile: UserProfile,
  params: {
    thread: BusinessChatThread;
    senderUid: string;
    senderType: BusinessChatSenderType;
    senderName: string;
    senderAvatar: string;
    text: string;
    messageType?: BusinessChatMessageType;
    productAttachment?: BusinessChatProductAttachment;
  }
): BusinessChatMessage {
  const cleanText = params.text.trim();
  if (!cleanText) throw new Error('Enter a message before sending.');
  const state = readLocalState(currentProfile);
  const now = Date.now();
  const msg: BusinessChatMessage = {
    id: `bmsg_local_${now}_${Math.random().toString(36).slice(2, 7)}`,
    chatId: params.thread.id,
    businessProfileId: params.thread.businessProfileId,
    customerUid: params.thread.customerUid,
    senderUid: params.senderUid,
    senderType: params.senderType,
    senderName: params.senderName,
    senderAvatar: params.senderAvatar,
    text: cleanText,
    messageType: params.messageType || 'text',
    ...(params.productAttachment ? { productAttachment: params.productAttachment } : {}),
    participantIds: params.thread.participantIds,
    createdAtMs: now,
  };
  state.messagesByChat[params.thread.id] = [
    ...(state.messagesByChat[params.thread.id] || []),
    msg,
  ];
  state.threads = state.threads.map((t) =>
    t.id === params.thread.id
      ? {
          ...t,
          lastMessageText: cleanText,
          lastMessageSenderId: params.senderUid,
          lastMessageSenderType: params.senderType,
          unreadByBusiness: params.senderType === 'customer',
          unreadByCustomer: params.senderType !== 'customer',
          updatedAtMs: now,
        }
      : t
  );
  writeLocalState(state.threads, state.messagesByChat);
  return msg;
}

export function markLocalAutostartBusinessChatRead(
  currentProfile: UserProfile,
  chatId: string,
  viewerRole: 'customer' | 'business'
): void {
  const state = readLocalState(currentProfile);
  const target = state.threads.find((t) => t.id === chatId);
  if (!target) return;
  const needsUpdate =
    viewerRole === 'business' ? target.unreadByBusiness : target.unreadByCustomer;
  if (!needsUpdate) return;
  state.threads = state.threads.map((t) =>
    t.id === chatId
      ? viewerRole === 'business'
        ? { ...t, unreadByBusiness: false }
        : { ...t, unreadByCustomer: false }
      : t
  );
  writeLocalState(state.threads, state.messagesByChat);
}

export function updateLocalAutostartBusinessChatStatus(
  currentProfile: UserProfile,
  chatId: string,
  status: BusinessChatStatus
): void {
  const state = readLocalState(currentProfile);
  state.threads = state.threads.map((t) =>
    t.id === chatId ? { ...t, status, updatedAtMs: Date.now() } : t
  );
  writeLocalState(state.threads, state.messagesByChat);
}

export function deleteLocalAutostartBusinessMessage(
  currentProfile: UserProfile,
  chatId: string,
  messageId: string,
  actorUid: string
): void {
  const state = readLocalState(currentProfile);
  const remaining = (state.messagesByChat[chatId] || []).filter((m) => m.id !== messageId);
  state.messagesByChat[chatId] = remaining;
  const latest = remaining.length > 0 ? remaining[remaining.length - 1] : null;
  state.threads = state.threads.map((t) =>
    t.id === chatId
      ? {
          ...t,
          lastMessageText: latest ? latest.text.slice(0, 500) : 'No messages yet',
          lastMessageSenderId: latest ? latest.senderUid : actorUid,
          lastMessageSenderType: latest ? latest.senderType : 'system',
          updatedAtMs: Date.now(),
        }
      : t
  );
  writeLocalState(state.threads, state.messagesByChat);
}

export function deleteLocalAutostartBusinessThread(
  currentProfile: UserProfile,
  chatId: string
): void {
  const state = readLocalState(currentProfile);
  state.threads = state.threads.filter((t) => t.id !== chatId);
  delete state.messagesByChat[chatId];
  writeLocalState(state.threads, state.messagesByChat);
}

function buildSeedBusinessNotifications(): BusinessNotification[] {
  const now = Date.now();
  return [
    {
      id: 'bnotif_local_1',
      businessProfileId: 'bp_alex_design',
      actorId: 'creator_marcus',
      actorName: 'Marcus Vance',
      actorAvatar: '/images/post_alpine_trail_1794518949014.jpg',
      type: 'comment',
      title: 'Marcus Vance sent a Page inquiry',
      body: 'Asked about brushed bronze finish options for the studio lamp.',
      targetId: buildBusinessChatDocId('bp_alex_design', 'creator_marcus'),
      read: false,
      createdAtMs: now - 1000 * 60 * 5,
    },
    {
      id: 'bnotif_local_2',
      businessProfileId: 'bp_alex_design',
      actorId: 'creator_sophia',
      actorName: 'Sophia Chen',
      actorAvatar: '/images/post_architecture_1794518948238.jpg',
      type: 'follow',
      title: 'Sophia Chen started following Alex Design Co.',
      body: 'Your Page reached 148 followers this week.',
      targetId: 'bp_alex_design',
      read: false,
      createdAtMs: now - 1000 * 60 * 32,
    },
    {
      id: 'bnotif_local_3',
      businessProfileId: 'bp_alex_design',
      actorId: 'creator_maya',
      actorName: 'Maya Patel',
      actorAvatar: '/images/post_cafe_workspace_1794518949649.jpg',
      type: 'order',
      title: 'New commission deposit received',
      body: 'Order #AD-4091 confirmed for Custom Task Lamp Series.',
      targetId: 'ord_ad_4091',
      read: true,
      createdAtMs: now - 1000 * 60 * 95,
    },
  ];
}

function readLocalBusinessNotifications(): BusinessNotification[] {
  if (typeof window === 'undefined') {
    return buildSeedBusinessNotifications();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_BIZ_NOTIFICATIONS);
    if (raw === null) {
      const seed = buildSeedBusinessNotifications();
      window.localStorage.setItem(STORAGE_BIZ_NOTIFICATIONS, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BusinessNotification[]) : [];
  } catch {
    return buildSeedBusinessNotifications();
  }
}

function writeLocalBusinessNotifications(items: BusinessNotification[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_BIZ_NOTIFICATIONS, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(NOTIF_SYNC_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function subscribeLocalAutostartBusinessNotifications(
  bpId: string,
  onChange: (items: BusinessNotification[]) => void
): () => void {
  if (!bpId) {
    onChange([]);
    return () => {};
  }
  const emit = () => {
    const list = readLocalBusinessNotifications()
      .filter((item) => item.businessProfileId === bpId)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
    onChange(list);
  };
  emit();
  const handleSync = () => emit();
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_BIZ_NOTIFICATIONS) {
      emit();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener(NOTIF_SYNC_EVENT, handleSync);
    window.addEventListener('storage', handleStorage);
  }
  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener(NOTIF_SYNC_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
    }
  };
}

export function markLocalAutostartBusinessNotificationRead(
  bpId: string,
  notificationId: string
): void {
  const next = readLocalBusinessNotifications().map((item) =>
    item.businessProfileId === bpId && item.id === notificationId
      ? { ...item, read: true }
      : item
  );
  writeLocalBusinessNotifications(next);
}

export function markAllLocalAutostartBusinessNotificationsRead(bpId: string): void {
  const next = readLocalBusinessNotifications().map((item) =>
    item.businessProfileId === bpId ? { ...item, read: true } : item
  );
  writeLocalBusinessNotifications(next);
}

export function deleteLocalAutostartBusinessNotification(
  bpId: string,
  notificationId: string
): void {
  const next = readLocalBusinessNotifications().filter(
    (item) => !(item.businessProfileId === bpId && item.id === notificationId)
  );
  writeLocalBusinessNotifications(next);
}

export function deleteSelectedLocalAutostartBusinessNotifications(
  bpId: string,
  notificationIds: string[]
): void {
  const idSet = new Set(notificationIds);
  if (idSet.size === 0) return;
  const next = readLocalBusinessNotifications().filter(
    (item) => !(item.businessProfileId === bpId && idSet.has(item.id))
  );
  writeLocalBusinessNotifications(next);
}

export function clearAllLocalAutostartBusinessNotifications(bpId: string): void {
  const next = readLocalBusinessNotifications().filter(
    (item) => item.businessProfileId !== bpId
  );
  writeLocalBusinessNotifications(next);
}
