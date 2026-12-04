import type {
  AccountType,
  AppNotification,
  ChatMessage,
  ChatReadReceipt,
  ChatThread,
  ChatTypingStatus,
  DirectChatParticipantResolution,
  FeedFilter,
  FeedSortOrder,
  Post,
  PostCategory,
  PostComment,
  StoryGroup,
  StoryItem,
  UserProfile,
  VerificationRequest,
} from '../types/social';

export const POST_CATEGORIES: PostCategory[] = [
  'Architecture',
  'Photography',
  'Design',
  'Travel',
  'Journal',
];

export const INTEREST_OPTIONS: string[] = [
  'Architecture',
  'Photography',
  'Industrial Design',
  'Alpine Travel',
  'Typography',
  'Analog Film',
  'Urbanism',
  'Studio Craft',
];

export const BUSINESS_ACCOUNT_CATEGORIES: string[] = [
  'Art & Design',
  'Fashion & Apparel',
  'Home & Living',
  'Beauty & Wellness',
  'Electronics & Tech',
  'Food & Pantry',
  'Studio & Services',
  'Creator & Media',
  'General Merchandise',
];

export function isSafeExternalHttpUrl(raw?: string): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeSafeHttpUrl(raw?: string, maxLength = 200): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, maxLength);
  if (!trimmed) return '';
  return isSafeExternalHttpUrl(trimmed) ? trimmed : '';
}

export function validateBusinessAccountDetails(
  category: string,
  websiteUrl?: string
): { valid: boolean; error?: string } {
  const cleanCategory = (category || '').trim();
  if (cleanCategory.length < 2 || cleanCategory.length > 60) {
    return {
      valid: false,
      error: 'Choose a business category between 2 and 60 characters.',
    };
  }
  const cleanUrl = (websiteUrl || '').trim();
  if (cleanUrl.length > 200) {
    return {
      valid: false,
      error: 'Business website URL must be 200 characters or fewer.',
    };
  }
  if (cleanUrl && !isSafeExternalHttpUrl(cleanUrl)) {
    return {
      valid: false,
      error: 'Business website URL must start with https:// or http://.',
    };
  }
  return { valid: true };
}

export function sanitizeHandle(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 32);
  return cleaned.length >= 2 ? cleaned : 'looma_member';
}

const LIVE_STORAGE_ORIGIN = 'https://looma.prigidcollection.workers.dev';

function isNonWorkerPreviewHostname(hostname: string): boolean {
  const clean = hostname.trim().toLowerCase();
  return (
    clean === 'localhost' ||
    clean === '127.0.0.1' ||
    clean.endsWith('.run.app')
  );
}

export function normalizeAssetUrl(url: string, hostnameOverride?: string): string {
  if (!url) return '';
  if (url.startsWith('/src/assets/images/')) {
    return url.replace('/src/assets/images/', '/images/');
  }
  if (url.startsWith('/api/storage/file/')) {
    const runtimeHost =
      hostnameOverride !== undefined
        ? hostnameOverride
        : typeof window !== 'undefined' && window.location
          ? window.location.hostname
          : '';
    if (runtimeHost && isNonWorkerPreviewHostname(runtimeHost)) {
      return `${LIVE_STORAGE_ORIGIN}${url}`;
    }
  }
  return url;
}

export function normalizeCategoryName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 40);
}

export function normalizeCategorySlug(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return cleaned || 'category';
}

export function mergeCategoryNames(
  customNames: string[],
  defaults: string[] = POST_CATEGORIES
): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const raw of [...defaults, ...customNames]) {
    const clean = normalizeCategoryName(raw);
    const key = clean.toLowerCase();
    if (clean && !seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}

export function validatePostInput(
  caption: string,
  category: string,
  hasAttachment: boolean = false,
  allowedCategories?: string[]
): { valid: boolean; error?: string } {
  const trimmed = caption.trim();
  if (!trimmed && !hasAttachment) {
    return { valid: false, error: 'Write a caption or attach media/link before publishing.' };
  }
  if (trimmed.length > 1200) {
    return {
      valid: false,
      error: 'Caption must be 1,200 characters or fewer.',
    };
  }
  const cleanCategory = normalizeCategoryName(category || '');
  if (!cleanCategory || cleanCategory.length > 40) {
    return { valid: false, error: 'Choose a valid topic category.' };
  }
  if (allowedCategories === undefined) {
    if (!POST_CATEGORIES.some((c) => c.toLowerCase() === cleanCategory.toLowerCase())) {
      return { valid: false, error: 'Choose a valid topic category.' };
    }
  } else if (allowedCategories.length > 0) {
    if (!allowedCategories.some((c) => c.toLowerCase() === cleanCategory.toLowerCase())) {
      return { valid: false, error: 'Choose a valid topic category.' };
    }
  }
  return { valid: true };
}

export function validateProfileInput(
  displayName: string,
  handle: string,
  bio: string
): { valid: boolean; error?: string } {
  const name = displayName.trim();
  const cleanHandle = handle.trim().replace(/^@+/, '');
  if (name.length < 1 || name.length > 60) {
    return {
      valid: false,
      error: 'Display name must be between 1 and 60 characters.',
    };
  }
  if (!/^[a-zA-Z0-9_.]{2,32}$/.test(cleanHandle)) {
    return {
      valid: false,
      error:
        'Handle must be 2–32 characters using letters, numbers, dots, or underscores.',
    };
  }
  if (bio.trim().length > 280) {
    return { valid: false, error: 'Bio must be 280 characters or fewer.' };
  }
  return { valid: true };
}

export function validateCommentInput(text: string): {
  valid: boolean;
  error?: string;
} {
  const trimmed = text.trim();
  if (!trimmed) {
    return { valid: false, error: 'Comment cannot be empty.' };
  }
  if (trimmed.length > 500) {
    return { valid: false, error: 'Comment must be 500 characters or fewer.' };
  }
  return { valid: true };
}

export function filterAndSortFeed(params: {
  posts: Post[];
  pageSize: number;
  visibleCount: number;
  filter: FeedFilter;
  sortOrder?: FeedSortOrder;
  followedUserIds?: string[];
  currentUserId?: string;
  searchQuery?: string;
}): { items: Post[]; filteredTotal: number; hasMore: boolean } {
  const {
    posts,
    pageSize,
    visibleCount,
    filter,
    sortOrder = 'latest',
    followedUserIds = [],
    currentUserId = '',
    searchQuery = '',
  } = params;
  const query = searchQuery.trim().toLowerCase();
  const followedSet = new Set(followedUserIds);

  const filtered = posts
    .filter((post) => {
      if (filter === 'Following') {
        const isFollowingOrSelf =
          followedSet.has(post.authorId) ||
          (Boolean(currentUserId) && post.authorId === currentUserId);
        if (!isFollowingOrSelf) return false;
      } else if (filter !== 'All' && post.category !== filter) {
        return false;
      }
      if (!query) return true;
      if (query.startsWith('#')) {
        const cleanTag = normalizeHashtag(query);
        if (cleanTag && extractHashtags(post.caption).includes(cleanTag)) {
          return true;
        }
      }
      return (
        post.caption.toLowerCase().includes(query) ||
        post.authorName.toLowerCase().includes(query) ||
        post.authorHandle.toLowerCase().includes(query) ||
        post.category.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      if (sortOrder === 'top') {
        const diff = b.likesCount - a.likesCount;
        if (diff !== 0) return diff;
      }
      return b.createdAtMs - a.createdAtMs;
    });

  const safeLimit = Math.max(pageSize, visibleCount);
  const items = filtered.slice(0, safeLimit);
  return {
    items,
    filteredTotal: filtered.length,
    hasMore: items.length < filtered.length,
  };
}

export function paginateFeed(
  posts: Post[],
  pageSize: number,
  visibleCount: number,
  category: 'All' | PostCategory,
  searchQuery: string
): { items: Post[]; filteredTotal: number; hasMore: boolean } {
  return filterAndSortFeed({
    posts,
    pageSize,
    visibleCount,
    filter: category,
    sortOrder: 'latest',
    searchQuery,
  });
}

export function togglePostLikeState(
  post: Post,
  currentlyLiked: boolean
): { post: Post; liked: boolean } {
  const nextLiked = !currentlyLiked;
  const nextLikes = Math.max(0, post.likesCount + (nextLiked ? 1 : -1));
  return {
    liked: nextLiked,
    post: {
      ...post,
      likesCount: nextLikes,
    },
  };
}

export function countUnreadNotifications(
  notifications: AppNotification[]
): number {
  return notifications.reduce((acc, item) => acc + (item.read ? 0 : 1), 0);
}

export function deleteNotificationItem(
  notifications: AppNotification[],
  notificationId: string
): AppNotification[] {
  return notifications.filter((item) => item.id !== notificationId);
}

export function formatRelativeTime(
  timestampMs: number,
  nowMs: number = Date.now()
): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  const date = new Date(timestampMs);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatLastMessageSnippet(
  text: string | null | undefined
): string {
  if (!text || !text.trim()) return 'No messages yet';
  const clean = text.trim();
  if (parseVoiceNote(clean) || clean.startsWith('[voice:')) {
    return '🎤 Voice message';
  }
  const gifData = parseGifMessage(clean);
  if (gifData || clean.startsWith('[gif:')) {
    if (gifData?.caption) {
      return `🎬 GIF: ${gifData.caption}`;
    }
    return '🎬 GIF';
  }
  const callData = parseCallMessage(clean);
  if (callData || clean.startsWith('[call:') || clean.startsWith('call:')) {
    return callData?.isAudioOnly ? '📞 Voice call' : '📹 Video call';
  }
  const missedCallData = parseMissedCallMessage(clean);
  if (missedCallData || clean.startsWith('[missed-call:') || clean.startsWith('missed-call:')) {
    return missedCallData?.isAudioOnly ? '📞 Missed voice call' : '📹 Missed video call';
  }
  return clean.length > 80 ? `${clean.slice(0, 77)}...` : clean;
}

export function buildChatPreview(messages: ChatMessage[]): string {
  if (messages.length === 0) return 'No messages yet';
  const sorted = [...messages].sort((a, b) => a.createdAtMs - b.createdAtMs);
  const latest = sorted[sorted.length - 1];
  return formatLastMessageSnippet(latest.text);
}

export function resolvePublicProfile(
  targetUid: string,
  currentProfile: UserProfile,
  seedCreators: UserProfile[],
  posts: Post[]
): UserProfile | null {
  if (targetUid === currentProfile.uid) {
    return currentProfile;
  }
  const seedMatch = seedCreators.find((c) => c.uid === targetUid);
  if (seedMatch) {
    return seedMatch;
  }
  const authorPost = posts.find((p) => p.authorId === targetUid);
  if (!authorPost) return null;
  return {
    uid: authorPost.authorId,
    displayName: authorPost.authorName,
    handle: authorPost.authorHandle,
    bio: 'Creator on Looma.',
    avatarUrl: authorPost.authorAvatar,
    location: 'Looma Community',
    interests: [authorPost.category],
    followersCount: 0,
    followingCount: 0,
    onboardingCompleted: true,
    isVerified: Boolean(authorPost.authorVerified),
    createdAtMs: authorPost.createdAtMs,
    updatedAtMs: authorPost.updatedAtMs,
  };
}

export function toggleFollowState(
  followedIds: string[],
  targetUid: string,
  currentFollowingCount: number,
  currentUid?: string
): { followedIds: string[]; isFollowing: boolean; followingCount: number } {
  const cleanTarget = (targetUid || '').trim();
  const cleanSelf = (currentUid || '').trim();
  const sanitizedFollowed = cleanSelf
    ? followedIds.filter((id) => id !== cleanSelf)
    : followedIds;

  if (!cleanTarget || (cleanSelf && cleanTarget === cleanSelf)) {
    return {
      followedIds: sanitizedFollowed,
      isFollowing: false,
      followingCount: Math.max(0, cleanSelf ? sanitizedFollowed.length : currentFollowingCount),
    };
  }

  const already = sanitizedFollowed.includes(cleanTarget);
  if (already) {
    return {
      followedIds: sanitizedFollowed.filter((id) => id !== cleanTarget),
      isFollowing: false,
      followingCount: Math.max(0, currentFollowingCount - 1),
    };
  }
  return {
    followedIds: [...sanitizedFollowed, cleanTarget],
    isFollowing: true,
    followingCount: currentFollowingCount + 1,
  };
}

export function validateAuthForm(
  mode: 'signin' | 'signup',
  handle: string,
  displayName: string = ''
): { valid: boolean; error?: string } {
  const cleanHandle = handle.trim().replace(/^@+/, '');
  if (!/^[a-zA-Z0-9_.]{2,32}$/.test(cleanHandle)) {
    return {
      valid: false,
      error:
        'Handle must be 2–32 characters using letters, numbers, dots, or underscores.',
    };
  }
  if (mode === 'signup') {
    const trimmedName = displayName.trim();
    if (trimmedName.length < 1 || trimmedName.length > 60) {
      return {
        valid: false,
        error: 'Display name must be between 1 and 60 characters.',
      };
    }
  }
  return { valid: true };
}

export function computeConnections(
  users: UserProfile[],
  followerIds: string[],
  followedIds: string[]
): {
  followers: UserProfile[];
  following: UserProfile[];
  friends: UserProfile[];
} {
  const byId = new Map<string, UserProfile>();
  for (const user of users) {
    byId.set(user.uid, user);
  }
  const followerSet = new Set(followerIds);
  const followedSet = new Set(followedIds);

  const followers = followerIds.map((id) => {
    let u = byId.get(id);
    if (!u) {
      u = {
        uid: id,
        displayName: id.replace(/_/g, ' ').replace(/^creator\s*/i, 'Creator '),
        handle: id.replace(/^creator_/, ''),
        bio: 'Community member on Looma.',
        avatarUrl: '/images/avatar_maya_1794518947315.jpg',
        location: 'Looma Network',
        interests: ['Architecture', 'Design'],
        followersCount: 1,
        followingCount: 1,
        onboardingCompleted: true,
        createdAtMs: Date.now() - 86400_000,
        updatedAtMs: Date.now(),
      };
    }
    return u;
  });

  const following = followedIds.map((id) => {
    let u = byId.get(id);
    if (!u) {
      u = {
        uid: id,
        displayName: id.replace(/_/g, ' ').replace(/^creator\s*/i, 'Creator '),
        handle: id.replace(/^creator_/, ''),
        bio: 'Community member on Looma.',
        avatarUrl: '/images/avatar_kenji_1794518947553.jpg',
        location: 'Looma Network',
        interests: ['Photography', 'Travel'],
        followersCount: 1,
        followingCount: 1,
        onboardingCompleted: true,
        createdAtMs: Date.now() - 86400_000,
        updatedAtMs: Date.now(),
      };
    }
    return u;
  });

  const mutualIds = new Set([...followerIds].filter((id) => followedSet.has(id)));
  const friends = Array.from(mutualIds).map((id) => {
    let u = byId.get(id);
    if (!u) {
      u = {
        uid: id,
        displayName: id.replace(/_/g, ' ').replace(/^creator\s*/i, 'Creator '),
        handle: id.replace(/^creator_/, ''),
        bio: 'Mutual friend on Looma.',
        avatarUrl: '/images/avatar_elena_1794518948136.jpg',
        location: 'Looma Network',
        interests: ['Architecture', 'Journal'],
        followersCount: 2,
        followingCount: 2,
        onboardingCompleted: true,
        createdAtMs: Date.now() - 86400_000,
        updatedAtMs: Date.now(),
      };
    }
    return u;
  });

  return { followers, following, friends };
}

export function computeOtherUserConnections(
  targetUid: string,
  currentUser: UserProfile,
  allUsers: UserProfile[],
  myFollowedIds: string[],
  myFollowerIds: string[],
  seedGraph: Record<string, { followers: string[]; following: string[] }>,
  remoteFollowersIds: string[] = [],
  remoteFollowingIds: string[] = []
): {
  followerIds: string[];
  followingIds: string[];
  followers: UserProfile[];
  following: UserProfile[];
  friends: UserProfile[];
} {
  const seedEdge = seedGraph[targetUid];
  const baseFollowers = new Set<string>([
    ...(seedEdge?.followers || []),
    ...remoteFollowersIds,
  ]);
  const baseFollowing = new Set<string>([
    ...(seedEdge?.following || []),
    ...remoteFollowingIds,
  ]);

  if (myFollowedIds.includes(targetUid)) {
    baseFollowers.add(currentUser.uid);
  } else {
    baseFollowers.delete(currentUser.uid);
  }

  if (myFollowerIds.includes(targetUid)) {
    baseFollowing.add(currentUser.uid);
  } else {
    baseFollowing.delete(currentUser.uid);
  }

  baseFollowers.delete(targetUid);
  baseFollowing.delete(targetUid);

  const followerIds = Array.from(baseFollowers);
  const followingIds = Array.from(baseFollowing);
  const pool = [currentUser, ...allUsers.filter((u) => u.uid !== currentUser.uid)];
  const grouped = computeConnections(pool, followerIds, followingIds);

  return {
    followerIds,
    followingIds,
    ...grouped,
  };
}

export function filterUsersByQuery(
  users: UserProfile[],
  searchQuery: string
): UserProfile[] {
  const q = searchQuery.trim().toLowerCase();
  if (!q) return users;
  return users.filter(
    (u) =>
      u.displayName.toLowerCase().includes(q) ||
      u.handle.toLowerCase().includes(q) ||
      u.location.toLowerCase().includes(q) ||
      u.bio.toLowerCase().includes(q) ||
      u.interests.some((topic) => topic.toLowerCase().includes(q))
  );
}

export function isUserOnline(uid: string, onlineUserIds: string[]): boolean {
  return onlineUserIds.includes(uid);
}

export function getThreadOnlineStatus(
  thread: ChatThread,
  currentUid: string,
  onlineUserIds: string[]
): { isOnline: boolean; onlineCount: number; statusLabel: string } {
  const uniqueMembers = Array.from(
    new Set((Array.isArray(thread.memberIds) ? thread.memberIds : []).filter(Boolean))
  );
  const otherMembers = uniqueMembers.filter((id) => id !== currentUid);
  const onlineOthers = otherMembers.filter((id) => onlineUserIds.includes(id));

  if (thread.isGroup) {
    return {
      isOnline: onlineOthers.length > 0,
      onlineCount: onlineOthers.length,
      statusLabel:
        onlineOthers.length > 0
          ? `${onlineOthers.length} online`
          : thread.partnerHandle || `${uniqueMembers.length} members`,
    };
  }

  const online = onlineOthers.length > 0;
  return {
    isOnline: online,
    onlineCount: online ? 1 : 0,
    statusLabel: online ? 'Online' : 'Offline',
  };
}

export const DIRECT_CHAT_SHARED_TITLE = 'Direct Chat';

export function createDirectThreadMemberIds(
  currentUid: string,
  targetUid: string
): { valid: boolean; memberIds: string[]; error?: string } {
  const selfId = (currentUid || '').trim();
  const otherId = (targetUid || '').trim();

  if (!selfId || !otherId) {
    return {
      valid: false,
      memberIds: [],
      error: 'Both participant UIDs are required for a direct conversation.',
    };
  }

  if (selfId === otherId) {
    return {
      valid: false,
      memberIds: [],
      error: 'Cannot start a direct conversation with yourself.',
    };
  }

  return {
    valid: true,
    memberIds: [selfId, otherId],
  };
}

export function matchesDirectThreadParticipants(
  thread: Pick<ChatThread, 'isGroup' | 'memberIds'>,
  uidA: string,
  uidB: string
): boolean {
  if (thread.isGroup || !uidA || !uidB || uidA === uidB) return false;
  const unique = Array.from(
    new Set((Array.isArray(thread.memberIds) ? thread.memberIds : []).filter(Boolean))
  );
  return unique.length === 2 && unique.includes(uidA) && unique.includes(uidB);
}

export function resolveDirectChatParticipant(
  memberIds: string[],
  currentUserUid: string,
  communityUsers: UserProfile[],
  currentUserProfile?: Pick<UserProfile, 'uid'> | null
): DirectChatParticipantResolution {
  const uniqueMembers = Array.from(
    new Set(
      (Array.isArray(memberIds) ? memberIds : [])
        .filter((id): id is string => typeof id === 'string')
        .map((id) => id.trim())
        .filter(Boolean)
    )
  );

  const selfId = (currentUserUid || '').trim();
  const otherIds = uniqueMembers.filter(
    (uid) => uid !== selfId && uid !== currentUserProfile?.uid
  );
  const otherParticipantId = otherIds[0] || null;
  const isValidDirectPair =
    Boolean(selfId) &&
    uniqueMembers.includes(selfId) &&
    uniqueMembers.length === 2 &&
    otherIds.length === 1;

  if (!otherParticipantId) {
    return {
      otherParticipantId: null,
      participant: null,
      displayName: '',
      handle: '',
      avatarUrl: '',
      isResolved: false,
      isValidDirectPair: false,
    };
  }

  const matched =
    communityUsers.find(
      (u) =>
        u.uid === otherParticipantId &&
        u.uid !== selfId &&
        u.uid !== currentUserProfile?.uid
    ) || null;

  if (!matched) {
    return {
      otherParticipantId,
      participant: null,
      displayName: '',
      handle: '',
      avatarUrl: '',
      isResolved: false,
      isValidDirectPair,
    };
  }

  const cleanName = (matched.displayName || '').trim();
  const cleanHandle = (matched.handle || '').trim();
  const cleanAvatar = normalizeAssetUrl(matched.avatarUrl || '');

  return {
    otherParticipantId,
    participant: {
      ...matched,
      avatarUrl: cleanAvatar,
    },
    displayName: cleanName,
    handle: cleanHandle,
    avatarUrl: cleanAvatar,
    isResolved: Boolean(cleanName),
    isValidDirectPair,
  };
}

export function resolveChatThreadForViewer(
  thread: ChatThread,
  currentUserUid: string,
  communityUsers: UserProfile[],
  currentUserProfile?: Pick<UserProfile, 'uid'> | null
): ChatThread {
  const uniqueMembers = Array.from(
    new Set(
      (Array.isArray(thread.memberIds) ? thread.memberIds : [])
        .filter((id): id is string => typeof id === 'string')
        .map((id) => id.trim())
        .filter(Boolean)
    )
  );

  if (thread.isGroup) {
    const leadOtherUid = uniqueMembers.find((uid) => uid !== currentUserUid);
    const leadProfile = leadOtherUid
      ? communityUsers.find(
          (u) => u.uid === leadOtherUid && u.uid !== currentUserUid
        )
      : undefined;
    return {
      ...thread,
      memberIds: uniqueMembers,
      partnerAvatar: leadProfile
        ? normalizeAssetUrl(leadProfile.avatarUrl || '')
        : normalizeAssetUrl(thread.partnerAvatar || ''),
      partnerHandle: `${uniqueMembers.length} members`,
      isParticipantResolved: true,
    };
  }

  const resolved = resolveDirectChatParticipant(
    uniqueMembers,
    currentUserUid,
    communityUsers,
    currentUserProfile
  );

  return {
    ...thread,
    memberIds: uniqueMembers,
    partnerUid: resolved.otherParticipantId || undefined,
    isParticipantResolved: resolved.isResolved,
    title: resolved.isResolved ? resolved.displayName : 'Direct Message',
    partnerAvatar: resolved.isResolved ? resolved.avatarUrl : '',
    partnerHandle: resolved.isResolved ? resolved.handle : '',
  };
}

export function groupStoriesByAuthor(
  stories: StoryItem[],
  currentUid: string,
  viewedStoryIds: string[],
  nowMs: number = Date.now(),
  priorityAuthorId?: string
): StoryGroup[] {
  const active = stories.filter((s) => s.expiresAtMs > nowMs);
  const grouped = new Map<string, StoryItem[]>();

  for (const story of active) {
    const bucket = grouped.get(story.authorId) || [];
    bucket.push(story);
    grouped.set(story.authorId, bucket);
  }

  const groups: StoryGroup[] = [];
  for (const [authorId, items] of grouped.entries()) {
    const sortedItems = [...items].sort((a, b) => a.createdAtMs - b.createdAtMs);
    const latest = sortedItems[sortedItems.length - 1];
    const hasUnviewed = sortedItems.some((s) => !viewedStoryIds.includes(s.id));
    const isBusiness =
      latest.authorType === 'business' || Boolean(latest.businessProfileId);
    groups.push({
      authorId,
      authorType: isBusiness ? 'business' : 'personal',
      ...(latest.businessProfileId
        ? { businessProfileId: latest.businessProfileId }
        : isBusiness
          ? { businessProfileId: authorId }
          : {}),
      ...(latest.actorUid ? { actorUid: latest.actorUid } : {}),
      authorName: latest.authorName,
      authorHandle: latest.authorHandle,
      authorAvatar: latest.authorAvatar,
      authorVerified: sortedItems.some((s) => Boolean(s.authorVerified)),
      items: sortedItems,
      hasUnviewed,
      latestCreatedAtMs: latest.createdAtMs,
    });
  }

  const leadId = priorityAuthorId || currentUid;
  return groups.sort((a, b) => {
    if (a.authorId === leadId) return -1;
    if (b.authorId === leadId) return 1;
    if (leadId !== currentUid) {
      if (a.authorId === currentUid) return -1;
      if (b.authorId === currentUid) return 1;
    }
    if (a.hasUnviewed !== b.hasUnviewed) return a.hasUnviewed ? -1 : 1;
    return b.latestCreatedAtMs - a.latestCreatedAtMs;
  });
}

export function findAccountByHandle(
  accounts: UserProfile[],
  rawHandle: string
): UserProfile | null {
  const normalized = rawHandle.trim().replace(/^@+/, '').toLowerCase();
  if (!normalized) return null;
  return (
    accounts.find((acc) => acc.handle.toLowerCase() === normalized) || null
  );
}

export function canUseAutostart(search: string, hostname: string): boolean {
  const params = new URLSearchParams(search);
  if (params.get('autostart') !== '1') return false;
  const host = hostname.trim().toLowerCase();
  return host === 'localhost' || host === '127.0.0.1';
}

export function isAuthorizedSession(
  hasFirebaseUser: boolean,
  emailVerified: boolean,
  isLocalAutostart: boolean
): boolean {
  if (isLocalAutostart) return true;
  return hasFirebaseUser && emailVerified;
}

export function resolveAppStage(
  isAuthenticated: boolean,
  onboardingCompleted: boolean,
  authReady: boolean = true
): 'loading' | 'auth' | 'onboarding' | 'app' {
  if (!authReady) return 'loading';
  if (!isAuthenticated) return 'auth';
  if (!onboardingCompleted) return 'onboarding';
  return 'app';
}

export function extractFirstUrl(text: string): string | null {
  const match = text.match(/(https?:\/\/[^\s]+)/i);
  if (!match) return null;
  return match[0].replace(/[),.;!?]+$/, '');
}

export type RichMediaKind = 'youtube' | 'vimeo' | 'video' | 'audio' | 'image' | 'link';

export interface ParsedRichUrl {
  url: string;
  kind: RichMediaKind;
  hostname: string;
  embedUrl?: string;
  thumbnailUrl?: string;
  displayTitle: string;
  subtitle: string;
}

export function extractYouTubeVideoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id || null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        return parsed.searchParams.get('v');
      }
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function extractVimeoVideoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'vimeo.com') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) return id;
    }
  } catch {
    return null;
  }
  return null;
}

export function isOpaqueMediaIdentifier(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  const compact = trimmed.replace(/[\s_-]+/g, '');
  if (/^[a-f0-9]{12,}$/i.test(compact)) {
    return true;
  }
  if (/^(?:file|img|image|photo|media|asset|upload|attachment|doc|tmp|temp)[_-]?[a-f0-9]{12,}$/i.test(trimmed)) {
    return true;
  }
  if (/^.+[_-][a-f0-9]{16,}$/i.test(trimmed)) {
    return true;
  }
  if (
    /^[a-f0-9]{8,11}$/i.test(compact) &&
    /[0-9]/.test(compact) &&
    /[a-f]/i.test(compact)
  ) {
    return true;
  }
  if (
    /^[a-f0-9]{8}[-_ ]?[a-f0-9]{4}[-_ ]?[a-f0-9]{4}[-_ ]?[a-f0-9]{4}[-_ ]?[a-f0-9]{12}$/i.test(
      trimmed
    )
  ) {
    return true;
  }
  if (/^\d{10,15}(?:[-_ ]+[a-z0-9]{3,})?$/i.test(trimmed)) {
    return true;
  }
  if (/^\d{8,}$/.test(compact)) {
    return true;
  }
  return false;
}

export function sanitizeMediaTitle(rawTitle?: string): string {
  const trimmed = (rawTitle || '').trim();
  if (!trimmed) return '';
  if (isOpaqueMediaIdentifier(trimmed)) return '';
  return trimmed.slice(0, 120);
}

export function sanitizeUploadedFilenameTitle(filename: string): string {
  const withoutExt = filename.trim().replace(/\.[a-z0-9]{1,8}$/i, '').trim();
  if (!withoutExt || isOpaqueMediaIdentifier(withoutExt)) {
    return '';
  }
  const normalized = withoutExt.replace(/\s+/g, ' ').trim();
  if (!normalized || isOpaqueMediaIdentifier(normalized)) {
    return '';
  }
  return normalized.slice(0, 120);
}

export function isInternalStorageHost(hostname: string | undefined | null): boolean {
  if (!hostname) return false;
  const lower = hostname.toLowerCase();
  return (
    lower === 'cloudflare-r2' ||
    lower === 'r2-storage.local' ||
    lower === 'uploaded-video' ||
    lower === 'uploaded-audio' ||
    lower === 'uploaded-image' ||
    lower === 'media' ||
    lower === 'audio' ||
    lower === 'image' ||
    lower.endsWith('.r2.dev') ||
    lower.endsWith('.cloudflarestorage.com') ||
    lower.includes('workers.dev') ||
    lower.includes('run.app') ||
    lower === 'localhost' ||
    lower === '127.0.0.1'
  );
}

export function parseRichUrl(rawUrl: string, customTitle?: string): ParsedRichUrl | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const safeCustomTitle = sanitizeMediaTitle(customTitle);

  if (trimmed.startsWith('data:video/')) {
    return {
      url: trimmed,
      kind: 'video',
      hostname: 'uploaded-video',
      displayTitle: safeCustomTitle || 'Uploaded Video',
      subtitle: '',
    };
  }
  if (trimmed.startsWith('data:audio/')) {
    return {
      url: trimmed,
      kind: 'audio',
      hostname: 'uploaded-audio',
      displayTitle: safeCustomTitle || 'Uploaded Audio',
      subtitle: '',
    };
  }
  if (trimmed.startsWith('data:image/')) {
    return {
      url: trimmed,
      kind: 'image',
      hostname: 'uploaded-image',
      displayTitle: safeCustomTitle || 'Uploaded Image',
      subtitle: '',
    };
  }

  let parsed: URL;
  const isInternalStorageUrl =
    trimmed.startsWith('/api/storage/file/') ||
    trimmed.startsWith('/api/storage/');
  try {
    parsed = isInternalStorageUrl
      ? new URL(trimmed, 'https://r2-storage.local')
      : new URL(trimmed);
  } catch {
    return null;
  }

  const hostname = isInternalStorageUrl
    ? 'cloudflare-r2'
    : parsed.hostname.replace(/^www\./, '');
  const pathnameLower = parsed.pathname.toLowerCase();
  const isInternal = isInternalStorageUrl || isInternalStorageHost(parsed.hostname);

  const ytId = extractYouTubeVideoId(trimmed);
  if (ytId) {
    return {
      url: trimmed,
      kind: 'youtube',
      hostname,
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}`,
      thumbnailUrl: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
      displayTitle: safeCustomTitle || 'YouTube Video',
      subtitle: 'YouTube',
    };
  }

  const vimeoId = extractVimeoVideoId(trimmed);
  if (vimeoId) {
    return {
      url: trimmed,
      kind: 'vimeo',
      hostname,
      embedUrl: `https://player.vimeo.com/video/${vimeoId}`,
      displayTitle: safeCustomTitle || 'Vimeo Video',
      subtitle: 'Vimeo',
    };
  }

  if (/\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i.test(pathnameLower)) {
    return {
      url: trimmed,
      kind: 'video',
      hostname,
      displayTitle: safeCustomTitle || deriveTitleFromPath(parsed) || 'Video Clip',
      subtitle: isInternal ? '' : hostname,
    };
  }

  if (/\.(mp3|wav|ogg|m4a|aac|flac)(\?.*)?$/i.test(pathnameLower)) {
    return {
      url: trimmed,
      kind: 'audio',
      hostname,
      displayTitle: safeCustomTitle || deriveTitleFromPath(parsed) || 'Audio Track',
      subtitle: isInternal ? '' : hostname,
    };
  }

  if (/\.(png|jpe?g|webp|gif|avif)(\?.*)?$/i.test(pathnameLower)) {
    return {
      url: trimmed,
      kind: 'image',
      hostname,
      displayTitle: safeCustomTitle || deriveTitleFromPath(parsed) || 'Image Link',
      subtitle: isInternal ? '' : hostname,
    };
  }

  const derived = deriveTitleFromPath(parsed);
  return {
    url: trimmed,
    kind: 'link',
    hostname,
    displayTitle: safeCustomTitle || derived || hostname,
    subtitle: parsed.pathname && parsed.pathname !== '/' ? `${hostname}${parsed.pathname}` : trimmed,
  };
}

function deriveTitleFromPath(parsed: URL): string {
  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length === 0) return parsed.hostname.replace(/^www\./, '');
  const rawLast = decodeURIComponent(segments[segments.length - 1])
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .trim();
  if (!rawLast || rawLast.length < 2 || isOpaqueMediaIdentifier(rawLast)) {
    return '';
  }
  const last = rawLast.replace(/[-_]+/g, ' ').trim();
  if (!last || last.length < 2 || isOpaqueMediaIdentifier(last)) {
    return '';
  }
  return last.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 80);
}

export function resolvePostLinkPreview(
  post: Pick<
    Post,
    'caption' | 'linkUrl' | 'imageUrl' | 'videoUrl' | 'audioUrl' | 'mediaTitle'
  >
): ParsedRichUrl | null {
  // Posts with an uploaded photo, video, or audio file render that attachment directly
  // without adding a redundant external link preview card underneath.
  const trimmedImage = (post.imageUrl || '').trim();
  const trimmedVideo = (post.videoUrl || '').trim();
  const trimmedAudio = (post.audioUrl || '').trim();
  if (trimmedImage || trimmedVideo || trimmedAudio) {
    return null;
  }

  const captionUrl = extractFirstUrl(post.caption || '');
  const raw = (post.linkUrl || captionUrl || '').trim();
  if (!raw) return null;

  if (isOpaqueMediaIdentifier(raw) || raw.includes('/file_') || raw.includes('/upload/') || raw.includes('r2-storage')) {
    return null;
  }

  const customTitle = sanitizeMediaTitle(post.mediaTitle) || undefined;

  const parsed = parseRichUrl(raw, customTitle);
  if (!parsed) return null;
  if (
    parsed.kind === 'youtube' ||
    parsed.kind === 'vimeo' ||
    parsed.kind === 'video' ||
    parsed.kind === 'audio'
  ) {
    return null;
  }
  return parsed;
}

export function canSharePostToStory(
  postAuthorId: string,
  currentUid: string,
  postBusinessProfileId?: string,
  manageableBusinessIds?: string[]
): boolean {
  if (!currentUid) return false;
  if (postAuthorId === currentUid) return true;
  if (
    postBusinessProfileId &&
    Array.isArray(manageableBusinessIds) &&
    manageableBusinessIds.includes(postBusinessProfileId)
  ) {
    return true;
  }
  return false;
}

export function buildStoryFromPost(post: Post): {
  imageUrl: string;
  caption: string;
} {
  let imageUrl = (post.imageUrl || '').trim();
  if (!imageUrl) {
    const candidateUrl =
      post.videoUrl || post.linkUrl || extractFirstUrl(post.caption) || '';
    const parsed = candidateUrl
      ? parseRichUrl(candidateUrl, post.mediaTitle || undefined)
      : null;
    if (parsed?.kind === 'image') {
      imageUrl = parsed.url;
    } else if (parsed?.thumbnailUrl) {
      imageUrl = parsed.thumbnailUrl;
    }
  }

  const rawText =
    post.caption.trim() ||
    sanitizeMediaTitle(post.mediaTitle) ||
    post.linkUrl?.trim() ||
    'Shared a post';

  const caption =
    rawText.length > 280
      ? `${rawText.slice(0, 277).trimEnd()}...`
      : rawText;

  return { imageUrl, caption };
}

export interface TextToken {
  type: 'text' | 'hashtag' | 'mention' | 'url';
  value: string;
  raw: string;
}

export const POPULAR_HASHTAGS: string[] = [
  'architecture',
  'photography',
  'design',
  'travel',
  'journal',
  'studio',
  'minimalism',
  'typography',
  'analog',
  'copenhagen',
  'kyoto',
  'zurich',
];

export function normalizeHashtag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 40);
}

export function mergeSavedHashtags(
  existing: string[],
  incoming: string[]
): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const raw of [...incoming, ...existing]) {
    const clean = normalizeHashtag(raw);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      result.push(clean);
    }
  }
  return result;
}

export function extractHashtags(text: string): string[] {
  if (!text) return [];
  const regex = /(?:^|\s)#([a-zA-Z0-9_]+)/g;
  const matches: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    const tag = normalizeHashtag(m[1]);
    if (tag && !matches.includes(tag)) {
      matches.push(tag);
    }
  }
  return matches;
}

export function extractMentions(text: string): string[] {
  if (!text) return [];
  const regex = /(?:^|\s)@([a-zA-Z0-9_.]{2,32})/g;
  const matches: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    const handle = m[1].toLowerCase().replace(/\.+$/, '');
    if (handle.length >= 2 && !matches.includes(handle)) {
      matches.push(handle);
    }
  }
  return matches;
}

function splitUrlAndTrailingPunctuation(rawUrl: string): {
  url: string;
  trailing: string;
} {
  let url = rawUrl;
  let trailing = '';
  while (url.length > 0) {
    const last = url[url.length - 1];
    if (/[.,!?;:\]"'>]/.test(last)) {
      trailing = last + trailing;
      url = url.slice(0, -1);
    } else if (last === ')') {
      const opens = (url.match(/\(/g) || []).length;
      const closes = (url.match(/\)/g) || []).length;
      if (closes > opens) {
        trailing = last + trailing;
        url = url.slice(0, -1);
      } else {
        break;
      }
    } else {
      break;
    }
  }
  return { url, trailing };
}

export function parseTextWithTagsAndMentions(text: string): TextToken[] {
  if (!text) return [];
  const tokens: TextToken[] = [];
  const tokenRegex =
    /(https?:\/\/[^\s<>"']+)|(^|\s)(#[a-zA-Z0-9_]+|@[a-zA-Z0-9_.]{2,32})/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match[1]) {
      const rawUrlMatch = match[1];
      const urlStart = match.index;
      if (urlStart > lastIndex) {
        tokens.push({
          type: 'text',
          value: text.slice(lastIndex, urlStart),
          raw: text.slice(lastIndex, urlStart),
        });
      }
      const { url, trailing } = splitUrlAndTrailingPunctuation(rawUrlMatch);
      if (url) {
        tokens.push({
          type: 'url',
          value: url,
          raw: url,
        });
      }
      if (trailing) {
        tokens.push({
          type: 'text',
          value: trailing,
          raw: trailing,
        });
      }
      lastIndex = urlStart + rawUrlMatch.length;
      continue;
    }

    const leadingSpace = match[2];
    const tagOrMention = match[3];
    const matchStart = match.index;
    const tagStart = matchStart + leadingSpace.length;

    if (tagStart > lastIndex) {
      tokens.push({
        type: 'text',
        value: text.slice(lastIndex, tagStart),
        raw: text.slice(lastIndex, tagStart),
      });
    }

    if (tagOrMention.startsWith('#')) {
      const tagValue = tagOrMention.slice(1);
      tokens.push({
        type: 'hashtag',
        value: tagValue.toLowerCase(),
        raw: tagOrMention,
      });
    } else {
      let handleValue = tagOrMention.slice(1);
      let trailingPunct = '';
      if (handleValue.endsWith('.')) {
        handleValue = handleValue.slice(0, -1);
        trailingPunct = '.';
      }
      tokens.push({
        type: 'mention',
        value: handleValue.toLowerCase(),
        raw: `@${handleValue}`,
      });
      if (trailingPunct) {
        tokens.push({
          type: 'text',
          value: trailingPunct,
          raw: trailingPunct,
        });
      }
    }

    lastIndex = tagStart + tagOrMention.length;
  }

  if (lastIndex < text.length) {
    tokens.push({
      type: 'text',
      value: text.slice(lastIndex),
      raw: text.slice(lastIndex),
    });
  }

  return tokens;
}

export function getMentionQueryAtCursor(
  text: string,
  cursorPosition: number
): { query: string; startIndex: number } | null {
  if (cursorPosition <= 0) return null;
  const left = text.slice(0, cursorPosition);
  const match = left.match(/(?:^|\s)@([a-zA-Z0-9_.]*)$/);
  if (!match) return null;
  const query = match[1].toLowerCase();
  const atPos = left.lastIndexOf('@');
  return { query, startIndex: atPos };
}

export function getHashtagQueryAtCursor(
  text: string,
  cursorPosition: number
): { query: string; startIndex: number } | null {
  if (cursorPosition <= 0) return null;
  const left = text.slice(0, cursorPosition);
  const match = left.match(/(?:^|\s)#([a-zA-Z0-9_]*)$/);
  if (!match) return null;
  const query = match[1].toLowerCase();
  const hashPos = left.lastIndexOf('#');
  return { query, startIndex: hashPos };
}

export function filterCreatorsForMention(
  query: string,
  creators: UserProfile[]
): UserProfile[] {
  const clean = query.trim().toLowerCase();
  return creators
    .filter((c) => {
      if (!clean) return true;
      return (
        c.handle.toLowerCase().includes(clean) ||
        c.displayName.toLowerCase().includes(clean)
      );
    })
    .slice(0, 5);
}

export function filterHashtags(
  query: string,
  availableTags: string[] = POPULAR_HASHTAGS
): string[] {
  const clean = normalizeHashtag(query);
  const combined = mergeSavedHashtags(POPULAR_HASHTAGS, availableTags);
  return combined
    .filter((tag) => (!clean ? true : tag.includes(clean)))
    .slice(0, 8);
}

export function formatSharedPostMessage(post: Post): string {
  const cleanCaption = post.caption.trim();
  const titleHint = sanitizeMediaTitle(post.mediaTitle);
  const summary = cleanCaption
    ? cleanCaption.length > 180
      ? `${cleanCaption.slice(0, 177).trimEnd()}...`
      : cleanCaption
    : titleHint || post.linkUrl?.trim() || `${post.category} post`;
  return `Shared post from ${post.authorName} (@${post.authorHandle}): "${summary}"`;
}

export function buildPostSharePayload(post: Post, originUrl: string = ''): {
  title: string;
  text: string;
  url: string;
} {
  const cleanCaption = post.caption.trim();
  const text = cleanCaption
    ? `${post.authorName} (@${post.authorHandle}): "${cleanCaption.slice(0, 200)}"`
    : `${post.authorName} (@${post.authorHandle}) shared a ${post.category.toLowerCase()} post on Looma.`;
  const base = originUrl ? originUrl.replace(/\/+$/, '') : '';
  const url = base ? `${base}/feed?post=${encodeURIComponent(post.id)}` : `/feed?post=${encodeURIComponent(post.id)}`;
  return {
    title: `${post.authorName} on Looma`,
    text,
    url,
  };
}

export const MAX_GROUP_MEMBERS = 10;

export function validateGroupChatInput(
  title: string,
  participantIds: string[],
  creatorUid: string
): { valid: boolean; error?: string; memberIds?: string[]; title?: string } {
  const cleanTitle = title.trim();
  if (cleanTitle.length < 1 || cleanTitle.length > 80) {
    return {
      valid: false,
      error: 'Group name must be between 1 and 80 characters.',
    };
  }
  const uniqueMembers = Array.from(
    new Set([creatorUid, ...participantIds].filter(Boolean))
  );
  if (uniqueMembers.length < 2) {
    return {
      valid: false,
      error: 'Select at least 1 other participant to create a group chat.',
    };
  }
  if (uniqueMembers.length > MAX_GROUP_MEMBERS) {
    return {
      valid: false,
      error: `Group chats support up to ${MAX_GROUP_MEMBERS} participants.`,
    };
  }
  return { valid: true, memberIds: uniqueMembers, title: cleanTitle };
}

export function createGroupThreadRecord(params: {
  id: string;
  title: string;
  creator: UserProfile;
  participants: UserProfile[];
  nowMs?: number;
}): ChatThread {
  const now = params.nowMs ?? Date.now();
  const cleanTitle = params.title.trim().slice(0, 80);
  const memberIds = Array.from(
    new Set([params.creator.uid, ...params.participants.map((p) => p.uid)])
  ).slice(0, MAX_GROUP_MEMBERS);
  const leadPartner = params.participants[0] || params.creator;

  return {
    id: params.id,
    title: cleanTitle,
    isGroup: true,
    memberIds,
    adminIds: [params.creator.uid],
    partnerAvatar: leadPartner.avatarUrl,
    partnerHandle: `${memberIds.length} members`,
    lastMessageText: `${params.creator.displayName} created "${cleanTitle}"`,
    lastMessageSenderId: params.creator.uid,
    createdAtMs: now,
    updatedAtMs: now,
  };
}

export function isGroupAdmin(thread: ChatThread, uid: string): boolean {
  if (!thread.isGroup) return false;
  if (Array.isArray(thread.adminIds) && thread.adminIds.length > 0) {
    return thread.adminIds.includes(uid);
  }
  return thread.memberIds.includes(uid);
}

export function addGroupParticipantsState(
  thread: ChatThread,
  usersToAdd: UserProfile[],
  actorName: string,
  nowMs: number = Date.now()
): { thread: ChatThread; addedUsers: UserProfile[]; error?: string } {
  if (!thread.isGroup) {
    return {
      thread,
      addedUsers: [],
      error: 'Participants can only be added to group chats.',
    };
  }
  const existingSet = new Set(thread.memberIds);
  const newUsers = usersToAdd.filter((u) => u.uid && !existingSet.has(u.uid));
  if (newUsers.length === 0) {
    return { thread, addedUsers: [] };
  }
  const availableSlots = Math.max(0, MAX_GROUP_MEMBERS - thread.memberIds.length);
  if (availableSlots === 0) {
    return {
      thread,
      addedUsers: [],
      error: `Group limit reached (${MAX_GROUP_MEMBERS} participants max).`,
    };
  }
  const accepted = newUsers.slice(0, availableSlots);
  const nextMemberIds = [...thread.memberIds, ...accepted.map((u) => u.uid)];
  const namesSummary =
    accepted.length === 1
      ? accepted[0].displayName
      : `${accepted[0].displayName} +${accepted.length - 1}`;

  return {
    addedUsers: accepted,
    thread: {
      ...thread,
      memberIds: nextMemberIds,
      partnerHandle: `${nextMemberIds.length} members`,
      lastMessageText: `${actorName} added ${namesSummary}`,
      updatedAtMs: nowMs,
    },
  };
}

export function removeGroupParticipantState(
  thread: ChatThread,
  targetUid: string,
  targetName: string,
  actorUid: string,
  nowMs: number = Date.now()
): { thread: ChatThread; removedSelf: boolean; error?: string } {
  if (!thread.isGroup) {
    return {
      thread,
      removedSelf: false,
      error: 'Participants can only be removed from group chats.',
    };
  }
  if (!thread.memberIds.includes(targetUid)) {
    return {
      thread,
      removedSelf: false,
      error: 'Participant is not in this group.',
    };
  }
  const removedSelf = targetUid === actorUid;
  if (!removedSelf && !isGroupAdmin(thread, actorUid)) {
    return {
      thread,
      removedSelf: false,
      error: 'Only group admins can remove other participants.',
    };
  }
  if (thread.memberIds.length <= 1) {
    return {
      thread,
      removedSelf: false,
      error: 'Cannot remove the last remaining member.',
    };
  }
  const nextMemberIds = thread.memberIds.filter((id) => id !== targetUid);
  let nextAdminIds = thread.adminIds
    ? thread.adminIds.filter((id) => id !== targetUid && nextMemberIds.includes(id))
    : undefined;
  if (nextAdminIds && nextAdminIds.length === 0 && nextMemberIds.length > 0) {
    nextAdminIds = [nextMemberIds[0]];
  }

  return {
    removedSelf,
    thread: {
      ...thread,
      memberIds: nextMemberIds,
      ...(nextAdminIds ? { adminIds: nextAdminIds } : {}),
      partnerHandle: `${nextMemberIds.length} members`,
      lastMessageText: removedSelf
        ? `${targetName} left the group`
        : `${targetName} was removed from the group`,
      updatedAtMs: nowMs,
    },
  };
}

export function promoteGroupAdminState(
  thread: ChatThread,
  targetUid: string,
  targetName: string,
  actorUid: string,
  nowMs: number = Date.now()
): { thread: ChatThread; error?: string } {
  if (!thread.isGroup) {
    return { thread, error: 'Admins only apply to group chats.' };
  }
  if (!isGroupAdmin(thread, actorUid)) {
    return { thread, error: 'Only an existing group admin can promote members.' };
  }
  if (!thread.memberIds.includes(targetUid)) {
    return { thread, error: 'User must be a group member first.' };
  }
  const currentAdmins =
    thread.adminIds && thread.adminIds.length > 0 ? thread.adminIds : [actorUid];
  if (currentAdmins.includes(targetUid)) {
    return { thread };
  }
  const nextAdminIds = [...currentAdmins, targetUid].slice(0, MAX_GROUP_MEMBERS);
  return {
    thread: {
      ...thread,
      adminIds: nextAdminIds,
      lastMessageText: `${targetName} is now a group admin`,
      updatedAtMs: nowMs,
    },
  };
}

export function formatChatPushPayload(
  thread: Pick<ChatThread, 'title' | 'isGroup'>,
  senderName: string,
  text: string
): { title: string; body: string } {
  const cleanSnippet = formatLastMessageSnippet(text);
  if (thread.isGroup) {
    return {
      title: thread.title,
      body: `${senderName}: ${cleanSnippet}`.slice(0, 240),
    };
  }
  return {
    title: `Message from ${senderName}`,
    body: cleanSnippet.slice(0, 240),
  };
}

export function shouldDispatchChatPushNotification(params: {
  senderId: string;
  currentUid: string;
  chatId: string;
  mutedChatIds: string[];
  notifyMessages: boolean;
}): boolean {
  if (!params.senderId || params.senderId === params.currentUid) {
    return false;
  }
  if (!params.notifyMessages) {
    return false;
  }
  if (params.mutedChatIds.includes(params.chatId)) {
    return false;
  }
  return true;
}

export interface PostMediaDescriptor {
  postId: string;
  kind: 'image' | 'video' | 'youtube' | 'vimeo' | 'audio';
  url: string;
  embedUrl?: string;
  thumbnailUrl?: string;
  title: string;
  subtitle: string;
  hostname: string;
}

export function resolvePostMediaDescriptor(
  post: Post
): PostMediaDescriptor | null {
  const captionUrl = extractFirstUrl(post.caption || '');
  const titleHint = sanitizeMediaTitle(post.mediaTitle) || undefined;

  if (post.videoUrl) {
    const parsed = parseRichUrl(normalizeAssetUrl(post.videoUrl), titleHint);
    if (
      parsed &&
      (parsed.kind === 'video' ||
        parsed.kind === 'youtube' ||
        parsed.kind === 'vimeo')
    ) {
      const isInternal =
        post.videoUrl.startsWith('/api/storage/') ||
        isInternalStorageHost(parsed.hostname);
      return {
        postId: post.id,
        kind: parsed.kind,
        url: parsed.url,
        embedUrl: parsed.embedUrl,
        thumbnailUrl: parsed.thumbnailUrl,
        title: titleHint || parsed.displayTitle || `${post.authorName}'s video`,
        subtitle: isInternal ? '' : parsed.subtitle,
        hostname: isInternal ? 'media' : parsed.hostname,
      };
    }
  }

  if (post.audioUrl) {
    const parsed = parseRichUrl(normalizeAssetUrl(post.audioUrl), titleHint);
    if (parsed && parsed.kind === 'audio') {
      const isInternal =
        post.audioUrl.startsWith('/api/storage/') ||
        isInternalStorageHost(parsed.hostname);
      return {
        postId: post.id,
        kind: 'audio',
        url: parsed.url,
        title:
          titleHint ||
          (parsed.displayTitle && parsed.displayTitle !== 'Audio Track'
            ? parsed.displayTitle
            : `${post.authorName}'s audio`),
        subtitle: isInternal ? '' : parsed.subtitle,
        hostname: isInternal ? 'audio' : parsed.hostname,
      };
    }
  }

  if (post.imageUrl && post.imageUrl.trim()) {
    const cleanImageUrl = normalizeAssetUrl(post.imageUrl.trim());
    const parsedImg = parseRichUrl(cleanImageUrl, titleHint);
    const isInternal =
      cleanImageUrl.startsWith('/api/storage/') ||
      isInternalStorageHost(parsedImg?.hostname);
    return {
      postId: post.id,
      kind: 'image',
      url: cleanImageUrl,
      title:
        titleHint ||
        (parsedImg?.displayTitle && parsedImg.displayTitle !== 'Image Link'
          ? parsedImg.displayTitle
          : `${post.authorName}'s photo`),
      subtitle: isInternal ? '' : (parsedImg?.subtitle || ''),
      hostname: isInternal ? 'media' : (parsedImg?.hostname || 'media'),
    };
  }

  const linkCandidate = post.linkUrl || captionUrl || '';
  if (linkCandidate) {
    const parsed = parseRichUrl(linkCandidate, titleHint);
    if (
      parsed &&
      (parsed.kind === 'youtube' ||
        parsed.kind === 'vimeo' ||
        parsed.kind === 'video' ||
        parsed.kind === 'audio')
    ) {
      const isInternal = isInternalStorageHost(parsed.hostname);
      return {
        postId: post.id,
        kind: parsed.kind,
        url: parsed.url,
        embedUrl: parsed.embedUrl,
        thumbnailUrl: parsed.thumbnailUrl,
        title:
          titleHint ||
          (parsed.displayTitle &&
          parsed.displayTitle !== 'Video Clip' &&
          parsed.displayTitle !== 'Audio Track'
            ? parsed.displayTitle
            : `${post.authorName}'s ${parsed.kind}`),
        subtitle: isInternal ? '' : parsed.subtitle,
        hostname: isInternal ? 'media' : parsed.hostname,
      };
    }
    if (parsed && parsed.kind === 'image') {
      const isInternal = isInternalStorageHost(parsed.hostname);
      return {
        postId: post.id,
        kind: 'image',
        url: parsed.url,
        title:
          titleHint ||
          (parsed.displayTitle && parsed.displayTitle !== 'Image Link'
            ? parsed.displayTitle
            : `${post.authorName}'s photo`),
        subtitle: isInternal ? '' : parsed.subtitle,
        hostname: isInternal ? 'media' : parsed.hostname,
      };
    }
  }

  return null;
}

export function filterMediaPosts(
  posts: Post[]
): Array<{ post: Post; media: PostMediaDescriptor }> {
  const results: Array<{ post: Post; media: PostMediaDescriptor }> = [];
  for (const post of posts) {
    const media = resolvePostMediaDescriptor(post);
    if (media) {
      results.push({ post, media });
    }
  }
  return results;
}

export const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;

export function cyclePlaybackSpeed(current: number): number {
  const idx = PLAYBACK_SPEEDS.indexOf(current as (typeof PLAYBACK_SPEEDS)[number]);
  if (idx === -1) return 1.25;
  return PLAYBACK_SPEEDS[(idx + 1) % PLAYBACK_SPEEDS.length];
}

export const IMAGE_ZOOM_LEVELS = [1, 1.5, 2.25] as const;

export function cycleZoomLevel(current: number): number {
  const idx = IMAGE_ZOOM_LEVELS.indexOf(current as (typeof IMAGE_ZOOM_LEVELS)[number]);
  if (idx === -1) return 1;
  return IMAGE_ZOOM_LEVELS[(idx + 1) % IMAGE_ZOOM_LEVELS.length];
}

export function stepMediaIndex(
  currentIndex: number,
  delta: -1 | 1,
  total: number
): number {
  if (total <= 0) return 0;
  const clamped = Math.max(0, Math.min(total - 1, currentIndex));
  return Math.max(0, Math.min(total - 1, clamped + delta));
}

export function deriveMediaDownloadName(
  media: Pick<PostMediaDescriptor, 'title' | 'kind' | 'url'>,
  postId: string
): string {
  const fallbackExt =
    media.kind === 'video'
      ? 'mp4'
      : media.kind === 'audio'
        ? 'mp3'
        : 'jpg';
  try {
    const pathname = media.url.startsWith('/')
      ? media.url
      : new URL(media.url).pathname;
    const lastSeg = pathname.split('/').filter(Boolean).pop() || '';
    if (/\.[a-z0-9]{2,5}$/i.test(lastSeg)) {
      return lastSeg.replace(/[^a-zA-Z0-9._-]/g, '_');
    }
  } catch {
    // ignore URL parse error
  }
  const safeBase =
    media.title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || `looma-${postId}`;
  return `${safeBase}.${fallbackExt}`;
}

export interface VoiceNotePayload {
  url: string;
  durationSec: number;
}

export function formatVoiceNote(url: string, durationSec: number = 0): string {
  return `[voice:${url.trim()}:${Math.max(0, Math.round(durationSec))}]`;
}

export function parseVoiceNote(text: string): VoiceNotePayload | null {
  if (!text) return null;
  const trimmed = text.trim();
  if (!trimmed.startsWith('[voice:') || !trimmed.endsWith(']')) return null;
  const inner = trimmed.slice(7, -1).trim();
  if (!inner) return null;
  
  const lastColonIdx = inner.lastIndexOf(':');
  if (lastColonIdx !== -1) {
    const potentialDuration = inner.slice(lastColonIdx + 1);
    if (/^\d+$/.test(potentialDuration)) {
      const url = inner.slice(0, lastColonIdx).trim();
      if (url) {
        return {
          url,
          durationSec: parseInt(potentialDuration, 10),
        };
      }
    }
  }

  return {
    url: inner,
    durationSec: 0,
  };
}

export function normalizeGifUrl(url: string): string {
  if (!url) return '';
  let clean = url.trim();
  // Strip wrapping quotes, brackets or angle brackets
  clean = clean.replace(/^[<"'\[]+|[>"'\]]+$/g, '');

  // Match media.giphy.com or i.giphy.com
  const mediaMatch = clean.match(
    /^https?:\/\/(?:media\d*|i)\.giphy\.com\/media\/([a-zA-Z0-9_-]+)(?:\/.*)?$/i
  );
  if (mediaMatch) {
    const id = mediaMatch[1];
    if (!/\.(?:gif|webp|mp4|png)(?:\?.*)?$/i.test(clean)) {
      return `https://media.giphy.com/media/${id}/giphy.gif`;
    }
  }

  // Match standard giphy.com/gifs/<slug-id> or giphy.com/gifs/<id>
  const pageMatch = clean.match(
    /^https?:\/\/giphy\.com\/gifs\/(?:.*-)?([a-zA-Z0-9]+)(?:\/.*)?$/i
  );
  if (pageMatch) {
    const id = pageMatch[1];
    return `https://media.giphy.com/media/${id}/giphy.gif`;
  }

  return clean;
}

export interface GifMessagePayload {
  url: string;
  caption: string;
}

export function formatGifMessage(url: string, caption: string = ''): string {
  const cleanUrl = normalizeGifUrl(url);
  const cleanCap = caption.trim();
  return cleanCap ? `[gif:${cleanUrl}] ${cleanCap}` : `[gif:${cleanUrl}]`;
}

export function parseGifMessage(text: string): GifMessagePayload | null {
  if (!text) return null;
  const trimmed = text.trim();

  // 1. Tagged gif syntax: [gif:<url>] <caption?> or [gif:<url> (handling unclosed bracket/truncated preview)
  if (trimmed.startsWith('[gif:')) {
    const inner = trimmed.slice(5).trim();
    const closeBracketIdx = inner.indexOf(']');

    let rawUrl = '';
    let rawCaption = '';

    if (closeBracketIdx !== -1) {
      rawUrl = inner.slice(0, closeBracketIdx).trim();
      rawCaption = inner.slice(closeBracketIdx + 1).trim();
    } else {
      // Unclosed bracket, e.g. [gif:https://media.giphy.com/media/artj92V8o75VPL7AeQ/
      const firstSpaceIdx = inner.indexOf(' ');
      if (firstSpaceIdx !== -1) {
        rawUrl = inner.slice(0, firstSpaceIdx).trim();
        rawCaption = inner.slice(firstSpaceIdx + 1).trim();
      } else {
        rawUrl = inner;
        rawCaption = '';
      }
    }

    if (rawUrl) {
      return {
        url: normalizeGifUrl(rawUrl),
        caption: rawCaption,
      };
    }
  }

  // 2. Direct standalone Giphy or .gif URL
  if (/^https?:\/\/[^\s]+(?:\.gif|\.webp|giphy\.com)[^\s]*$/i.test(trimmed)) {
    return {
      url: normalizeGifUrl(trimmed),
      caption: '',
    };
  }

  return null;
}

export interface CallMessagePayload {
  callId: string;
  isAudioOnly: boolean;
  title: string;
}

export function formatCallMessage(
  callId: string,
  isAudioOnly: boolean,
  title: string = 'Looma Call'
): string {
  return `[call:${callId.trim()}:${isAudioOnly ? 'voice' : 'video'}:${title.trim()}]`;
}

export function parseCallMessage(text: string): CallMessagePayload | null {
  if (!text) return null;
  const trimmed = text.trim();
  const clean = trimmed.replace(/^[\[]+|[\]]+$/g, '');
  if (!clean.startsWith('call:')) return null;
  const parts = clean.slice(5).split(':');
  if (parts.length < 2) return null;
  const callId = parts[0].trim();
  const mode = parts[1].trim().toLowerCase();
  const title = parts.slice(2).join(':').trim() || 'Looma Call';
  if (!callId) return null;
  return {
    callId,
    isAudioOnly: mode === 'voice' || mode === 'audio',
    title,
  };
}

export interface MissedCallMessagePayload {
  callId: string;
  isAudioOnly: boolean;
  title: string;
}

export function formatMissedCallMessage(
  callId: string,
  isAudioOnly: boolean,
  title: string = 'Looma Call'
): string {
  return `[missed-call:${callId.trim()}:${isAudioOnly ? 'voice' : 'video'}:${title.trim()}]`;
}

export function parseMissedCallMessage(text: string): MissedCallMessagePayload | null {
  if (!text) return null;
  const trimmed = text.trim();
  const clean = trimmed.replace(/^[\[]+|[\]]+$/g, '');
  if (!clean.startsWith('missed-call:')) return null;
  const parts = clean.slice(12).split(':');
  if (parts.length < 2) return null;
  const callId = parts[0].trim();
  const mode = parts[1].trim().toLowerCase();
  const title = parts.slice(2).join(':').trim() || 'Looma Call';
  if (!callId) return null;
  return {
    callId,
    isAudioOnly: mode === 'voice' || mode === 'audio',
    title,
  };
}

export interface CuratedGif {
  id: string;
  title: string;
  category: 'Trending' | 'Reactions' | 'Cheers' | 'Love' | 'Laugh' | 'Studio' | 'Travel';
  url: string;
  previewUrl: string;
  keywords: string[];
}

export const CURATED_GIF_CATEGORIES = [
  'All',
  'Trending',
  'Reactions',
  'Cheers',
  'Love',
  'Laugh',
  'Studio',
  'Travel',
] as const;

export const CURATED_GIFS: CuratedGif[] = [
  {
    id: 'gif-applause',
    title: 'Round of Applause',
    category: 'Reactions',
    url: 'https://media.giphy.com/media/artj92V8o75VPL7AeQ/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/artj92V8o75VPL7AeQ/200w.gif',
    keywords: ['clap', 'applause', 'bravo', 'congrats', 'cheers'],
  },
  {
    id: 'gif-thumbs-up',
    title: 'Thumbs Up Approval',
    category: 'Trending',
    url: 'https://media.giphy.com/media/26u4cqiYI30juCOGY/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/26u4cqiYI30juCOGY/200w.gif',
    keywords: ['thumbs', 'up', 'ok', 'yes', 'agree', 'cool'],
  },
  {
    id: 'gif-celebrate',
    title: 'Confetti Celebration',
    category: 'Cheers',
    url: 'https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/200w.gif',
    keywords: ['party', 'celebrate', 'confetti', 'woo', 'win', 'hooray'],
  },
  {
    id: 'gif-laughing',
    title: 'Laughing Out Loud',
    category: 'Laugh',
    url: 'https://media.giphy.com/media/3o7TKMt1VVNkHV2PaE/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/3o7TKMt1VVNkHV2PaE/200w.gif',
    keywords: ['laugh', 'lol', 'funny', 'haha', 'rofl'],
  },
  {
    id: 'gif-mindblown',
    title: 'Mind Blown',
    category: 'Reactions',
    url: 'https://media.giphy.com/media/M90mJvfWfd5mbUuULX/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/M90mJvfWfd5mbUuULX/200w.gif',
    keywords: ['mindblown', 'wow', 'insane', 'shocked', 'explosion'],
  },
  {
    id: 'gif-cheers',
    title: 'Cheers Toast',
    category: 'Cheers',
    url: 'https://media.giphy.com/media/xT0xezQGU5xCDJuCPe/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/xT0xezQGU5xCDJuCPe/200w.gif',
    keywords: ['toast', 'drinks', 'celebration', 'cheers'],
  },
  {
    id: 'gif-excited',
    title: 'So Excited',
    category: 'Trending',
    url: 'https://media.giphy.com/media/5GoVLqeAOo6PK/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/5GoVLqeAOo6PK/200w.gif',
    keywords: ['happy', 'excited', 'yes', 'hype', 'joy'],
  },
  {
    id: 'gif-dance',
    title: 'Victory Dance',
    category: 'Trending',
    url: 'https://media.giphy.com/media/d2Z4NRCUxsxZBvag/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/d2Z4NRCUxsxZBvag/200w.gif',
    keywords: ['dance', 'groove', 'vibe', 'happy'],
  },
  {
    id: 'gif-love-heart',
    title: 'Sending Love',
    category: 'Love',
    url: 'https://media.giphy.com/media/l41lI4bYmcsPJX9Go/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/l41lI4bYmcsPJX9Go/200w.gif',
    keywords: ['love', 'heart', 'hug', 'sweet', 'care'],
  },
  {
    id: 'gif-studio-design',
    title: 'Studio Craft Focus',
    category: 'Studio',
    url: 'https://media.giphy.com/media/26BRv0ThflsHCqDrG/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/26BRv0ThflsHCqDrG/200w.gif',
    keywords: ['craft', 'design', 'work', 'studio', 'architecture'],
  },
  {
    id: 'gif-travel-adventure',
    title: 'Alpine Journey',
    category: 'Travel',
    url: 'https://media.giphy.com/media/3o7abKhOpu0NwenH3O/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/3o7abKhOpu0NwenH3O/200w.gif',
    keywords: ['travel', 'mountains', 'nature', 'roadtrip', 'adventure'],
  },
  {
    id: 'gif-high-five',
    title: 'Epic High Five',
    category: 'Reactions',
    url: 'https://media.giphy.com/media/111ebonMs90YLu/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/111ebonMs90YLu/200w.gif',
    keywords: ['highfive', 'team', 'goodjob', 'buddy', 'support'],
  },
];

export function filterGifs(
  query: string,
  category: string = 'All'
): CuratedGif[] {
  const cleanQ = query.trim().toLowerCase();
  const cleanCat = category.trim();

  return CURATED_GIFS.filter((gif) => {
    if (cleanCat !== 'All' && gif.category !== cleanCat) {
      return false;
    }
    if (!cleanQ) return true;
    return (
      gif.title.toLowerCase().includes(cleanQ) ||
      gif.category.toLowerCase().includes(cleanQ) ||
      gif.keywords.some((kw) => kw.toLowerCase().includes(cleanQ))
    );
  });
}

export const TYPING_STALE_MS = 6500;

export function filterActiveTypingUids(
  typingRecords: ChatTypingStatus[],
  currentUid: string,
  nowMs: number = Date.now(),
  ttlMs: number = TYPING_STALE_MS
): string[] {
  return typingRecords
    .filter(
      (rec) =>
        rec.uid &&
        rec.uid !== currentUid &&
        rec.isTyping &&
        nowMs - rec.updatedAtMs <= ttlMs &&
        nowMs - rec.updatedAtMs >= -30_000
    )
    .map((rec) => rec.uid);
}

export function resolveThreadReadStatus(
  lastOutgoingMessage: Pick<ChatMessage, 'id' | 'senderId' | 'createdAtMs'> | null | undefined,
  currentUid: string,
  readReceipts: ChatReadReceipt[]
): { seen: boolean; seenByUids: string[]; label: 'Seen' | 'Delivered' } {
  if (!lastOutgoingMessage || lastOutgoingMessage.senderId !== currentUid) {
    return { seen: false, seenByUids: [], label: 'Delivered' };
  }
  const seenByUids = readReceipts
    .filter((receipt) => {
      if (!receipt.uid || receipt.uid === currentUid) return false;
      if (
        receipt.lastReadMessageId &&
        receipt.lastReadMessageId === lastOutgoingMessage.id
      ) {
        return true;
      }
      return (
        receipt.lastReadAtMs > 0 &&
        lastOutgoingMessage.createdAtMs > 0 &&
        receipt.lastReadAtMs >= lastOutgoingMessage.createdAtMs
      );
    })
    .map((receipt) => receipt.uid);

  return {
    seen: seenByUids.length > 0,
    seenByUids,
    label: seenByUids.length > 0 ? 'Seen' : 'Delivered',
  };
}

export function validatePasswordResetEmail(rawEmail: string): {
  valid: boolean;
  email?: string;
  error?: string;
} {
  const clean = rawEmail.trim();
  if (!clean) {
    return { valid: false, error: 'Enter your account email address.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) || clean.length > 200) {
    return { valid: false, error: 'Enter a valid email address.' };
  }
  return { valid: true, email: clean };
}

export interface GovernanceAnnouncementItem {
  id: string;
  title: string;
  body: string;
  severity: 'info' | 'warning' | 'maintenance';
  audience: 'all' | 'verified' | 'admins';
  active: boolean;
  authorUid?: string;
  authorName?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export const ANNOUNCEMENT_NOTIFICATION_PREFIX = 'ann_';

export function getAnnouncementNotificationId(announcementId: string): string {
  return `${ANNOUNCEMENT_NOTIFICATION_PREFIX}${announcementId}`;
}

export function extractAnnouncementIdFromNotificationId(
  notificationId: string
): string | null {
  if (!notificationId.startsWith(ANNOUNCEMENT_NOTIFICATION_PREFIX)) {
    return null;
  }
  const rest = notificationId.slice(ANNOUNCEMENT_NOTIFICATION_PREFIX.length);
  return rest || null;
}

export interface ActivityNotificationItem extends AppNotification {
  isAnnouncement?: boolean;
  announcementId?: string;
  announcementSeverity?: GovernanceAnnouncementItem['severity'];
}

export function filterActiveAnnouncementsForMember<
  T extends GovernanceAnnouncementItem
>(
  announcements: T[],
  options: {
    isVerified?: boolean;
    isAdmin?: boolean;
    dismissedIds?: string[];
    readIds?: string[];
    deletedIds?: string[];
  }
): T[] {
  const suppressed = new Set([
    ...(options.dismissedIds || []),
    ...(options.readIds || []),
    ...(options.deletedIds || []),
  ]);
  return announcements
    .filter((item) => {
      if (!item.active || suppressed.has(item.id)) return false;
      if (item.audience === 'admins') return Boolean(options.isAdmin);
      if (item.audience === 'verified') {
        return Boolean(options.isVerified || options.isAdmin);
      }
      return true;
    })
    .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
}

export function mergeAnnouncementsIntoNotifications(
  notifications: AppNotification[],
  announcements: GovernanceAnnouncementItem[],
  options: {
    recipientId: string;
    isVerified?: boolean;
    isAdmin?: boolean;
    readAnnouncementIds?: string[];
    deletedAnnouncementIds?: string[];
  }
): ActivityNotificationItem[] {
  const readSet = new Set(options.readAnnouncementIds || []);
  const deletedSet = new Set(options.deletedAnnouncementIds || []);

  const announcementItems: ActivityNotificationItem[] = announcements
    .filter((item) => {
      if (!item.active || deletedSet.has(item.id)) return false;
      if (item.audience === 'admins') return Boolean(options.isAdmin);
      if (item.audience === 'verified') {
        return Boolean(options.isVerified || options.isAdmin);
      }
      return true;
    })
    .map((ann) => ({
      id: getAnnouncementNotificationId(ann.id),
      recipientId: options.recipientId,
      actorId: ann.authorUid || 'looma_staff',
      actorName: ann.authorName || 'Looma Staff',
      actorAvatar: '',
      type: 'system',
      title: ann.title,
      body: ann.body,
      targetPostId: '',
      read: readSet.has(ann.id),
      createdAtMs: ann.createdAtMs || ann.updatedAtMs || 0,
      isAnnouncement: true,
      announcementId: ann.id,
      announcementSeverity: ann.severity,
    }));

  const regularItems: ActivityNotificationItem[] = notifications.map((item) => ({
    ...item,
  }));

  return [...announcementItems, ...regularItems].sort(
    (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
  );
}

export type ModerationActionKind =
  | 'post'
  | 'comment'
  | 'story'
  | 'message'
  | 'call'
  | 'like'
  | 'follow';

export function shouldBlockActionByModeration(
  moderationStatus: 'active' | 'restricted' | 'suspended' | null | undefined,
  action: ModerationActionKind
): { blocked: boolean; reason?: string } {
  if (!moderationStatus || moderationStatus === 'active') {
    return { blocked: false };
  }
  if (moderationStatus === 'suspended') {
    return {
      blocked: true,
      reason:
        'Your account is currently suspended. Submit an appeal or sign out.',
    };
  }
  if (
    moderationStatus === 'restricted' &&
    (action === 'post' ||
      action === 'comment' ||
      action === 'story' ||
      action === 'message' ||
      action === 'call')
  ) {
    return {
      blocked: true,
      reason:
        'Your account is in restricted read-only mode. Submit an appeal from the restriction banner to restore publishing and messaging.',
    };
  }
  return { blocked: false };
}

export type AuthorProfileSnapshot = Pick<UserProfile, 'uid' | 'isVerified'> &
  Partial<Pick<UserProfile, 'displayName' | 'handle' | 'avatarUrl'>>;

export function normalizeProfileUpdateFields(
  current: UserProfile,
  updates: Partial<UserProfile>,
  nowMs: number = Date.now()
): UserProfile {
  const rawDisplayName =
    typeof updates.displayName === 'string'
      ? updates.displayName.trim().slice(0, 60)
      : current.displayName.trim().slice(0, 60);
  const displayName = rawDisplayName || current.displayName || 'Looma Member';

  const handle =
    typeof updates.handle === 'string'
      ? sanitizeHandle(updates.handle)
      : sanitizeHandle(current.handle);

  const bio = (
    typeof updates.bio === 'string' ? updates.bio : current.bio || ''
  )
    .trim()
    .slice(0, 280);

  const location = (
    typeof updates.location === 'string'
      ? updates.location
      : current.location || ''
  )
    .trim()
    .slice(0, 80);

  const avatarUrl = normalizeAssetUrl(
    (typeof updates.avatarUrl === 'string'
      ? updates.avatarUrl
      : current.avatarUrl || ''
    ).trim()
  ).slice(0, 250000);

  const rawInterests = Array.isArray(updates.interests)
    ? updates.interests
    : current.interests || [];
  const interests = rawInterests
    .map((item) => String(item || '').trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 8);

  const accountType: AccountType =
    updates.accountType === 'business'
      ? 'business'
      : updates.accountType === 'personal'
        ? 'personal'
        : current.accountType === 'business'
          ? 'business'
          : 'personal';

  const businessCategory = (
    typeof updates.businessCategory === 'string'
      ? updates.businessCategory
      : current.businessCategory || ''
  )
    .trim()
    .slice(0, 60);

  const businessWebsiteUrl =
    typeof updates.businessWebsiteUrl === 'string'
      ? sanitizeSafeHttpUrl(updates.businessWebsiteUrl, 200)
      : sanitizeSafeHttpUrl(current.businessWebsiteUrl, 200);

  return {
    ...current,
    ...updates,
    displayName,
    handle,
    bio,
    location,
    avatarUrl,
    interests,
    accountType,
    businessCategory,
    businessWebsiteUrl,
    followersCount: Math.max(0, Math.floor(Number(updates.followersCount ?? current.followersCount ?? 0))),
    followingCount: Math.max(0, Math.floor(Number(updates.followingCount ?? current.followingCount ?? 0))),
    onboardingCompleted:
      typeof updates.onboardingCompleted === 'boolean'
        ? updates.onboardingCompleted
        : Boolean(current.onboardingCompleted),
    isVerified:
      typeof updates.isVerified === 'boolean'
        ? updates.isVerified
        : Boolean(current.isVerified),
    updatedAtMs: nowMs,
  };
}

export function resolveLiveProfile(
  target: UserProfile | null,
  currentProfile: UserProfile,
  communityUsers: UserProfile[]
): UserProfile | null {
  if (!target) return null;
  if (target.uid === currentProfile.uid) {
    return currentProfile;
  }
  const matched = communityUsers.find((u) => u.uid === target.uid);
  return matched || target;
}

function applyAuthorSnapshotToPost(
  post: Post,
  author: AuthorProfileSnapshot
): Post {
  const nextVerified = Boolean(author.isVerified);
  const nextName =
    typeof author.displayName === 'string' && author.displayName.trim()
      ? author.displayName.trim()
      : post.authorName;
  const nextHandle =
    typeof author.handle === 'string' && author.handle.trim()
      ? sanitizeHandle(author.handle)
      : post.authorHandle;
  const nextAvatar =
    typeof author.avatarUrl === 'string'
      ? normalizeAssetUrl(author.avatarUrl)
      : post.authorAvatar;

  if (
    Boolean(post.authorVerified) === nextVerified &&
    post.authorName === nextName &&
    post.authorHandle === nextHandle &&
    post.authorAvatar === nextAvatar
  ) {
    return post;
  }

  return {
    ...post,
    authorName: nextName,
    authorHandle: nextHandle,
    authorAvatar: nextAvatar,
    authorVerified: nextVerified,
  };
}

export function enrichPostWithVerifiedAuthor(
  post: Post,
  communityUsers: AuthorProfileSnapshot[],
  currentProfile?: AuthorProfileSnapshot | null
): Post {
  if (post.authorType === 'business') {
    return post;
  }
  if (currentProfile && currentProfile.uid === post.authorId) {
    return applyAuthorSnapshotToPost(post, currentProfile);
  }
  const matched = communityUsers.find((u) => u.uid === post.authorId);
  if (matched) {
    return applyAuthorSnapshotToPost(post, matched);
  }
  return post;
}

function applyAuthorSnapshotToComment(
  comment: PostComment,
  author: AuthorProfileSnapshot
): PostComment {
  const nextVerified = Boolean(author.isVerified);
  const nextName =
    typeof author.displayName === 'string' && author.displayName.trim()
      ? author.displayName.trim()
      : comment.authorName;
  const nextHandle =
    typeof author.handle === 'string' && author.handle.trim()
      ? sanitizeHandle(author.handle)
      : comment.authorHandle;
  const nextAvatar =
    typeof author.avatarUrl === 'string'
      ? normalizeAssetUrl(author.avatarUrl)
      : comment.authorAvatar;

  if (
    Boolean(comment.authorVerified) === nextVerified &&
    comment.authorName === nextName &&
    comment.authorHandle === nextHandle &&
    comment.authorAvatar === nextAvatar
  ) {
    return comment;
  }

  return {
    ...comment,
    authorName: nextName,
    authorHandle: nextHandle,
    authorAvatar: nextAvatar,
    authorVerified: nextVerified,
  };
}

export function enrichCommentWithVerifiedAuthor(
  comment: PostComment,
  communityUsers: AuthorProfileSnapshot[],
  currentProfile?: AuthorProfileSnapshot | null
): PostComment {
  if (currentProfile && currentProfile.uid === comment.authorId) {
    return applyAuthorSnapshotToComment(comment, currentProfile);
  }
  const matched = communityUsers.find((u) => u.uid === comment.authorId);
  if (matched) {
    return applyAuthorSnapshotToComment(comment, matched);
  }
  return comment;
}

export interface BusinessStorySnapshot {
  id: string;
  slug: string;
  displayName: string;
  logoUrl: string;
  verified?: boolean;
}

export function enrichStoryGroupsWithVerifiedAuthors(
  groups: StoryGroup[],
  communityUsers: AuthorProfileSnapshot[],
  currentProfile?: AuthorProfileSnapshot | null,
  businesses: BusinessStorySnapshot[] = []
): StoryGroup[] {
  const authorMap = new Map<string, AuthorProfileSnapshot>();
  for (const user of communityUsers) {
    authorMap.set(user.uid, user);
  }
  if (currentProfile?.uid) {
    authorMap.set(currentProfile.uid, currentProfile);
  }

  const businessMap = new Map<string, BusinessStorySnapshot>();
  for (const biz of businesses) {
    if (biz?.id) businessMap.set(biz.id, biz);
  }

  return groups.map((group) => {
    if (group.authorType === 'business' || group.businessProfileId) {
      const bpId = group.businessProfileId || group.authorId;
      const biz = businessMap.get(bpId);
      if (!biz) return group;

      const nextVerified = Boolean(biz.verified);
      const nextName =
        typeof biz.displayName === 'string' && biz.displayName.trim()
          ? biz.displayName.trim()
          : group.authorName;
      const nextHandle =
        typeof biz.slug === 'string' && biz.slug.trim()
          ? biz.slug.trim()
          : group.authorHandle;
      const nextAvatar =
        typeof biz.logoUrl === 'string'
          ? normalizeAssetUrl(biz.logoUrl)
          : group.authorAvatar;

      if (
        Boolean(group.authorVerified) === nextVerified &&
        group.authorName === nextName &&
        group.authorHandle === nextHandle &&
        group.authorAvatar === nextAvatar
      ) {
        return group;
      }

      return {
        ...group,
        authorName: nextName,
        authorHandle: nextHandle,
        authorAvatar: nextAvatar,
        authorVerified: nextVerified,
        items: group.items.map((item) => ({
          ...item,
          authorName: nextName,
          authorHandle: nextHandle,
          authorAvatar: nextAvatar,
          authorVerified: nextVerified,
        })),
      };
    }

    const matched = authorMap.get(group.authorId);
    if (!matched) return group;

    const nextVerified = Boolean(matched.isVerified);
    const nextName =
      typeof matched.displayName === 'string' && matched.displayName.trim()
        ? matched.displayName.trim()
        : group.authorName;
    const nextHandle =
      typeof matched.handle === 'string' && matched.handle.trim()
        ? sanitizeHandle(matched.handle)
        : group.authorHandle;
    const nextAvatar =
      typeof matched.avatarUrl === 'string'
        ? normalizeAssetUrl(matched.avatarUrl)
        : group.authorAvatar;

    if (
      Boolean(group.authorVerified) === nextVerified &&
      group.authorName === nextName &&
      group.authorHandle === nextHandle &&
      group.authorAvatar === nextAvatar
    ) {
      return group;
    }

    return {
      ...group,
      authorName: nextName,
      authorHandle: nextHandle,
      authorAvatar: nextAvatar,
      authorVerified: nextVerified,
      items: group.items.map((item) => ({
        ...item,
        authorName: nextName,
        authorHandle: nextHandle,
        authorAvatar: nextAvatar,
      })),
    };
  });
}

export function enrichNotificationWithAuthor(
  notif: AppNotification,
  communityUsers: AuthorProfileSnapshot[],
  currentProfile?: AuthorProfileSnapshot | null
): AppNotification {
  const actor =
    currentProfile && currentProfile.uid === notif.actorId
      ? currentProfile
      : communityUsers.find((u) => u.uid === notif.actorId);
  if (!actor) {
    const normalizedExisting = normalizeAssetUrl(notif.actorAvatar || '');
    return normalizedExisting === notif.actorAvatar
      ? notif
      : { ...notif, actorAvatar: normalizedExisting };
  }

  const preserveBrandActor =
    notif.type === 'system' && notif.actorName.trim().toLowerCase() === 'looma';
  const nextName =
    !preserveBrandActor &&
    typeof actor.displayName === 'string' &&
    actor.displayName.trim()
      ? actor.displayName.trim()
      : notif.actorName;
  const nextAvatar =
    typeof actor.avatarUrl === 'string'
      ? normalizeAssetUrl(actor.avatarUrl)
      : normalizeAssetUrl(notif.actorAvatar || '');

  if (notif.actorName === nextName && notif.actorAvatar === nextAvatar) {
    return notif;
  }

  return {
    ...notif,
    actorName: nextName,
    actorAvatar: nextAvatar,
  };
}

export function enrichVerificationRequestWithUser(
  req: VerificationRequest,
  communityUsers: AuthorProfileSnapshot[],
  currentProfile?: AuthorProfileSnapshot | null
): VerificationRequest {
  const matched =
    currentProfile && currentProfile.uid === req.uid
      ? currentProfile
      : communityUsers.find((u) => u.uid === req.uid);
  if (!matched) {
    const normalizedExisting = normalizeAssetUrl(req.avatarUrl || '');
    return normalizedExisting === req.avatarUrl
      ? req
      : { ...req, avatarUrl: normalizedExisting };
  }

  const nextName =
    typeof matched.displayName === 'string' && matched.displayName.trim()
      ? matched.displayName.trim()
      : req.displayName;
  const nextHandle =
    typeof matched.handle === 'string' && matched.handle.trim()
      ? sanitizeHandle(matched.handle)
      : req.handle;
  const nextAvatar =
    typeof matched.avatarUrl === 'string'
      ? normalizeAssetUrl(matched.avatarUrl)
      : normalizeAssetUrl(req.avatarUrl || '');

  if (
    req.displayName === nextName &&
    req.handle === nextHandle &&
    req.avatarUrl === nextAvatar
  ) {
    return req;
  }

  return {
    ...req,
    displayName: nextName,
    handle: nextHandle,
    avatarUrl: nextAvatar,
  };
}

export function shouldAutoQueuePostReport(
  caption: string,
  linkUrl: string | undefined,
  strictModerationQueue: boolean
): boolean {
  if (!strictModerationQueue) return false;
  if (linkUrl && linkUrl.trim().length > 0) return true;
  return Boolean(extractFirstUrl(caption));
}


