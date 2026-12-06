import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromCache,
  getDocs,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type DocumentReference,
  type DocumentSnapshot,
} from 'firebase/firestore';
import {
  auth,
  completePendingNativeMobileAuth,
  db,
  deleteCurrentAuthUser,
  handleFirestoreError,
  OperationType,
  reloadCurrentUser,
  resendVerificationEmail,
  sendPasswordReset,
  signInWithGoogle,
  signInWithApple,
  signInWithEmail,
  signUpWithEmail,
  signOutAccount,
  testFirestoreConnection,
  updateAuthUserProfile,
} from '../services/firebase';
import { deleteUploadedMedia } from '../services/storage';
import { getActiveProfileHeaderContext } from '../services/activeProfileHeaders';
import { shouldDeliverRealtimeNotificationInMode } from '../utils/profileIsolation';
import {
  emitBusinessNotification,
  subscribeAllActiveBusinessProfiles,
} from '../services/businessProfiles';
import type { BusinessProfile } from '../types/business';
import {
  buildIdentityMaps,
  resolveCommentIdentity,
  resolveNotificationIdentity,
  resolvePostIdentity,
  resolveStoryGroupsIdentity,
} from '../utils/identityResolver';
import {
  buildFallbackPrivateSettings,
  buildFallbackUserProfile,
  isTransientFirestoreError,
} from '../utils/firebaseResilience';
import {
  applyOptimisticCommentCount,
  applyOptimisticLikeCount,
} from '../utils/performanceLogic';
import {
  canDeletePersonalChatMessage,
  computePersonalThreadPreviewAfterMessageDelete,
} from '../utils/unifiedMessaging';
import {
  DEFAULT_COMMUNITY_GUIDELINES,
  DEFAULT_FEATURE_FLAGS,
  DEFAULT_PRIVACY_CONFIG,
  DEFAULT_TERMS_CONFIG,
  isAllowlistedAdminEmail,
  sortVerificationRequests,
  validateVerificationRequestInput,
  type AdminFeatureFlags,
  type CommunityGuidelinesConfig,
  type ContentReport,
  type LegalPolicyConfig,
  type MemberModerationRecord,
  type ModerationAppeal,
  type PlatformAnnouncement,
  type ReportCategory,
} from '../../admin/adminLogic';
import {
  createInitialMemberProfile,
  isDemoPostId,
  isDemoUserId,
  stripDemoComments,
  stripDemoMessages,
  stripDemoNotifications,
  stripDemoPosts,
  stripDemoStories,
  stripDemoThreads,
  stripDemoUsers,
} from '../services/seedData';
import {
  dispatchBrowserPush,
  getPushPermissionState,
  requestPushPermission,
  type PushPermissionState,
} from '../services/notifications';
import type {
  AppNotification,
  CallParticipant,
  CallSession,
  ChatMessage,
  ChatReadReceipt,
  ChatThread,
  ChatTypingStatus,
  IncomingCallInvite,
  Post,
  PostCategory,
  PostComment,
  StoryItem,
  ThemeMode,
  UserPrivateSettings,
  UserProfile,
  VerificationRequest,
} from '../types/social';
import {
  addGroupParticipantsState,
  buildStoryFromPost,
  canUseAutostart,
  computeConnections,
  computeOtherUserConnections,
  createDirectThreadMemberIds,
  createGroupThreadRecord,
  deleteNotificationItem,
  DIRECT_CHAT_SHARED_TITLE,
  enrichCommentWithVerifiedAuthor,
  enrichNotificationWithAuthor,
  enrichPostWithVerifiedAuthor,
  enrichStoryGroupsWithVerifiedAuthors,
  enrichVerificationRequestWithUser,
  extractFirstUrl,
  extractHashtags,
  extractMentions,
  formatCallMessage,
  formatChatPushPayload,
  formatMissedCallMessage,
  formatVoiceNote,
  groupStoriesByAuthor,
  isAuthorizedSession,
  matchesDirectThreadParticipants,
  mergeCategoryNames,
  mergeSavedHashtags,
  normalizeAssetUrl,
  normalizeHashtag,
  normalizeProfileUpdateFields,
  POPULAR_HASHTAGS,
  POST_CATEGORIES,
  promoteGroupAdminState,
  removeGroupParticipantState,
  resolveChatThreadForViewer,
  resolvePublicProfile,
  sanitizeHandle,
  sanitizeMediaTitle,
  sanitizeSafeHttpUrl,
  shouldAutoQueuePostReport,
  shouldBlockActionByModeration,
  shouldDispatchChatPushNotification,
  toggleFollowState,
  validateGroupChatInput,
  validatePasswordResetEmail,
  validatePostInput,
  type ModerationActionKind,
} from '../utils/socialLogic';
import {
  reconcileCallSessionWithPeers,
  reconcileCallSessionWithRemoteStatus,
  shouldPeerJoinActivateCall,
} from '../utils/callsLogic';
import { getAutostartSeedBusinesses } from '../services/localAutostartBusiness';
import { extractStorageKeyFromUrl } from '../utils/storageLogic';
import {
  createTermsConsentRecord,
  TERMS_VERSION,
  validateAccountCreationConsent,
  type AccountConsentState,
  type TermsConsentRecord,
} from '../utils/legalLogic';

const STORAGE_KEYS = {
  SESSION_ACTIVE: 'looma_session_active_v1',
  ACCOUNTS: 'looma_registered_accounts_v1',
  PROFILE: 'looma_profile_v1',
  SETTINGS: 'looma_private_settings_v1',
  POSTS: 'looma_posts_v1',
  STORIES: 'looma_stories_v1',
  VIEWED_STORIES: 'looma_viewed_stories_v1',
  COMMENTS: 'looma_comments_v1',
  LIKED_IDS: 'looma_liked_ids_v1',
  BOOKMARK_IDS: 'looma_bookmark_ids_v1',
  FOLLOWED_IDS: 'looma_followed_ids_v1',
  FOLLOWER_IDS: 'looma_follower_ids_v1',
  CHATS: 'looma_chats_v1',
  MESSAGES: 'looma_messages_v1',
  MUTED_CHATS: 'looma_muted_chats_v1',
  NOTIFICATIONS: 'looma_notifications_v1',
  HASHTAGS: 'looma_saved_hashtags_v1',
  THEME: 'looma_theme_v1',
  PUSH_ENABLED: 'looma_push_enabled_v1',
  TERMS_CONSENT: 'looma_terms_consent_v1',
  VERIFICATION_REQUESTS: 'looma_verification_requests_v1',
  SEEN_TOAST_IDS: 'looma_seen_toast_ids_v1',
};

export const ADMIN_SYNC_STORAGE_KEYS = {
  FEATURE_FLAGS: 'looma_admin_feature_flags_v1',
  HIDDEN_POSTS: 'looma_admin_hidden_posts_v1',
  GUIDELINES: 'looma_admin_guidelines_v1',
  TERMS: 'looma_admin_terms_v1',
  PRIVACY: 'looma_admin_privacy_v1',
  ANNOUNCEMENTS: 'looma_admin_announcements_v1',
  USER_MODERATION: 'looma_admin_user_moderation_v1',
  REPORTS: 'looma_admin_reports_v1',
  APPEALS: 'looma_admin_appeals_v1',
  CATEGORIES: 'looma_admin_categories_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

async function readDocResilient(
  ref: DocumentReference<DocumentData>
): Promise<DocumentSnapshot<DocumentData> | null> {
  try {
    return await getDoc(ref);
  } catch (err) {
    if (!isTransientFirestoreError(err)) {
      throw err;
    }
    try {
      return await getDocFromCache(ref);
    } catch {
      return null;
    }
  }
}

export function useSocialStore() {
  const autostart =
    typeof window !== 'undefined' &&
    canUseAutostart(window.location.search, window.location.hostname);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(() => autostart);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = readStorage<ThemeMode | null>(STORAGE_KEYS.THEME, null);
    if (saved === 'light' || saved === 'dark') return saved;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
    return 'light';
  });

  const [pushPermission, setPushPermission] = useState<PushPermissionState>(() =>
    getPushPermissionState()
  );
  const [pushEnabled, setPushEnabled] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.PUSH_ENABLED, true)
  );

  const [registeredAccounts, setRegisteredAccounts] = useState<UserProfile[]>(
    () => {
      const stored = readStorage<UserProfile[] | null>(
        STORAGE_KEYS.ACCOUNTS,
        null
      );
      if (Array.isArray(stored) && stored.length > 0) {
        return stripDemoUsers(
          stored.filter((acc) => acc.uid !== 'guest_local_user')
        );
      }
      return [];
    }
  );

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => autostart);

  const [profile, setProfile] = useState<UserProfile>(() => {
    const stored = readStorage<UserProfile | null>(STORAGE_KEYS.PROFILE, null);
    if (stored && stored.uid !== 'guest_local_user') {
      return {
        ...stored,
        ...(autostart ? { onboardingCompleted: true } : {}),
      };
    }
    const base = createInitialMemberProfile();
    return autostart ? { ...base, onboardingCompleted: true } : base;
  });

  const [privateSettings, setPrivateSettings] = useState<UserPrivateSettings>(() => {
    const stored = readStorage<UserPrivateSettings | null>(
      STORAGE_KEYS.SETTINGS,
      null
    );
    if (stored && stored.uid !== 'guest_local_user') {
      return stored;
    }
    return {
      uid: 'member_alex',
      email: '',
      pushEnabled: true,
      themePreference: 'light',
      notifyLikes: true,
      notifyComments: true,
      notifyMessages: true,
      profileVisibility: 'public',
      messagePrivacy: 'everyone',
    };
  });

  const [remotePosts, setRemotePosts] = useState<Post[]>([]);
  const [localPosts, setLocalPosts] = useState<Post[]>(() => {
    const seedPosts: Post[] = [
      {
        id: 'post_seed_1',
        authorId: 'creator_sophia',
        authorName: 'Sophia Chen',
        authorHandle: 'sophia.studio',
        authorAvatar: '/images/avatar_maya_1794518947315.jpg',
        authorVerified: true,
        caption:
          'Morning architectural walk around the pavilion #Design #Architecture. Loving the light and clean lines.',
        category: 'Architecture',
        imageUrl: '/images/post_architecture_1794518948238.jpg',
        likesCount: 24,
        commentsCount: 3,
        createdAtMs: Date.now() - 1000 * 60 * 60 * 2,
        updatedAtMs: Date.now() - 1000 * 60 * 60 * 2,
      },
      {
        id: 'post_seed_2',
        authorId: 'creator_marcus',
        authorName: 'Marcus Vance',
        authorHandle: 'marcus.vance',
        authorAvatar: '/images/avatar_kenji_1794518947553.jpg',
        caption:
          'Capturing dawn mist in the Cascade Mountains. Nature never ceases to amaze me. #Photography #Travel',
        category: 'Photography',
        imageUrl: '/images/post_alpine_trail_1794518949014.jpg',
        likesCount: 42,
        commentsCount: 7,
        createdAtMs: Date.now() - 1000 * 60 * 60 * 5,
        updatedAtMs: Date.now() - 1000 * 60 * 60 * 5,
      },
      {
        id: 'post_seed_3',
        authorId: 'creator_elena',
        authorName: 'Elena Rostova',
        authorHandle: 'elena.art',
        authorAvatar: '/images/avatar_elena_1794518948136.jpg',
        authorVerified: true,
        caption:
          'Afternoon coffee and sketchbook session at the studio cafe. Finding inspiration in minimal spaces. #Design #Art',
        category: 'Design',
        imageUrl: '/images/post_cafe_workspace_1794518949649.jpg',
        likesCount: 38,
        commentsCount: 5,
        createdAtMs: Date.now() - 1000 * 60 * 60 * 8,
        updatedAtMs: Date.now() - 1000 * 60 * 60 * 8,
      },
      {
        id: 'post_seed_4',
        authorId: 'creator_kenji',
        authorName: 'Kenji Sato',
        authorHandle: 'kenji.sound',
        authorAvatar: '/images/avatar_kenji_1794518947553.jpg',
        caption:
          'Testing the acoustic resonance in the newly refurbished pavilion hall. The reverberation profile is pristine. #Music #Acoustics',
        category: 'Music',
        imageUrl: '/images/post_architecture_1794518948238.jpg',
        likesCount: 19,
        commentsCount: 2,
        createdAtMs: Date.now() - 1000 * 60 * 60 * 12,
        updatedAtMs: Date.now() - 1000 * 60 * 60 * 12,
      },
    ];

    const stored = stripDemoPosts(readStorage<Post[]>(STORAGE_KEYS.POSTS, []));
    if (stored.length > 0) {
      const hasCustomPost = stored.some((p) => !p.id.startsWith('post_seed_'));
      if (!hasCustomPost && stored.length < seedPosts.length) {
        const storedIds = new Set(stored.map((p) => p.id));
        const missing = seedPosts.filter((p) => !storedIds.has(p.id));
        return [...stored, ...missing];
      }
      return stored;
    }
    if (autostart) {
      return seedPosts;
    }
    return [];
  });

  const [rawCommentsByPost, setCommentsByPost] = useState<
    Record<string, PostComment[]>
  >(() =>
    stripDemoComments(
      readStorage<Record<string, PostComment[]>>(STORAGE_KEYS.COMMENTS, {})
    )
  );

  const [likedPostIds, setLikedPostIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.LIKED_IDS, []).filter(
      (id) => !isDemoPostId(id)
    )
  );
  const [bookmarkedPostIds, setBookmarkedPostIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.BOOKMARK_IDS, []).filter(
      (id) => !isDemoPostId(id)
    )
  );
  const [followedUserIds, setFollowedUserIds] = useState<string[]>(() => {
    const stored = readStorage<string[]>(STORAGE_KEYS.FOLLOWED_IDS, []).filter(
      (id) => !isDemoUserId(id) && id !== profile.uid
    );
    if (stored.length > 0) return stored;
    return autostart ? ['creator_sophia'] : [];
  });
  const [followerUserIds, setFollowerUserIds] = useState<string[]>(() => {
    const stored = readStorage<string[]>(STORAGE_KEYS.FOLLOWER_IDS, []).filter(
      (id) => !isDemoUserId(id) && id !== profile.uid
    );
    if (stored.length > 0) return stored;
    return autostart ? ['creator_sophia'] : [];
  });
  const hasRemoteFollowingRef = useRef(false);
  const [communityUsers, setCommunityUsers] = useState<UserProfile[]>(() => {
    if (autostart) {
      return [
        {
          uid: 'creator_sophia',
          displayName: 'Sophia Chen',
          handle: 'sophia.studio',
          avatarUrl: '/images/avatar_maya_1794518947315.jpg',
          bio: 'Senior UX Architect & Design Lead',
          location: 'San Francisco, CA',
          interests: ['Design', 'Architecture'],
          followersCount: 1420,
          followingCount: 380,
          isVerified: true,
          onboardingCompleted: true,
          createdAtMs: Date.now() - 86400000 * 30,
          updatedAtMs: Date.now(),
        },
        {
          uid: 'creator_marcus',
          displayName: 'Marcus Vance',
          handle: 'marcus.vance',
          avatarUrl: '/images/avatar_kenji_1794518947553.jpg',
          bio: 'Landscape & Architectural Photographer',
          location: 'Seattle, WA',
          interests: ['Photography', 'Travel'],
          followersCount: 890,
          followingCount: 210,
          onboardingCompleted: true,
          createdAtMs: Date.now() - 86400000 * 15,
          updatedAtMs: Date.now(),
        },
      ];
    }
    return [];
  });

  const [remoteStories, setRemoteStories] = useState<StoryItem[]>([]);
  const [localStories, setLocalStories] = useState<StoryItem[]>(() => {
    const stored = stripDemoStories(
      readStorage<StoryItem[]>(STORAGE_KEYS.STORIES, [])
    );
    if (stored.length > 0) return stored;
    if (autostart) {
      const now = Date.now();
      return [
        {
          id: 'seed_story_alex_1',
          authorId: profile.uid,
          authorName: profile.displayName,
          authorHandle: profile.handle,
          authorAvatar: profile.avatarUrl,
          authorVerified: Boolean(profile.isVerified),
          imageUrl: '/images/post_cafe_workspace_1794518949649.jpg',
          caption: 'Morning design review notes & espresso before sprint sync.',
          createdAtMs: now - 1000 * 60 * 50,
          expiresAtMs: now + 22 * 3_600_000,
        },
        {
          id: 'seed_story_sophia_1',
          authorId: 'creator_sophia',
          authorName: 'Sophia Chen',
          authorHandle: 'sophia.studio',
          authorAvatar: '/images/avatar_maya_1794518947315.jpg',
          authorVerified: true,
          imageUrl: '/images/post_architecture_1794518948238.jpg',
          caption: 'Timber pavilion skylight geometry at golden hour.',
          createdAtMs: now - 1000 * 60 * 28,
          expiresAtMs: now + 23 * 3_600_000,
        },
        {
          id: 'seed_story_marcus_1',
          authorId: 'creator_marcus',
          authorName: 'Marcus Vance',
          authorHandle: 'marcus.vance',
          authorAvatar: '/images/avatar_kenji_1794518947553.jpg',
          authorVerified: false,
          imageUrl: '/images/post_alpine_trail_1794518949014.jpg',
          caption: 'First ridge mist along the Cascade trail.',
          createdAtMs: now - 1000 * 60 * 42,
          expiresAtMs: now + 21 * 3_600_000,
        },
      ];
    }
    return [];
  });
  const [viewedStoryIds, setViewedStoryIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.VIEWED_STORIES, [])
  );
  const [remoteOnlineIds, setRemoteOnlineIds] = useState<string[]>(() =>
    autostart ? ['creator_sophia'] : []
  );
  const onlineUserIds = Array.from(
    new Set([
      ...(isAuthenticated ? [profile.uid] : []),
      ...remoteOnlineIds.filter((id) => !isDemoUserId(id)),
    ])
  );
  const hydratedRemotePostIdsRef = useRef<Set<string>>(new Set());

  const [rawThreads, setRawThreads] = useState<ChatThread[]>(() => {
    const stored = stripDemoThreads(
      readStorage<ChatThread[]>(STORAGE_KEYS.CHATS, [])
    );
    if (stored.length > 0) return stored;
    if (autostart) {
      return [
        {
          id: 'chat_sophia_direct',
          isGroup: false,
          title: DIRECT_CHAT_SHARED_TITLE,
          partnerHandle: '',
          partnerAvatar: '',
          memberIds: [profile.uid, 'creator_sophia'],
          adminIds: [profile.uid, 'creator_sophia'],
          lastMessageText: '🎤 Voice message',
          lastMessageSenderId: 'creator_sophia',
          createdAtMs: Date.now() - 1000 * 60 * 60 * 24,
          updatedAtMs: Date.now() - 1000 * 60 * 5,
        },
      ];
    }
    return [];
  });
  const [fetchedChatUsers, setFetchedChatUsers] = useState<
    Record<string, UserProfile>
  >({});
  const [messagesByChat, setMessagesByChat] = useState<
    Record<string, ChatMessage[]>
  >(() => {
    const stored = stripDemoMessages(
      readStorage<Record<string, ChatMessage[]>>(STORAGE_KEYS.MESSAGES, {})
    );
    if (Object.keys(stored).length > 0) return stored;
    if (autostart) {
      return {
        chat_sophia_direct: [
          {
            id: 'msg_seed_1',
            chatId: 'chat_sophia_direct',
            senderId: 'creator_sophia',
            senderName: 'Sophia Chen',
            senderAvatar: '/images/avatar_maya_1794518947315.jpg',
            text: 'Hey Alex! Loved your latest post on the feed. Here is a quick voice note about our upcoming sprint!',
            memberIds: [profile.uid, 'creator_sophia'],
            createdAtMs: Date.now() - 1000 * 60 * 15,
          },
          {
            id: 'msg_seed_2',
            chatId: 'chat_sophia_direct',
            senderId: 'creator_sophia',
            senderName: 'Sophia Chen',
            senderAvatar: '/images/avatar_maya_1794518947315.jpg',
            text: formatVoiceNote(
              'https://cdn.freesound.org/previews/612/612082_5674468-lq.mp3',
              14
            ),
            memberIds: [profile.uid, 'creator_sophia'],
            createdAtMs: Date.now() - 1000 * 60 * 10,
          },
          {
            id: 'msg_seed_3',
            chatId: 'chat_sophia_direct',
            senderId: profile.uid,
            senderName: profile.displayName,
            senderAvatar: profile.avatarUrl,
            text: 'Awesome note Sophia! Check out this reference link for the UI components: https://developer.mozilla.org/en-US/docs/Web/CSS',
            memberIds: [profile.uid, 'creator_sophia'],
            createdAtMs: Date.now() - 1000 * 60 * 4,
          },
        ],
      };
    }
    return {};
  });
  const [mutedChatIds, setMutedChatIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.MUTED_CHATS, [])
  );
  const [typingByChat, setTypingByChat] = useState<
    Record<string, ChatTypingStatus[]>
  >({});
  const [readReceiptsByChat, setReadReceiptsByChat] = useState<
    Record<string, ChatReadReceipt[]>
  >({});

  const [rawNotifications, setRawNotifications] = useState<AppNotification[]>(() =>
    stripDemoNotifications(
      readStorage<AppNotification[]>(STORAGE_KEYS.NOTIFICATIONS, [])
    )
  );
  const [rawVerificationRequests, setRawVerificationRequests] = useState<VerificationRequest[]>(() =>
    sortVerificationRequests(
      readStorage<VerificationRequest[]>(STORAGE_KEYS.VERIFICATION_REQUESTS, [])
    )
  );

  const [allActiveBusinesses, setAllActiveBusinesses] = useState<BusinessProfile[]>([]);

  const verificationRequests = useMemo(
    () =>
      rawVerificationRequests.map((req) =>
        enrichVerificationRequestWithUser(req, communityUsers, profile)
      ),
    [communityUsers, profile, rawVerificationRequests]
  );

  const currentUserVerificationRequest = useMemo(() => {
    const activeUid = firebaseUser?.uid || profile.uid;
    const sorted = sortVerificationRequests(
      verificationRequests.filter(
        (r) => r.uid === activeUid && (!r.targetType || r.targetType === 'personal')
      )
    );
    return sorted[0] || null;
  }, [verificationRequests, firebaseUser, profile.uid]);

  const submitVerificationRequest = useCallback(
    async (
      reason: string,
      links: string[],
      options?: {
        targetType?: 'personal' | 'business';
        businessProfile?: BusinessProfile | null;
        documentUrls?: string[];
      }
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!firebaseUser && !autostart) {
        return { ok: false, error: 'Please sign in to submit a verification request.' };
      }
      if (firebaseUser && !firebaseUser.emailVerified && !autostart) {
        return {
          ok: false,
          error: 'Please verify your email address before requesting verification.',
        };
      }
      const check = validateVerificationRequestInput(reason, links);
      if (!check.valid || !check.cleanReason || !check.cleanLinks) {
        return {
          ok: false,
          error: check.error || 'Please review your verification details.',
        };
      }

      const targetType = options?.targetType === 'business' && options.businessProfile ? 'business' : 'personal';
      const biz = targetType === 'business' ? options?.businessProfile || null : null;
      const cleanDocUrls = Array.isArray(options?.documentUrls)
        ? options!.documentUrls
            .map((u) => u.trim())
            .filter((u) => u.startsWith('https://') || u.startsWith('http://') || u.startsWith('/api/storage/'))
            .slice(0, 5)
        : [];

      const activeUid = firebaseUser?.uid || profile.uid;
      const reqId = makeSafeId('vr');
      const now = Date.now();
      const newReq: VerificationRequest = {
        id: reqId,
        uid: activeUid,
        targetType,
        ...(biz ? { businessProfileId: biz.id } : {}),
        displayName: biz ? biz.displayName : profile.displayName,
        handle: biz ? biz.slug : profile.handle,
        avatarUrl: biz ? biz.logoUrl : profile.avatarUrl,
        reason: check.cleanReason,
        links: check.cleanLinks,
        ...(cleanDocUrls.length > 0 ? { documentUrls: cleanDocUrls } : {}),
        status: 'pending',
        reviewerUid: '',
        reviewerNote: '',
        createdAtMs: now,
        updatedAtMs: now,
      };

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'verificationRequests', reqId), {
            id: reqId,
            uid: firebaseUser.uid,
            targetType,
            ...(biz ? { businessProfileId: biz.id } : {}),
            displayName: newReq.displayName,
            handle: newReq.handle,
            avatarUrl: newReq.avatarUrl,
            reason: newReq.reason,
            links: newReq.links,
            ...(cleanDocUrls.length > 0 ? { documentUrls: cleanDocUrls } : {}),
            status: 'pending',
            reviewerUid: '',
            reviewerNote: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.error(
            `Unable to submit verification request (verificationRequests/${reqId}):`,
            err
          );
          return {
            ok: false,
            error:
              err instanceof Error
                ? err.message
                : 'Unable to submit verification request.',
          };
        }
      }

      setRawVerificationRequests((prev) => {
        const next = sortVerificationRequests([newReq, ...prev]);
        writeStorage(STORAGE_KEYS.VERIFICATION_REQUESTS, next);
        return next;
      });
      return { ok: true };
    },
    [autostart, firebaseUser, profile]
  );

  const resubmitVerificationRequest = useCallback(
    async (
      requestId: string,
      input: {
        reason: string;
        links: string[];
        documentUrls?: string[];
      }
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!firebaseUser && !autostart) {
        return { ok: false, error: 'Please sign in to resubmit verification.' };
      }
      const check = validateVerificationRequestInput(input.reason, input.links);
      if (!check.valid || !check.cleanReason || !check.cleanLinks) {
        return {
          ok: false,
          error: check.error || 'Please review your verification details.',
        };
      }
      const cleanDocUrls = Array.isArray(input.documentUrls)
        ? input.documentUrls
            .map((u) => u.trim())
            .filter((u) => u.startsWith('https://') || u.startsWith('http://') || u.startsWith('/api/storage/'))
            .slice(0, 5)
        : [];

      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'verificationRequests', requestId), {
            reason: check.cleanReason,
            links: check.cleanLinks,
            documentUrls: cleanDocUrls,
            status: 'pending',
            reviewerUid: '',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? err.message : 'Unable to resubmit verification request.',
          };
        }
      }

      setRawVerificationRequests((prev) => {
        const next = sortVerificationRequests(
          prev.map((r) =>
            r.id === requestId
              ? {
                  ...r,
                  reason: check.cleanReason!,
                  links: check.cleanLinks!,
                  documentUrls: cleanDocUrls,
                  status: 'pending',
                  reviewerUid: '',
                  updatedAtMs: Date.now(),
                }
              : r
          )
        );
        writeStorage(STORAGE_KEYS.VERIFICATION_REQUESTS, next);
        return next;
      });
      return { ok: true };
    },
    [autostart, firebaseUser]
  );

  const [savedHashtags, setSavedHashtags] = useState<string[]>(() =>
    mergeSavedHashtags([], readStorage<string[]>(STORAGE_KEYS.HASHTAGS, []))
  );

  const [featureFlags, setFeatureFlags] = useState<AdminFeatureFlags>(() => {
    const saved = readStorage<Partial<AdminFeatureFlags> | null>(
      ADMIN_SYNC_STORAGE_KEYS.FEATURE_FLAGS,
      null
    );
    return saved ? { ...DEFAULT_FEATURE_FLAGS, ...saved } : DEFAULT_FEATURE_FLAGS;
  });
  const [hiddenPostIds, setHiddenPostIds] = useState<string[]>(() =>
    readStorage<string[]>(ADMIN_SYNC_STORAGE_KEYS.HIDDEN_POSTS, [])
  );
  const [guidelines, setGuidelines] = useState<CommunityGuidelinesConfig>(() => {
    const saved = readStorage<Partial<CommunityGuidelinesConfig> | null>(
      ADMIN_SYNC_STORAGE_KEYS.GUIDELINES,
      null
    );
    return saved
      ? { ...DEFAULT_COMMUNITY_GUIDELINES, ...saved }
      : DEFAULT_COMMUNITY_GUIDELINES;
  });
  const [termsConfig, setTermsConfig] = useState<LegalPolicyConfig>(() => {
    const saved = readStorage<Partial<LegalPolicyConfig> | null>(
      ADMIN_SYNC_STORAGE_KEYS.TERMS,
      null
    );
    return saved ? { ...DEFAULT_TERMS_CONFIG, ...saved } : DEFAULT_TERMS_CONFIG;
  });
  const [privacyConfig, setPrivacyConfig] = useState<LegalPolicyConfig>(() => {
    const saved = readStorage<Partial<LegalPolicyConfig> | null>(
      ADMIN_SYNC_STORAGE_KEYS.PRIVACY,
      null
    );
    return saved
      ? { ...DEFAULT_PRIVACY_CONFIG, ...saved }
      : DEFAULT_PRIVACY_CONFIG;
  });
  const [announcements, setAnnouncements] = useState<PlatformAnnouncement[]>(() =>
    readStorage<PlatformAnnouncement[]>(ADMIN_SYNC_STORAGE_KEYS.ANNOUNCEMENTS, [])
  );
  const [memberModeration, setMemberModeration] =
    useState<MemberModerationRecord | null>(() => {
      const map = readStorage<Record<string, MemberModerationRecord>>(
        ADMIN_SYNC_STORAGE_KEYS.USER_MODERATION,
        {}
      );
      return map[profile.uid] || null;
    });
  const [userReports, setUserReports] = useState<ContentReport[]>(() =>
    readStorage<ContentReport[]>(ADMIN_SYNC_STORAGE_KEYS.REPORTS, []).filter(
      (r) => r.reporterUid === profile.uid
    )
  );
  const [userAppeals, setUserAppeals] = useState<ModerationAppeal[]>(() =>
    readStorage<ModerationAppeal[]>(ADMIN_SYNC_STORAGE_KEYS.APPEALS, []).filter(
      (a) => a.appellantUid === profile.uid
    )
  );
  const [customCategoryNames, setCustomCategoryNames] = useState<string[]>(() =>
    readStorage<string[]>(ADMIN_SYNC_STORAGE_KEYS.CATEGORIES, [])
  );

  const [activeToast, setActiveToast] = useState<AppNotification | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const seenToastIdsRef = useRef<Set<string>>(
    new Set(
      typeof window !== 'undefined'
        ? readStorage<string[]>(STORAGE_KEYS.SEEN_TOAST_IDS, [])
        : []
    )
  );
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const themeRef = useRef<ThemeMode>(theme);
  const pushEnabledRef = useRef<boolean>(pushEnabled);
  const profileRef = useRef<UserProfile>(profile);
  const privateSettingsRef = useRef<UserPrivateSettings>(privateSettings);
  const mutedChatIdsRef = useRef<string[]>(mutedChatIds);
  const pendingConsentRef = useRef<TermsConsentRecord | null>(
    typeof window !== 'undefined'
      ? readStorage<TermsConsentRecord | null>(STORAGE_KEYS.TERMS_CONSENT, null)
      : null
  );
  const allKnownChatUsers = useMemo(() => {
    const byUid = new Map<string, UserProfile>();
    for (const u of Object.values(fetchedChatUsers)) {
      if (u.uid && u.uid !== profile.uid) {
        byUid.set(u.uid, u);
      }
    }
    for (const u of communityUsers) {
      if (u.uid && u.uid !== profile.uid) {
        byUid.set(u.uid, u);
      }
    }
    return Array.from(byUid.values());
  }, [communityUsers, fetchedChatUsers, profile.uid]);

  const identityMaps = useMemo(
    () => buildIdentityMaps(communityUsers, profile, allActiveBusinesses),
    [allActiveBusinesses, communityUsers, profile]
  );

  const notifications = useMemo(
    () =>
      rawNotifications.map((notif) =>
        resolveNotificationIdentity(
          enrichNotificationWithAuthor(notif, allKnownChatUsers, profile),
          identityMaps
        )
      ),
    [allKnownChatUsers, identityMaps, profile, rawNotifications]
  );

  const threads = useMemo(
    () =>
      rawThreads
        .map((t) =>
          resolveChatThreadForViewer(t, profile.uid, allKnownChatUsers, profile)
        )
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs),
    [allKnownChatUsers, profile, rawThreads]
  );

  const threadsRef = useRef<ChatThread[]>(threads);
  const messagesByChatRef = useRef<Record<string, ChatMessage[]>>(messagesByChat);
  const communityUsersRef = useRef<UserProfile[]>(communityUsers);
  const allKnownChatUsersRef = useRef<UserProfile[]>(allKnownChatUsers);
  const attemptedChatUserFetchRef = useRef<Set<string>>(new Set());
  const initialChatsSyncedRef = useRef(false);
  const notifiedChatStampsRef = useRef<Set<string>>(new Set());
  const leftChatIdsRef = useRef<Set<string>>(new Set());
  const [incomingCallInvite, setIncomingCallInvite] =
    useState<IncomingCallInvite | null>(null);
  const declinedCallIdsRef = useRef<Set<string>>(new Set());
  const callSessionRef = useRef<CallSession | null>(null);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    pushEnabledRef.current = pushEnabled;
  }, [pushEnabled]);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    privateSettingsRef.current = privateSettings;
  }, [privateSettings]);

  useEffect(() => {
    mutedChatIdsRef.current = mutedChatIds;
    writeStorage(STORAGE_KEYS.MUTED_CHATS, mutedChatIds);
  }, [mutedChatIds]);

  useEffect(() => {
    threadsRef.current = threads;
  }, [threads]);

  useEffect(() => {
    messagesByChatRef.current = messagesByChat;
  }, [messagesByChat]);

  useEffect(() => {
    communityUsersRef.current = communityUsers;
  }, [communityUsers]);

  useEffect(() => {
    allKnownChatUsersRef.current = allKnownChatUsers;
  }, [allKnownChatUsers]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    writeStorage(STORAGE_KEYS.THEME, theme);
  }, [theme]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.PUSH_ENABLED, pushEnabled);
  }, [pushEnabled]);

  // Persist authenticated member session data locally
  useEffect(() => {
    writeStorage(STORAGE_KEYS.ACCOUNTS, registeredAccounts);
  }, [registeredAccounts]);

  useEffect(() => {
    if (!authReady) return;
    writeStorage(STORAGE_KEYS.SESSION_ACTIVE, isAuthenticated);
    writeStorage(STORAGE_KEYS.PROFILE, profile);
    if (!firebaseUser) {
      writeStorage(STORAGE_KEYS.SETTINGS, privateSettings);
    }
  }, [authReady, isAuthenticated, profile, privateSettings, firebaseUser]);

  useEffect(() => {
    if (!firebaseUser) {
      writeStorage(STORAGE_KEYS.POSTS, localPosts);
    }
  }, [localPosts, firebaseUser]);

  useEffect(() => {
    if (!firebaseUser) {
      writeStorage(STORAGE_KEYS.COMMENTS, rawCommentsByPost);
      writeStorage(STORAGE_KEYS.LIKED_IDS, likedPostIds);
      writeStorage(STORAGE_KEYS.BOOKMARK_IDS, bookmarkedPostIds);
      writeStorage(STORAGE_KEYS.FOLLOWED_IDS, followedUserIds);
      writeStorage(STORAGE_KEYS.CHATS, rawThreads);
      writeStorage(STORAGE_KEYS.MESSAGES, messagesByChat);
      writeStorage(STORAGE_KEYS.NOTIFICATIONS, notifications);
      writeStorage(STORAGE_KEYS.STORIES, localStories);
      writeStorage(STORAGE_KEYS.HASHTAGS, savedHashtags);
      writeStorage(STORAGE_KEYS.VERIFICATION_REQUESTS, verificationRequests);
    }
    writeStorage(STORAGE_KEYS.VIEWED_STORIES, viewedStoryIds);
  }, [
    rawCommentsByPost,
    likedPostIds,
    bookmarkedPostIds,
    followedUserIds,
    rawThreads,
    messagesByChat,
    notifications,
    localStories,
    savedHashtags,
    verificationRequests,
    viewedStoryIds,
    firebaseUser,
  ]);

  const showToast = useCallback(
    (notif: AppNotification) => {
      if (notif.read) return;
      const activeHeaderCtx = getActiveProfileHeaderContext();
      const activeMode =
        activeHeaderCtx?.profileType === 'business' ? 'business' : 'normal';
      if (
        !shouldDeliverRealtimeNotificationInMode({
          platformMode: activeMode,
          activeBusinessProfileId:
            activeHeaderCtx?.profileType === 'business'
              ? activeHeaderCtx.profileId
              : null,
          eventScope: 'personal',
        })
      ) {
        return;
      }
      if (notif.id && !notif.id.startsWith('push_test')) {
        if (seenToastIdsRef.current.has(notif.id)) return;
        seenToastIdsRef.current.add(notif.id);
        const recent = Array.from(seenToastIdsRef.current).slice(-200);
        seenToastIdsRef.current = new Set(recent);
        writeStorage(STORAGE_KEYS.SEEN_TOAST_IDS, recent);
      }
      setActiveToast(notif);
      if (pushEnabled) {
        dispatchBrowserPush(notif.title, notif.body);
      }
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setActiveToast(null);
      }, 4500);
    },
    [pushEnabled]
  );

  const notifyIncomingChatMessage = useCallback(
    (params: {
      thread: Pick<ChatThread, 'id' | 'title' | 'isGroup'>;
      senderId: string;
      senderName: string;
      senderAvatar: string;
      text: string;
      dedupeKey: string;
    }) => {
      if (notifiedChatStampsRef.current.has(params.dedupeKey)) {
        return;
      }
      const allowed = shouldDispatchChatPushNotification({
        senderId: params.senderId,
        currentUid: profileRef.current.uid,
        chatId: params.thread.id,
        mutedChatIds: mutedChatIdsRef.current,
        notifyMessages: privateSettingsRef.current.notifyMessages,
      });
      if (!allowed) return;

      notifiedChatStampsRef.current.add(params.dedupeKey);
      if (notifiedChatStampsRef.current.size > 200) {
        const first = notifiedChatStampsRef.current.values().next().value;
        if (first) notifiedChatStampsRef.current.delete(first);
      }

      const payload = formatChatPushPayload(
        params.thread,
        params.senderName,
        params.text
      );
      const newNotif: AppNotification = {
        id: makeSafeId('notif_msg'),
        recipientId: profileRef.current.uid,
        actorId: params.senderId,
        actorName: params.senderName,
        actorAvatar: params.senderAvatar || '',
        type: 'message',
        title: payload.title,
        body: payload.body,
        targetPostId: '',
        read: false,
        createdAtMs: Date.now(),
      };
      setRawNotifications((prev) => [newNotif, ...prev]);
      showToast(newNotif);
    },
    [showToast]
  );

  // Cross-tab real-time BroadcastChannel sync
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel('looma_realtime_sync');
    broadcastRef.current = channel;
    channel.onmessage = (event) => {
      const payload = event.data as
        | { type: 'post:new'; post: Post }
        | { type: 'story:new'; story: StoryItem }
        | { type: 'chat:message'; threadId: string; message: ChatMessage }
        | {
            type: 'chat:message_deleted';
            threadId: string;
            messageId: string;
            lastMessageText: string;
            lastMessageSenderId: string;
            updatedAtMs: number;
          }
        | { type: 'chat:typing'; status: ChatTypingStatus }
        | { type: 'chat:read'; receipt: ChatReadReceipt }
        | { type: 'chat:thread_created'; thread: ChatThread }
        | { type: 'chat:thread_updated'; thread: ChatThread }
        | { type: 'notif:new'; notification: AppNotification }
        | { type: 'profile:updated'; profile: UserProfile };
      if (!payload) return;
      if (payload.type === 'post:new') {
        setLocalPosts((prev) =>
          prev.some((p) => p.id === payload.post.id)
            ? prev
            : [payload.post, ...prev]
        );
      } else if (payload.type === 'story:new') {
        setLocalStories((prev) =>
          prev.some((s) => s.id === payload.story.id)
            ? prev
            : [...prev, payload.story]
        );
      } else if (payload.type === 'chat:thread_created') {
        if (
          payload.thread.memberIds.includes(profileRef.current.uid) &&
          !leftChatIdsRef.current.has(payload.thread.id)
        ) {
          const normalizedThread: ChatThread = payload.thread.isGroup
            ? payload.thread
            : {
                ...payload.thread,
                title: DIRECT_CHAT_SHARED_TITLE,
                partnerAvatar: '',
                partnerHandle: '',
              };
          setRawThreads((prev) =>
            prev.some((t) => t.id === normalizedThread.id)
              ? prev
              : [normalizedThread, ...prev]
          );
        }
      } else if (payload.type === 'chat:thread_updated') {
        const stillMember = payload.thread.memberIds.includes(
          profileRef.current.uid
        );
        setRawThreads((prev) => {
          if (!stillMember) {
            return prev.filter((t) => t.id !== payload.thread.id);
          }
          const exists = prev.some((t) => t.id === payload.thread.id);
          const next = exists
            ? prev.map((t) =>
                t.id === payload.thread.id ? payload.thread : t
              )
            : [payload.thread, ...prev];
          return [...next].sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        });
      } else if (payload.type === 'chat:message') {
        setMessagesByChat((prev) => {
          const existing = prev[payload.threadId] || [];
          if (existing.some((m) => m.id === payload.message.id)) return prev;
          return {
            ...prev,
            [payload.threadId]: [...existing, payload.message],
          };
        });
        const matchedThread = threadsRef.current.find(
          (t) => t.id === payload.threadId
        );
        setRawThreads((prev) =>
          prev
            .map((t) =>
              t.id === payload.threadId
                ? {
                    ...t,
                    lastMessageText: payload.message.text,
                    lastMessageSenderId: payload.message.senderId,
                    updatedAtMs: payload.message.createdAtMs,
                  }
                : t
            )
            .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
        );
        if (matchedThread) {
          notifyIncomingChatMessage({
            thread: matchedThread,
            senderId: payload.message.senderId,
            senderName: payload.message.senderName,
            senderAvatar: payload.message.senderAvatar,
            text: payload.message.text,
            dedupeKey: `msg:${payload.message.id}`,
          });
        }
      } else if (payload.type === 'chat:message_deleted') {
        setMessagesByChat((prev) => ({
          ...prev,
          [payload.threadId]: (prev[payload.threadId] || []).filter(
            (m) => m.id !== payload.messageId
          ),
        }));
        setRawThreads((prev) =>
          prev
            .map((t) =>
              t.id === payload.threadId
                ? {
                    ...t,
                    lastMessageText: payload.lastMessageText,
                    lastMessageSenderId: payload.lastMessageSenderId,
                    updatedAtMs: payload.updatedAtMs,
                  }
                : t
            )
            .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
        );
      } else if (payload.type === 'chat:typing') {
        setTypingByChat((prev) => {
          const list = (prev[payload.status.chatId] || []).filter(
            (item) => item.uid !== payload.status.uid
          );
          return {
            ...prev,
            [payload.status.chatId]: [...list, payload.status],
          };
        });
      } else if (payload.type === 'chat:read') {
        setReadReceiptsByChat((prev) => {
          const list = (prev[payload.receipt.chatId] || []).filter(
            (item) => item.uid !== payload.receipt.uid
          );
          return {
            ...prev,
            [payload.receipt.chatId]: [...list, payload.receipt],
          };
        });
      } else if (payload.type === 'notif:new') {
        setRawNotifications((prev) =>
          prev.some((n) => n.id === payload.notification.id)
            ? prev
            : [payload.notification, ...prev]
        );
        showToast(payload.notification);
      } else if (payload.type === 'profile:updated') {
        const updated = payload.profile;
        if (updated?.uid) {
          if (updated.uid === profileRef.current.uid) {
            setProfile(updated);
            writeStorage(STORAGE_KEYS.PROFILE, updated);
          } else {
            setCommunityUsers((prev) =>
              prev.map((u) => (u.uid === updated.uid ? updated : u))
            );
          }
          setRegisteredAccounts((prev) =>
            prev.map((acc) => (acc.uid === updated.uid ? updated : acc))
          );
        }
      }
    };
    return () => {
      channel.close();
      broadcastRef.current = null;
    };
  }, [notifyIncomingChatMessage, showToast]);

  // Startup Firestore connectivity verification
  useEffect(() => {
    testFirestoreConnection();
  }, []);

  const hydrateVerifiedUser = useCallback(
    async (user: User) => {
      const cachedProfile = readStorage<UserProfile | null>(
        STORAGE_KEYS.PROFILE,
        null
      );
      const cachedSettings = readStorage<UserPrivateSettings | null>(
        STORAGE_KEYS.SETTINGS,
        null
      );
      const fallbackProfile = buildFallbackUserProfile(
        user,
        cachedProfile,
        autostart
      );
      const fallbackSettings = buildFallbackPrivateSettings(
        user,
        cachedSettings,
        pushEnabledRef.current,
        themeRef.current
      );

      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await readDocResilient(userRef);
        let hydratedProfile: UserProfile = fallbackProfile;
        let hydratedSettings: UserPrivateSettings = fallbackSettings;

        if (snap && snap.exists()) {
          const d = snap.data();
          const resolvedDisplayName =
            (!d.displayName || d.displayName === 'Looma Member') &&
            user.displayName
              ? user.displayName.trim().slice(0, 60)
              : d.displayName;
          const resolvedAvatar = normalizeAssetUrl(
            typeof d.avatarUrl === 'string' ? d.avatarUrl : user.photoURL || ''
          );
          hydratedProfile = {
            uid: d.uid || user.uid,
            displayName: resolvedDisplayName,
            handle: d.handle || fallbackProfile.handle,
            bio: d.bio ?? '',
            avatarUrl: resolvedAvatar,
            location: d.location ?? '',
            interests: Array.isArray(d.interests) ? d.interests : [],
            followersCount: Number(d.followersCount || 0),
            followingCount: Number(d.followingCount || 0),
            isVerified: Boolean(d.isVerified),
            onboardingCompleted: Boolean(d.onboardingCompleted),
            accountType: d.accountType === 'business' ? 'business' : 'personal',
            businessCategory:
              typeof d.businessCategory === 'string'
                ? d.businessCategory.trim().slice(0, 60)
                : '',
            businessWebsiteUrl: sanitizeSafeHttpUrl(
              typeof d.businessWebsiteUrl === 'string' ? d.businessWebsiteUrl : '',
              200
            ),
            createdAtMs: timestampToMs(d.createdAt),
            updatedAtMs: timestampToMs(d.updatedAt),
          };
          if (
            resolvedDisplayName !== d.displayName ||
            typeof d.avatarUrl !== 'string' ||
            resolvedAvatar !== d.avatarUrl
          ) {
            updateDoc(userRef, {
              displayName: resolvedDisplayName,
              avatarUrl: resolvedAvatar,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        } else if (snap && !snap.exists()) {
          const newProfile: UserProfile = {
            ...fallbackProfile,
            isVerified: false,
            createdAtMs: Date.now(),
            updatedAtMs: Date.now(),
          };
          hydratedProfile = newProfile;
          setDoc(userRef, {
            uid: newProfile.uid,
            displayName: newProfile.displayName,
            handle: newProfile.handle,
            bio: newProfile.bio,
            avatarUrl: newProfile.avatarUrl,
            location: newProfile.location,
            interests: newProfile.interests,
            followersCount: 0,
            followingCount: 0,
            isVerified: false,
            onboardingCompleted: newProfile.onboardingCompleted,
            accountType:
              newProfile.accountType === 'business' ? 'business' : 'personal',
            businessCategory: (newProfile.businessCategory || '').trim().slice(0, 60),
            businessWebsiteUrl: sanitizeSafeHttpUrl(
              newProfile.businessWebsiteUrl,
              200
            ),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch(() => {});
          setDoc(doc(db, 'users', user.uid, 'private', 'settings'), {
            uid: user.uid,
            email: user.email || '',
            pushEnabled: pushEnabledRef.current,
            themePreference: themeRef.current,
            notifyLikes: true,
            notifyComments: true,
            notifyMessages: true,
            profileVisibility: 'public',
            messagePrivacy: 'everyone',
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }

        try {
          const settingsSnap = await readDocResilient(
            doc(db, 'users', user.uid, 'private', 'settings')
          );
          const localConsent = pendingConsentRef.current;
          if (settingsSnap && settingsSnap.exists()) {
            const s = settingsSnap.data();
            hydratedSettings = {
              uid: s.uid || user.uid,
              email: s.email || user.email || '',
              pushEnabled: Boolean(s.pushEnabled ?? true),
              themePreference:
                s.themePreference === 'dark' ? 'dark' : 'light',
              notifyLikes: Boolean(s.notifyLikes ?? true),
              notifyComments: Boolean(s.notifyComments ?? true),
              notifyMessages: Boolean(s.notifyMessages ?? true),
              profileVisibility:
                s.profileVisibility === 'followers' ? 'followers' : 'public',
              messagePrivacy:
                s.messagePrivacy === 'following' ? 'following' : 'everyone',
              ...(localConsent
                ? {
                    termsAcceptedVersion: localConsent.version,
                    termsAcceptedAtMs: localConsent.acceptedAtMs,
                  }
                : {}),
            };
          } else if (localConsent) {
            hydratedSettings = {
              ...hydratedSettings,
              termsAcceptedVersion: localConsent.version,
              termsAcceptedAtMs: localConsent.acceptedAtMs,
            };
          }
        } catch {
          // Keep fallback private settings if transient failure occurs
        }

        setAuthError(null);
        setFirebaseUser(user);
        setProfile(hydratedProfile);
        setPrivateSettings(hydratedSettings);
        setIsAuthenticated(true);
        writeStorage(STORAGE_KEYS.SESSION_ACTIVE, true);
        writeStorage(STORAGE_KEYS.PROFILE, hydratedProfile);
      } catch (err) {
        if (!isTransientFirestoreError(err)) {
          console.error('Failed to load user profile', err);
        }
        setAuthError(null);
        setFirebaseUser(user);
        setProfile(fallbackProfile);
        setPrivateSettings(fallbackSettings);
        setIsAuthenticated(true);
        writeStorage(STORAGE_KEYS.SESSION_ACTIVE, true);
        writeStorage(STORAGE_KEYS.PROFILE, fallbackProfile);
      } finally {
        setAuthReady(true);
      }
    },
    [autostart]
  );

  // Auth listener & Firestore bootstrapping
  useEffect(() => {
    void completePendingNativeMobileAuth().catch((err) => {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to finish mobile sign-in.';
      setAuthError(msg);
    });
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        if (!user.emailVerified) {
          setFirebaseUser(user);
          setIsAuthenticated(false);
          setAuthError('A verified email address is required to access Looma.');
          writeStorage(STORAGE_KEYS.SESSION_ACTIVE, false);
          setAuthReady(true);
          return;
        }
        await hydrateVerifiedUser(user);
      } else {
        setFirebaseUser(null);
        setIsAuthenticated(autostart);
        if (!autostart) {
          writeStorage(STORAGE_KEYS.SESSION_ACTIVE, false);
        }
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, [autostart, hydrateVerifiedUser]);

  // Firestore real-time listeners when authenticated
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) return;

    const userDocRef = doc(db, 'users', firebaseUser.uid);
    const unsubOwnProfile = onSnapshot(
      userDocRef,
      (snap) => {
        if (snap.metadata.fromCache) return;
        if (snap.exists()) {
          const d = snap.data();
          const synced: UserProfile = {
            uid: d.uid || firebaseUser.uid,
            displayName: d.displayName || profileRef.current.displayName,
            handle: d.handle || profileRef.current.handle,
            bio: d.bio ?? '',
            avatarUrl: normalizeAssetUrl(
              typeof d.avatarUrl === 'string'
                ? d.avatarUrl
                : firebaseUser.photoURL || ''
            ),
            location: d.location ?? '',
            interests: Array.isArray(d.interests) ? d.interests : [],
            followersCount: Number(d.followersCount || 0),
            followingCount: Number(d.followingCount || 0),
            isVerified: Boolean(d.isVerified),
            onboardingCompleted: Boolean(d.onboardingCompleted),
            accountType: d.accountType === 'business' ? 'business' : 'personal',
            businessCategory:
              typeof d.businessCategory === 'string'
                ? d.businessCategory.trim().slice(0, 60)
                : '',
            businessWebsiteUrl: sanitizeSafeHttpUrl(
              typeof d.businessWebsiteUrl === 'string' ? d.businessWebsiteUrl : '',
              200
            ),
            createdAtMs: timestampToMs(d.createdAt),
            updatedAtMs: timestampToMs(d.updatedAt),
          };
          setProfile(synced);
          writeStorage(STORAGE_KEYS.PROFILE, synced);
        } else {
          const seed = profileRef.current;
          setDoc(userDocRef, {
            uid: firebaseUser.uid,
            displayName: seed.displayName,
            handle: seed.handle,
            bio: seed.bio,
            avatarUrl: seed.avatarUrl,
            location: seed.location,
            interests: seed.interests.slice(0, 8),
            followersCount: 0,
            followingCount: 0,
            isVerified: false,
            onboardingCompleted: seed.onboardingCompleted,
            accountType: seed.accountType === 'business' ? 'business' : 'personal',
            businessCategory: (seed.businessCategory || '').trim().slice(0, 60),
            businessWebsiteUrl: sanitizeSafeHttpUrl(seed.businessWebsiteUrl, 200),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
      },
      (err) => {
        if (isTransientFirestoreError(err)) return;
        handleFirestoreError(
          err,
          OperationType.GET,
          `users/${firebaseUser.uid}`
        );
      }
    );

    const postsQuery = query(
      collection(db, 'posts'),
      where('category', '!=', '')
    );
    const unsubPosts = onSnapshot(
      postsQuery,
      (snapshot) => {
        const mapped: Post[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: d.id || docSnap.id,
            authorId: d.authorId,
            ...(d.authorType === 'business' || d.authorType === 'personal'
              ? { authorType: d.authorType }
              : {}),
            ...(typeof d.businessProfileId === 'string' && d.businessProfileId
              ? { businessProfileId: d.businessProfileId }
              : {}),
            ...(typeof d.actorUid === 'string' && d.actorUid
              ? { actorUid: d.actorUid }
              : {}),
            ...(Array.isArray(d.attachedProductIds)
              ? {
                  attachedProductIds: d.attachedProductIds.filter(
                    (id: unknown): id is string => typeof id === 'string'
                  ),
                }
              : {}),
            authorName: d.authorName,
            authorHandle: d.authorHandle,
            authorAvatar: normalizeAssetUrl(d.authorAvatar || ''),
            authorVerified: Boolean(d.authorVerified),
            caption: d.caption || '',
            imageUrl: normalizeAssetUrl(d.imageUrl || ''),
            videoUrl: normalizeAssetUrl(d.videoUrl || ''),
            audioUrl: normalizeAssetUrl(d.audioUrl || ''),
            linkUrl: d.linkUrl || '',
            mediaTitle: sanitizeMediaTitle(
              typeof d.mediaTitle === 'string' ? d.mediaTitle : ''
            ),
            category: d.category,
            likesCount: Number(d.likesCount || 0),
            commentsCount: Number(d.commentsCount || 0),
            createdAtMs: timestampToMs(d.createdAt),
            updatedAtMs: timestampToMs(d.updatedAt),
          };
        });
        const filtered = mapped.filter(
          (p) => !isDemoPostId(p.id) && !isDemoUserId(p.authorId)
        );
        setRemotePosts(filtered.sort((a, b) => b.createdAtMs - a.createdAtMs));
      },
      (err) => {
        if (isTransientFirestoreError(err)) return;
        handleFirestoreError(err, OperationType.LIST, 'posts');
      }
    );

    const chatsQuery = query(
      collection(db, 'chats'),
      where('memberIds', 'array-contains', firebaseUser.uid)
    );
    initialChatsSyncedRef.current = false;
    const unsubChats = onSnapshot(
      chatsQuery,
      (snapshot) => {
        const mapped: ChatThread[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const memberIds: string[] = Array.isArray(d.memberIds)
            ? Array.from(
                new Set(
                  d.memberIds
                    .filter((id: unknown): id is string => typeof id === 'string')
                    .map((id: string) => id.trim())
                    .filter(Boolean)
                )
              )
            : [];
          const isGroup = Boolean(d.isGroup);
          const adminIds = Array.isArray(d.adminIds) ? d.adminIds : undefined;
          return {
            id: d.id || docSnap.id,
            title: isGroup ? String(d.title || 'Group Chat') : DIRECT_CHAT_SHARED_TITLE,
            isGroup,
            memberIds,
            ...(adminIds ? { adminIds } : {}),
            partnerAvatar: '',
            partnerHandle: isGroup ? `${memberIds.length} members` : '',
            lastMessageText: d.lastMessageText || '',
            lastMessageSenderId: d.lastMessageSenderId || '',
            createdAtMs: timestampToMs(d.createdAt),
            updatedAtMs: timestampToMs(d.updatedAt),
          };
        });

        if (initialChatsSyncedRef.current) {
          for (const change of snapshot.docChanges()) {
            if (change.type === 'added' || change.type === 'modified') {
              const d = change.doc.data();
              const chatId = d.id || change.doc.id;
              const senderId = String(d.lastMessageSenderId || '');
              const text = String(d.lastMessageText || '');
              const updatedAtMs = timestampToMs(d.updatedAt);
              if (senderId && senderId !== firebaseUser.uid && text) {
                const senderProfile = allKnownChatUsersRef.current.find(
                  (u) => u.uid === senderId && u.uid !== firebaseUser.uid
                );
                const resolvedForNotif = mapped.find((t) => t.id === chatId);
                const viewerThread = resolvedForNotif
                  ? resolveChatThreadForViewer(
                      resolvedForNotif,
                      firebaseUser.uid,
                      allKnownChatUsersRef.current,
                      profileRef.current
                    )
                  : {
                      id: chatId,
                      title: Boolean(d.isGroup)
                        ? String(d.title || 'Looma Chat')
                        : senderProfile?.displayName || 'Direct Message',
                      isGroup: Boolean(d.isGroup),
                    };
                notifyIncomingChatMessage({
                  thread: viewerThread,
                  senderId,
                  senderName: senderProfile?.displayName || 'Community Member',
                  senderAvatar: senderProfile?.avatarUrl || '',
                  text,
                  dedupeKey: `thread:${chatId}:${senderId}:${text}:${updatedAtMs}`,
                });
              }
            }
          }
        }
        initialChatsSyncedRef.current = true;

        setRawThreads(
          stripDemoThreads(mapped).sort((a, b) => b.updatedAtMs - a.updatedAtMs)
        );
      },
      (err) => {
        if (isTransientFirestoreError(err)) return;
        handleFirestoreError(err, OperationType.LIST, 'chats');
      }
    );

    const notifsQuery = query(
      collection(db, 'users', firebaseUser.uid, 'notifications'),
      where('recipientId', '==', firebaseUser.uid)
    );
    const unsubNotifs = onSnapshot(
      notifsQuery,
      (snapshot) => {
        const mapped: AppNotification[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: d.id || docSnap.id,
            recipientId: d.recipientId,
            actorId: d.actorId,
            actorName: d.actorName,
            actorAvatar: d.actorAvatar,
            type: d.type,
            title: d.title,
            body: d.body,
            targetPostId: d.targetPostId || '',
            read: Boolean(d.read),
            createdAtMs: timestampToMs(d.createdAt),
          };
        });
        if (!snapshot.metadata.fromCache || mapped.length > 0) {
          setRawNotifications(mapped.sort((a, b) => b.createdAtMs - a.createdAtMs));
        }
      },
      (err) => {
        if (isTransientFirestoreError(err)) return;
        handleFirestoreError(
          err,
          OperationType.LIST,
          `users/${firebaseUser.uid}/notifications`
        );
      }
    );

    const bookmarksRef = collection(
      db,
      'users',
      firebaseUser.uid,
      'bookmarks'
    );
    const unsubBookmarks = onSnapshot(
      bookmarksRef,
      (snapshot) => {
        setBookmarkedPostIds(snapshot.docs.map((d) => d.id));
      },
      (err) => {
        if (isTransientFirestoreError(err)) return;
        handleFirestoreError(
          err,
          OperationType.LIST,
          `users/${firebaseUser.uid}/bookmarks`
        );
      }
    );

    const usersQuery = query(
      collection(db, 'users'),
      where('onboardingCompleted', '==', true)
    );
    const unsubCommunityUsers = onSnapshot(
      usersQuery,
      (snapshot) => {
        const remoteMembers: UserProfile[] = snapshot.docs
          .map((docSnap): UserProfile => {
            const d = docSnap.data();
            return {
              uid: d.uid || docSnap.id,
              displayName: d.displayName || 'Looma Member',
              handle: d.handle || 'looma_member',
              bio: d.bio || '',
              avatarUrl: normalizeAssetUrl(d.avatarUrl || ''),
              location: d.location || '',
              interests: Array.isArray(d.interests) ? d.interests : [],
              followersCount: Number(d.followersCount || 0),
              followingCount: Number(d.followingCount || 0),
              isVerified: Boolean(d.isVerified),
              onboardingCompleted: Boolean(d.onboardingCompleted),
              accountType: d.accountType === 'business' ? 'business' : 'personal',
              businessCategory:
                typeof d.businessCategory === 'string'
                  ? d.businessCategory.trim().slice(0, 60)
                  : '',
              businessWebsiteUrl: sanitizeSafeHttpUrl(
                typeof d.businessWebsiteUrl === 'string' ? d.businessWebsiteUrl : '',
                200
              ),
              createdAtMs: timestampToMs(d.createdAt),
              updatedAtMs: timestampToMs(d.updatedAt),
            };
          })
          .filter(
            (u) => u.uid !== firebaseUser.uid && !isDemoUserId(u.uid)
          );
        setCommunityUsers(remoteMembers);
      },
      (err) => {
        if (isTransientFirestoreError(err)) return;
        handleFirestoreError(err, OperationType.LIST, 'users');
      }
    );

    const storiesQuery = query(
      collection(db, 'stories'),
      where('expiresAtMs', '>', 0)
    );
    const unsubStories = onSnapshot(
      storiesQuery,
      (snapshot) => {
        const mapped: StoryItem[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const isBusiness = d.authorType === 'business' || Boolean(d.businessProfileId);
          return {
            id: d.id || docSnap.id,
            authorId: d.authorId,
            authorType: isBusiness ? 'business' : 'personal',
            ...(d.businessProfileId ? { businessProfileId: String(d.businessProfileId) } : {}),
            ...(d.actorUid ? { actorUid: String(d.actorUid) } : {}),
            authorName: d.authorName,
            authorHandle: d.authorHandle,
            authorAvatar: d.authorAvatar,
            authorVerified: Boolean(d.authorVerified),
            imageUrl: d.imageUrl || '',
            caption: d.caption || '',
            createdAtMs: timestampToMs(d.createdAt),
            expiresAtMs: Number(d.expiresAtMs || 0),
          };
        });
        const filtered = stripDemoStories(mapped);
        setRemoteStories(filtered.sort((a, b) => a.createdAtMs - b.createdAtMs));
      },
      (err) => {
        if (isTransientFirestoreError(err)) return;
        handleFirestoreError(err, OperationType.LIST, 'stories');
      }
    );

    const followingRef = query(
      collection(db, 'users', firebaseUser.uid, 'following'),
      where('followerId', '==', firebaseUser.uid)
    );
    const unsubFollowing = onSnapshot(
      followingRef,
      (snapshot) => {
        const remoteIds = snapshot.docs
          .map((d) => d.id)
          .filter((id) => Boolean(id) && id !== firebaseUser.uid);
        if (remoteIds.length > 0) {
          hasRemoteFollowingRef.current = true;
          setFollowedUserIds(remoteIds);
          writeStorage(STORAGE_KEYS.FOLLOWED_IDS, remoteIds);
        } else if (hasRemoteFollowingRef.current) {
          setFollowedUserIds([]);
          writeStorage(STORAGE_KEYS.FOLLOWED_IDS, []);
        }
      },
      (err) => {
        if (isTransientFirestoreError(err)) return;
        handleFirestoreError(
          err,
          OperationType.LIST,
          `users/${firebaseUser.uid}/following`
        );
      }
    );

    const followersRef = query(
      collection(db, 'users', firebaseUser.uid, 'followers'),
      where('targetUid', '==', firebaseUser.uid)
    );
    const unsubFollowers = onSnapshot(
      followersRef,
      (snapshot) => {
        const remoteFollowerIds = snapshot.docs
          .map((d) => d.id)
          .filter((id) => Boolean(id) && id !== firebaseUser.uid);
        if (remoteFollowerIds.length > 0) {
          setFollowerUserIds((prev) => {
            const merged = Array.from(
              new Set([...remoteFollowerIds, ...prev])
            ).filter((id) => id !== firebaseUser.uid);
            writeStorage(STORAGE_KEYS.FOLLOWER_IDS, merged);
            return merged;
          });
        }
      },
      (err) => {
        if (isTransientFirestoreError(err)) return;
        handleFirestoreError(
          err,
          OperationType.LIST,
          `users/${firebaseUser.uid}/followers`
        );
      }
    );

    const presenceQuery = query(
      collection(db, 'presence'),
      where('online', '==', true)
    );
    const unsubPresence = onSnapshot(
      presenceQuery,
      (snapshot) => {
        const now = Date.now();
        const activeIds = snapshot.docs
          .map((d) => d.data())
          .filter(
            (d) =>
              Boolean(d.online) &&
              now - Number(d.lastSeenAtMs || 0) < 180_000
          )
          .map((d) => String(d.uid))
          .filter(Boolean);
        setRemoteOnlineIds(activeIds);
      },
      (err) => {
        if (isTransientFirestoreError(err)) return;
        handleFirestoreError(err, OperationType.LIST, 'presence');
      }
    );

    const callsQuery = query(
      collection(db, 'calls'),
      where('memberIds', 'array-contains', firebaseUser.uid)
    );
    const unsubCalls = onSnapshot(
      callsQuery,
      (snapshot) => {
        const now = Date.now();
        let nextInvite: IncomingCallInvite | null = null;
        for (const docSnap of snapshot.docs) {
          const d = docSnap.data();
          const callId = d.id || docSnap.id;
          const status = String(d.status || '');
          const createdAtMs = timestampToMs(d.createdAt);
          if (status === 'ended') {
            if (callSessionRef.current?.callId === callId) {
              setCallSession(null);
            }
            continue;
          }
          if (status === 'active' && callSessionRef.current?.callId === callId) {
            setCallSession((prev) =>
              reconcileCallSessionWithRemoteStatus(prev, callId, status)
            );
            continue;
          }
          if (
            status === 'ringing' &&
            d.callerId !== firebaseUser.uid &&
            !declinedCallIdsRef.current.has(callId) &&
            callSessionRef.current?.callId !== callId &&
            now - createdAtMs < 120_000
          ) {
            nextInvite = {
              callId,
              chatId: String(d.chatId || ''),
              title: String(d.title || 'Incoming Call'),
              callerId: String(d.callerId || ''),
              callerName: String(d.callerName || 'Looma Member'),
              callerAvatar: normalizeAssetUrl(String(d.callerAvatar || '')),
              isAudioOnly: Boolean(d.isAudioOnly),
              memberIds: Array.isArray(d.memberIds) ? d.memberIds : [],
              createdAtMs,
            };
          }
        }
        setIncomingCallInvite(nextInvite);
      },
      (err) => {
        if (isTransientFirestoreError(err)) return;
      }
    );

    const syncOwnPresence = () => {
      setDoc(doc(db, 'presence', firebaseUser.uid), {
        uid: firebaseUser.uid,
        online: true,
        lastSeenAtMs: Date.now(),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    };
    syncOwnPresence();
    const presenceInterval = window.setInterval(syncOwnPresence, 45_000);

    const hashtagsQuery = query(
      collection(db, 'hashtags'),
      where('tag', '!=', '')
    );
    const unsubHashtags = onSnapshot(
      hashtagsQuery,
      (snapshot) => {
        const remoteTags = snapshot.docs
          .map((d) => String(d.data().tag || d.id || ''))
          .filter(Boolean);
        if (remoteTags.length > 0) {
          setSavedHashtags((prev) => {
            const next = mergeSavedHashtags(prev, remoteTags);
            writeStorage(STORAGE_KEYS.HASHTAGS, next);
            return next;
          });
        }
      },
      (err) => {
        if (isTransientFirestoreError(err)) return;
      }
    );

    const categoriesQuery = query(
      collection(db, 'categories'),
      where('name', '!=', '')
    );
    const unsubCategories = onSnapshot(
      categoriesQuery,
      (snapshot) => {
        const names = snapshot.docs
          .map((d) => String(d.data().name || '').trim())
          .filter(Boolean);
        setCustomCategoryNames(names);
        writeStorage(ADMIN_SYNC_STORAGE_KEYS.CATEGORIES, names);
      },
      () => {}
    );

    const unsubHiddenPosts = onSnapshot(
      doc(db, 'adminConfig', 'hiddenPosts'),
      (snap) => {
        if (!snap.exists()) {
          setHiddenPostIds([]);
          return;
        }
        const data = snap.data() as { hiddenPostIds?: unknown };
        setHiddenPostIds(
          Array.isArray(data.hiddenPostIds)
            ? data.hiddenPostIds.filter((id): id is string => typeof id === 'string')
            : []
        );
      },
      () => {}
    );

    const unsubUserModeration = onSnapshot(
      doc(db, 'userModeration', firebaseUser.uid),
      (snap) => {
        if (!snap.exists()) {
          setMemberModeration(null);
          return;
        }
        const raw = snap.data() as Record<string, unknown>;
        setMemberModeration({
          uid: String(raw.uid || firebaseUser.uid),
          status:
            raw.status === 'suspended'
              ? 'suspended'
              : raw.status === 'restricted'
                ? 'restricted'
                : 'active',
          reason: String(raw.reason || ''),
          updatedBy: String(raw.updatedBy || ''),
          updatedAtMs: timestampToMs(raw.updatedAtMs ?? raw.updatedAt),
        });
      },
      () => {}
    );

    const unsubAnnouncements = onSnapshot(
      query(collection(db, 'announcements'), where('active', '==', true)),
      (snapshot) => {
        const mapped: PlatformAnnouncement[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          return {
            id: String(d.id || docSnap.id),
            title: String(d.title || ''),
            body: String(d.body || ''),
            severity:
              d.severity === 'maintenance'
                ? 'maintenance'
                : d.severity === 'warning'
                  ? 'warning'
                  : 'info',
            audience:
              d.audience === 'admins'
                ? 'admins'
                : d.audience === 'verified'
                  ? 'verified'
                  : 'all',
            active: Boolean(d.active),
            authorUid: String(d.authorUid || ''),
            authorName: String(d.authorName || 'Looma Staff'),
            createdAtMs: timestampToMs(d.createdAtMs ?? d.createdAt),
            updatedAtMs: timestampToMs(d.updatedAtMs ?? d.updatedAt),
          };
        });
        setAnnouncements(mapped);
      },
      () => {}
    );

    const unsubReports = onSnapshot(
      query(collection(db, 'reports'), where('reporterUid', '==', firebaseUser.uid)),
      (snapshot) => {
        const mapped: ContentReport[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          return {
            ...(d as unknown as Omit<ContentReport, 'id'>),
            id: String(d.id || docSnap.id),
            createdAtMs: timestampToMs(d.createdAtMs ?? d.createdAt),
            updatedAtMs: timestampToMs(d.updatedAtMs ?? d.updatedAt),
          };
        });
        setUserReports(mapped.sort((a, b) => b.createdAtMs - a.createdAtMs));
      },
      () => {}
    );

    const unsubAppeals = onSnapshot(
      query(collection(db, 'appeals'), where('appellantUid', '==', firebaseUser.uid)),
      (snapshot) => {
        const mapped: ModerationAppeal[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          return {
            ...(d as unknown as Omit<ModerationAppeal, 'id'>),
            id: String(d.id || docSnap.id),
            createdAtMs: timestampToMs(d.createdAtMs ?? d.createdAt),
            updatedAtMs: timestampToMs(d.updatedAtMs ?? d.updatedAt),
          };
        });
        setUserAppeals(mapped.sort((a, b) => b.createdAtMs - a.createdAtMs));
      },
      () => {}
    );

    const unsubVerify = onSnapshot(
      query(
        collection(db, 'verificationRequests'),
        where('uid', '==', firebaseUser.uid)
      ),
      (snapshot) => {
        const list: VerificationRequest[] = [];
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          const statusRaw = String(d.status || 'pending');
          const mappedStatus =
            statusRaw === 'under_review' ||
            statusRaw === 'approved' ||
            statusRaw === 'rejected' ||
            statusRaw === 'more_info_required'
              ? statusRaw
              : 'pending';
          list.push({
            id: String(d.id || docSnap.id),
            uid: String(d.uid || ''),
            targetType: d.targetType === 'business' ? 'business' : 'personal',
            ...(typeof d.businessProfileId === 'string' && d.businessProfileId
              ? { businessProfileId: d.businessProfileId }
              : {}),
            displayName: String(d.displayName || ''),
            handle: String(d.handle || ''),
            avatarUrl: String(d.avatarUrl || ''),
            reason: String(d.reason || ''),
            links: Array.isArray(d.links)
              ? d.links.filter((l): l is string => typeof l === 'string')
              : [],
            ...(Array.isArray(d.documentUrls)
              ? {
                  documentUrls: d.documentUrls.filter(
                    (l): l is string => typeof l === 'string'
                  ),
                }
              : {}),
            status: mappedStatus,
            reviewerUid: typeof d.reviewerUid === 'string' ? d.reviewerUid : '',
            reviewerNote: typeof d.reviewerNote === 'string' ? d.reviewerNote : '',
            createdAtMs: timestampToMs(d.createdAt),
            updatedAtMs: timestampToMs(d.updatedAt),
          });
        });
        const sorted = sortVerificationRequests(list);
        setRawVerificationRequests(sorted);
        writeStorage(STORAGE_KEYS.VERIFICATION_REQUESTS, sorted);
      },
      (err) => {
        if (isTransientFirestoreError(err)) return;
        handleFirestoreError(
          err,
          OperationType.LIST,
          'verificationRequests'
        );
      }
    );

    return () => {
      window.clearInterval(presenceInterval);
      unsubOwnProfile();
      unsubPosts();
      unsubChats();
      unsubNotifs();
      unsubBookmarks();
      unsubCommunityUsers();
      unsubStories();
      unsubFollowing();
      unsubFollowers();
      unsubPresence();
      unsubCalls();
      unsubHashtags();
      unsubCategories();
      unsubHiddenPosts();
      unsubUserModeration();
      unsubAnnouncements();
      unsubReports();
      unsubAppeals();
      unsubVerify();
    };
  }, [authReady, firebaseUser]);

  // Subscribe to all active Business Profiles so live identity overlays stay fresh across feeds, comments, and search
  useEffect(() => {
    if (autostart && !firebaseUser) {
      setAllActiveBusinesses(getAutostartSeedBusinesses(profileRef.current));
      return;
    }
    const unsubBusinesses = subscribeAllActiveBusinessProfiles((list) => {
      setAllActiveBusinesses(list);
    });
    return () => {
      unsubBusinesses();
    };
  }, [autostart, firebaseUser]);

  // Public adminConfig subscriptions (readable before sign-in per firestore.rules)
  useEffect(() => {
    const unsubFlags = onSnapshot(
      doc(db, 'adminConfig', 'featureFlags'),
      (snap) => {
        if (!snap.exists()) return;
        const raw = snap.data() as Record<string, unknown>;
        setFeatureFlags((prev) => ({
          ...DEFAULT_FEATURE_FLAGS,
          ...prev,
          ...(raw as Partial<AdminFeatureFlags>),
          updatedAtMs: timestampToMs(raw.updatedAtMs ?? raw.updatedAt),
        }));
      },
      () => {}
    );

    const unsubGuidelines = onSnapshot(
      doc(db, 'adminConfig', 'guidelines'),
      (snap) => {
        if (!snap.exists()) return;
        const raw = snap.data() as Record<string, unknown>;
        setGuidelines((prev) => ({
          ...DEFAULT_COMMUNITY_GUIDELINES,
          ...prev,
          ...(raw as Partial<CommunityGuidelinesConfig>),
          updatedAtMs: timestampToMs(raw.updatedAtMs ?? raw.updatedAt),
        }));
      },
      () => {}
    );

    const unsubTerms = onSnapshot(
      doc(db, 'adminConfig', 'terms'),
      (snap) => {
        if (!snap.exists()) return;
        const raw = snap.data() as Record<string, unknown>;
        setTermsConfig((prev) => ({
          ...DEFAULT_TERMS_CONFIG,
          ...prev,
          ...(raw as Partial<LegalPolicyConfig>),
          updatedAtMs: timestampToMs(raw.updatedAtMs ?? raw.updatedAt),
        }));
      },
      () => {}
    );

    const unsubPrivacy = onSnapshot(
      doc(db, 'adminConfig', 'privacy'),
      (snap) => {
        if (!snap.exists()) return;
        const raw = snap.data() as Record<string, unknown>;
        setPrivacyConfig((prev) => ({
          ...DEFAULT_PRIVACY_CONFIG,
          ...prev,
          ...(raw as Partial<LegalPolicyConfig>),
          updatedAtMs: timestampToMs(raw.updatedAtMs ?? raw.updatedAt),
        }));
      },
      () => {}
    );

    return () => {
      unsubFlags();
      unsubGuidelines();
      unsubTerms();
      unsubPrivacy();
    };
  }, []);

  // Keep autostart / local governance state synchronized via shared localStorage keys
  useEffect(() => {
    if (firebaseUser) return;
    const syncLocalGovernance = () => {
      const savedFlags = readStorage<Partial<AdminFeatureFlags> | null>(
        ADMIN_SYNC_STORAGE_KEYS.FEATURE_FLAGS,
        null
      );
      if (savedFlags) {
        setFeatureFlags({ ...DEFAULT_FEATURE_FLAGS, ...savedFlags });
      }
      const savedHidden = readStorage<string[] | null>(
        ADMIN_SYNC_STORAGE_KEYS.HIDDEN_POSTS,
        null
      );
      if (Array.isArray(savedHidden)) {
        setHiddenPostIds(savedHidden);
      }
      const savedGuidelines = readStorage<Partial<CommunityGuidelinesConfig> | null>(
        ADMIN_SYNC_STORAGE_KEYS.GUIDELINES,
        null
      );
      if (savedGuidelines) {
        setGuidelines({ ...DEFAULT_COMMUNITY_GUIDELINES, ...savedGuidelines });
      }
      const savedTerms = readStorage<Partial<LegalPolicyConfig> | null>(
        ADMIN_SYNC_STORAGE_KEYS.TERMS,
        null
      );
      if (savedTerms) {
        setTermsConfig({ ...DEFAULT_TERMS_CONFIG, ...savedTerms });
      }
      const savedPrivacy = readStorage<Partial<LegalPolicyConfig> | null>(
        ADMIN_SYNC_STORAGE_KEYS.PRIVACY,
        null
      );
      if (savedPrivacy) {
        setPrivacyConfig({ ...DEFAULT_PRIVACY_CONFIG, ...savedPrivacy });
      }
      const savedAnnouncements = readStorage<PlatformAnnouncement[] | null>(
        ADMIN_SYNC_STORAGE_KEYS.ANNOUNCEMENTS,
        null
      );
      if (Array.isArray(savedAnnouncements)) {
        setAnnouncements(savedAnnouncements);
      }
      const modMap = readStorage<Record<string, MemberModerationRecord> | null>(
        ADMIN_SYNC_STORAGE_KEYS.USER_MODERATION,
        null
      );
      if (modMap) {
        setMemberModeration(modMap[profileRef.current.uid] || null);
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (
        !event.key ||
        Object.values(ADMIN_SYNC_STORAGE_KEYS).includes(event.key)
      ) {
        syncLocalGovernance();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [firebaseUser]);

  // Hydrate individual chat participant profiles that may not be in communityUsers yet
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const knownIds = new Set(allKnownChatUsers.map((u) => u.uid));
    const missingIds = new Set<string>();
    for (const thread of rawThreads) {
      for (const uid of thread.memberIds) {
        if (
          uid &&
          uid !== firebaseUser.uid &&
          uid !== profile.uid &&
          !knownIds.has(uid) &&
          !attemptedChatUserFetchRef.current.has(uid) &&
          !isDemoUserId(uid)
        ) {
          missingIds.add(uid);
        }
      }
    }
    if (missingIds.size === 0) return;

    let cancelled = false;
    for (const uid of missingIds) {
      attemptedChatUserFetchRef.current.add(uid);
    }

    Promise.all(
      Array.from(missingIds).map(async (uid) => {
        try {
          const snap = await readDocResilient(doc(db, 'users', uid));
          if (cancelled || !snap || !snap.exists()) return;
          const d = snap.data();
          const hydrated: UserProfile = {
            uid: d.uid || snap.id,
            displayName: d.displayName || 'Looma Member',
            handle: d.handle || sanitizeHandle(uid),
            bio: d.bio || '',
            avatarUrl: normalizeAssetUrl(d.avatarUrl || ''),
            location: d.location || '',
            interests: Array.isArray(d.interests) ? d.interests : [],
            followersCount: Number(d.followersCount || 0),
            followingCount: Number(d.followingCount || 0),
            isVerified: Boolean(d.isVerified),
            onboardingCompleted: Boolean(d.onboardingCompleted),
            accountType: d.accountType === 'business' ? 'business' : 'personal',
            businessCategory:
              typeof d.businessCategory === 'string'
                ? d.businessCategory.trim().slice(0, 60)
                : '',
            businessWebsiteUrl: sanitizeSafeHttpUrl(
              typeof d.businessWebsiteUrl === 'string' ? d.businessWebsiteUrl : '',
              200
            ),
            createdAtMs: timestampToMs(d.createdAt),
            updatedAtMs: timestampToMs(d.updatedAt),
          };
          setFetchedChatUsers((prev) => ({ ...prev, [hydrated.uid]: hydrated }));
        } catch {
          // Allow future retry on transient read failures
          attemptedChatUserFetchRef.current.delete(uid);
        }
      })
    );

    return () => {
      cancelled = true;
    };
  }, [allKnownChatUsers, authReady, firebaseUser, profile.uid, rawThreads]);

  // Hydrate likes & comments for Firestore remote posts on load/reload
  useEffect(() => {
    if (!authReady || !firebaseUser) {
      hydratedRemotePostIdsRef.current.clear();
      return;
    }
    const unhydrated = remotePosts.filter(
      (p) => !hydratedRemotePostIdsRef.current.has(p.id)
    );
    if (unhydrated.length === 0) return;

    let cancelled = false;
    Promise.all(
      unhydrated.map(async (post) => {
        hydratedRemotePostIdsRef.current.add(post.id);
        try {
          const [likeSnap, commentsSnap] = await Promise.all([
            getDoc(doc(db, 'posts', post.id, 'likes', firebaseUser.uid)),
            getDocs(
              query(
                collection(db, 'posts', post.id, 'comments'),
                where('postId', '==', post.id)
              )
            ),
          ]);
          if (cancelled) return;
          if (likeSnap.exists()) {
            setLikedPostIds((prev) =>
              prev.includes(post.id) ? prev : [...prev, post.id]
            );
          }
          const loadedComments: PostComment[] = commentsSnap.docs
            .map((docSnap) => {
              const d = docSnap.data();
              const isOwnVerified = Boolean(
                d.authorId === profile.uid && profile.isVerified
              );
              return {
                id: String(d.id || docSnap.id),
                postId: String(d.postId || post.id),
                ...(typeof d.parentCommentId === 'string' && d.parentCommentId
                  ? { parentCommentId: d.parentCommentId }
                  : {}),
                authorId: String(d.authorId || ''),
                ...(d.authorType === 'business' ? { authorType: 'business' as const } : { authorType: 'personal' as const }),
                ...(typeof d.businessProfileId === 'string' && d.businessProfileId
                  ? { businessProfileId: d.businessProfileId }
                  : {}),
                ...(typeof d.actorUid === 'string' && d.actorUid
                  ? { actorUid: d.actorUid }
                  : {}),
                authorName: String(d.authorName || ''),
                authorHandle: String(d.authorHandle || ''),
                authorAvatar: String(d.authorAvatar || ''),
                authorVerified: Boolean(d.authorVerified || isOwnVerified),
                text: String(d.text || ''),
                likesCount: Number(d.likesCount || 0),
                edited: Boolean(d.edited),
                createdAtMs: timestampToMs(d.createdAt),
                ...(d.updatedAt ? { updatedAtMs: timestampToMs(d.updatedAt) } : {}),
              };
            })
            .sort((a, b) => a.createdAtMs - b.createdAtMs);
          if (loadedComments.length > 0) {
            setCommentsByPost((prev) => ({
              ...prev,
              [post.id]: loadedComments,
            }));
          }
        } catch {
          // Allow future retry if transient
          hydratedRemotePostIdsRef.current.delete(post.id);
        }
      })
    );

    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, remotePosts]);

  const posts: Post[] = useMemo(() => {
    const raw = firebaseUser ? remotePosts : localPosts;
    const hiddenSet = new Set(hiddenPostIds);
    return raw
      .filter((p) => !hiddenSet.has(p.id))
      .map((p) =>
        resolvePostIdentity(
          enrichPostWithVerifiedAuthor(p, communityUsers, profile),
          identityMaps
        )
      );
  }, [communityUsers, firebaseUser, hiddenPostIds, identityMaps, localPosts, profile, remotePosts]);

  const commentsByPost: Record<string, PostComment[]> = useMemo(() => {
    const enriched: Record<string, PostComment[]> = {};
    for (const [postId, list] of Object.entries(rawCommentsByPost)) {
      enriched[postId] = list.map((c) =>
        resolveCommentIdentity(
          enrichCommentWithVerifiedAuthor(c, communityUsers, profile),
          identityMaps
        )
      );
    }
    return enriched;
  }, [communityUsers, identityMaps, profile, rawCommentsByPost]);

  const nowMs = Date.now();
  const stories: StoryItem[] = (firebaseUser ? remoteStories : localStories).filter(
    (s) => s.expiresAtMs > nowMs
  );

  const isAuthorized = isAuthorizedSession(
    Boolean(firebaseUser),
    Boolean(firebaseUser?.emailVerified),
    autostart
  );

  const requireAuthorized = useCallback(() => {
    if (!isAuthorized) {
      throw new Error('Unauthorized: Sign in with a verified Google account.');
    }
  }, [isAuthorized]);

  const requireModerationAllowed = useCallback(
    (action: ModerationActionKind) => {
      const check = shouldBlockActionByModeration(memberModeration?.status, action);
      if (check.blocked) {
        throw new Error(check.reason || 'This action is restricted by moderation.');
      }
    },
    [memberModeration?.status]
  );

  const recordLegalConsent = useCallback(
    (authMethod: 'email' | 'google' | 'apple') => {
      const record = createTermsConsentRecord(authMethod, Date.now(), TERMS_VERSION);
      pendingConsentRef.current = record;
      writeStorage(STORAGE_KEYS.TERMS_CONSENT, record);
      setPrivateSettings((prev) => ({
        ...prev,
        termsAcceptedVersion: record.version,
        termsAcceptedAtMs: record.acceptedAtMs,
      }));
    },
    []
  );

  const loginWithGoogle = useCallback(
    async (options?: { isSignup?: boolean; consent?: AccountConsentState }) => {
      if (options?.isSignup) {
        const check = validateAccountCreationConsent({
          mode: 'signup',
          authMethod: 'google',
          consent: options.consent || { termsAccepted: false, privacyAccepted: false },
        });
        if (!check.allowed) {
          const errMsg = check.error || 'Please accept the Terms & Conditions before creating your account.';
          setAuthError(errMsg);
          throw new Error(errMsg);
        }
        recordLegalConsent('google');
      } else if (options?.consent?.termsAccepted && options?.consent?.privacyAccepted) {
        recordLegalConsent('google');
      }

      setAuthError(null);
      setAuthLoading(true);
      try {
        await signInWithGoogle();
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Google sign-in popup was closed or blocked.';
        setAuthError(msg);
      } finally {
        setAuthLoading(false);
      }
    },
    [recordLegalConsent]
  );

  const loginWithApple = useCallback(
    async (options?: { isSignup?: boolean; consent?: AccountConsentState }) => {
      if (options?.isSignup) {
        const check = validateAccountCreationConsent({
          mode: 'signup',
          authMethod: 'apple',
          consent: options.consent || { termsAccepted: false, privacyAccepted: false },
        });
        if (!check.allowed) {
          const errMsg = check.error || 'Please accept the Terms & Conditions before creating your account.';
          setAuthError(errMsg);
          throw new Error(errMsg);
        }
        recordLegalConsent('apple');
      } else if (options?.consent?.termsAccepted && options?.consent?.privacyAccepted) {
        recordLegalConsent('apple');
      }

      setAuthError(null);
      setAuthLoading(true);
      try {
        await signInWithApple();
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Apple sign-in popup was closed or blocked.';
        setAuthError(msg);
      } finally {
        setAuthLoading(false);
      }
    },
    [recordLegalConsent]
  );

  const loginWithEmail = useCallback(async (email: string, pass: string) => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithEmail(email, pass);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Invalid email or password.';
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signupWithEmail = useCallback(
    async (
      email: string,
      pass: string,
      name: string,
      consent?: AccountConsentState
    ) => {
      const check = validateAccountCreationConsent({
        mode: 'signup',
        authMethod: 'email',
        consent: consent || { termsAccepted: false, privacyAccepted: false },
      });
      if (!check.allowed) {
        const errMsg =
          check.error ||
          'Please accept the Terms & Conditions and Privacy Policy before creating your account.';
        setAuthError(errMsg);
        throw new Error(errMsg);
      }
      recordLegalConsent('email');

      setAuthError(null);
      setAuthLoading(true);
      try {
        await signUpWithEmail(email, pass, name);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Could not create account.';
        setAuthError(msg);
      } finally {
        setAuthLoading(false);
      }
    },
    [recordLegalConsent]
  );

  const resendEmailVerificationLink = useCallback(async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await resendVerificationEmail();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to send verification email.'
      );
      throw err;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const sendPasswordResetLink = useCallback(async (rawEmail: string) => {
    const check = validatePasswordResetEmail(rawEmail);
    if (!check.valid || !check.email) {
      throw new Error(check.error || 'Enter a valid email address.');
    }
    setAuthError(null);
    setAuthLoading(true);
    try {
      await sendPasswordReset(check.email);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to send password reset email.';
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refreshVerificationStatus = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const updated = await reloadCurrentUser();
      if (updated && updated.emailVerified) {
        await updated.getIdToken(true);
        await hydrateVerifiedUser(updated);
        return true;
      }
      setAuthError('Email is still unverified. Open the link we sent to your inbox, then try again.');
      return false;
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to refresh verification status.'
      );
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, [hydrateVerifiedUser]);

  const logout = useCallback(async () => {
    if (firebaseUser) {
      await setDoc(doc(db, 'presence', firebaseUser.uid), {
        uid: firebaseUser.uid,
        online: false,
        lastSeenAtMs: Date.now(),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      await signOutAccount();
    }
    setIsAuthenticated(false);
    setAuthError(null);
    setIncomingCallInvite(null);
    setCallSession(null);
    setRawThreads([]);
    setMessagesByChat({});
    setFetchedChatUsers({});
    attemptedChatUserFetchRef.current.clear();
    writeStorage(STORAGE_KEYS.SESSION_ACTIVE, false);
    const resetProfile = createInitialMemberProfile({
      onboardingCompleted: false,
    });
    setProfile(resetProfile);
    setPrivateSettings((prev) => ({
      ...prev,
      uid: resetProfile.uid,
      email: '',
    }));
  }, [firebaseUser]);

  const deleteAccount = useCallback(async () => {
    requireAuthorized();
    if (firebaseUser) {
      const uid = firebaseUser.uid;
      const userRef = doc(db, 'users', uid);
      const settingsRef = doc(db, 'users', uid, 'private', 'settings');
      const presenceRef = doc(db, 'presence', uid);
      let savedUserDoc: DocumentData | null = null;
      let savedSettingsDoc: DocumentData | null = null;

      try {
        const [uSnap, sSnap] = await Promise.all([
          getDoc(userRef).catch(() => null),
          getDoc(settingsRef).catch(() => null),
        ]);
        if (uSnap?.exists()) savedUserDoc = uSnap.data();
        if (sSnap?.exists()) savedSettingsDoc = sSnap.data();

        await Promise.all([
          deleteDoc(presenceRef).catch(() => {}),
          deleteDoc(settingsRef).catch(() => {}),
          deleteDoc(userRef).catch(() => {}),
        ]);

        await deleteCurrentAuthUser();
      } catch (err) {
        if (savedUserDoc) {
          await setDoc(userRef, savedUserDoc).catch(() => {});
        }
        if (savedSettingsDoc) {
          await setDoc(settingsRef, savedSettingsDoc).catch(() => {});
        }
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('requires-recent-login')) {
          throw new Error(
            'For security, please sign out and sign back in before deleting your account.'
          );
        }
        throw err instanceof Error
          ? err
          : new Error('Unable to delete Firebase account.');
      }
    }
    try {
      for (const key of Object.values(STORAGE_KEYS)) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage cleanup error
    }
    setIsAuthenticated(false);
    setAuthError(null);
    setIncomingCallInvite(null);
    setCallSession(null);
    setLocalPosts([]);
    setLocalStories([]);
    setRawThreads([]);
    setMessagesByChat({});
    setFetchedChatUsers({});
    attemptedChatUserFetchRef.current.clear();
    setRawNotifications([]);
    const resetProfile = createInitialMemberProfile({
      onboardingCompleted: false,
    });
    setProfile(resetProfile);
  }, [firebaseUser, requireAuthorized]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      setPrivateSettings((s) => ({ ...s, themePreference: next }));
      if (firebaseUser) {
        updateDoc(doc(db, 'users', firebaseUser.uid, 'private', 'settings'), {
          themePreference: next,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      return next;
    });
  }, [firebaseUser]);

  const setThemeExplicit = useCallback(
    (next: ThemeMode) => {
      setTheme(next);
      setPrivateSettings((s) => ({ ...s, themePreference: next }));
      if (firebaseUser) {
        updateDoc(doc(db, 'users', firebaseUser.uid, 'private', 'settings'), {
          themePreference: next,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    [firebaseUser]
  );

  const enablePushNotifications = useCallback(async () => {
    const perm = await requestPushPermission();
    setPushPermission(perm);
    const enabled = perm === 'granted' || perm === 'unsupported' || perm === 'default';
    setPushEnabled(enabled);
    setPrivateSettings((s) => ({ ...s, pushEnabled: enabled }));
    if (firebaseUser) {
      updateDoc(doc(db, 'users', firebaseUser.uid, 'private', 'settings'), {
        pushEnabled: enabled,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    showToast({
      id: makeSafeId('push_test'),
      recipientId: profile.uid,
      actorId: profile.uid,
      actorName: 'Looma',
      actorAvatar: profile.avatarUrl,
      type: 'system',
      title: 'Browser Push Enabled',
      body: 'You will now receive real-time notifications and activity alerts.',
      targetPostId: '',
      read: false,
      createdAtMs: Date.now(),
    });
    return perm;
  }, [firebaseUser, profile, showToast]);

  const triggerNotification = useCallback(
    async (
      partial: Omit<AppNotification, 'id' | 'recipientId' | 'createdAtMs' | 'read'>
    ) => {
      const notifId = makeSafeId('notif');
      const now = Date.now();
      const newNotif: AppNotification = {
        ...partial,
        id: notifId,
        recipientId: profile.uid,
        read: false,
        createdAtMs: now,
      };
      setRawNotifications((prev) => [newNotif, ...prev]);
      showToast(newNotif);
      broadcastRef.current?.postMessage({
        type: 'notif:new',
        notification: newNotif,
      });

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/notifications/${notifId}`;
        try {
          await setDoc(doc(db, 'users', firebaseUser.uid, 'notifications', notifId), {
            id: notifId,
            recipientId: firebaseUser.uid,
            actorId: firebaseUser.uid,
            actorName: partial.actorName,
            actorAvatar: partial.actorAvatar,
            type: partial.type,
            title: partial.title,
            body: partial.body,
            targetPostId: partial.targetPostId,
            read: false,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [firebaseUser, profile.uid, showToast]
  );

  const updateProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      requireAuthorized();
      const previousProfile = profile;
      const next = normalizeProfileUpdateFields(profile, updates);

      setProfile(next);
      writeStorage(STORAGE_KEYS.PROFILE, next);
      setRegisteredAccounts((prev) => {
        const exists = prev.some((acc) => acc.uid === next.uid);
        return exists
          ? prev.map((acc) => (acc.uid === next.uid ? next : acc))
          : [next, ...prev];
      });
      setCommunityUsers((prev) => {
        const exists = prev.some((u) => u.uid === next.uid);
        return exists
          ? prev.map((u) => (u.uid === next.uid ? next : u))
          : [next, ...prev];
      });
      setLocalPosts((prev) =>
        prev.map((p) =>
          p.authorId === next.uid
            ? {
                ...p,
                authorName: next.displayName,
                authorHandle: next.handle,
                authorAvatar: next.avatarUrl,
              }
            : p
        )
      );
      setRemotePosts((prev) =>
        prev.map((p) =>
          p.authorId === next.uid
            ? {
                ...p,
                authorName: next.displayName,
                authorHandle: next.handle,
                authorAvatar: next.avatarUrl,
              }
            : p
        )
      );
      setLocalStories((prev) =>
        prev.map((s) =>
          s.authorId === next.uid
            ? {
                ...s,
                authorName: next.displayName,
                authorHandle: next.handle,
                authorAvatar: next.avatarUrl,
              }
            : s
        )
      );
      setRemoteStories((prev) =>
        prev.map((s) =>
          s.authorId === next.uid
            ? {
                ...s,
                authorName: next.displayName,
                authorHandle: next.handle,
                authorAvatar: next.avatarUrl,
              }
            : s
        )
      );
      setCommentsByPost((prev) => {
        let changed = false;
        const nextMap: Record<string, PostComment[]> = {};
        for (const [postId, list] of Object.entries(prev)) {
          const updatedList = list.map((c) => {
            if (c.authorId !== next.uid) return c;
            changed = true;
            return {
              ...c,
              authorName: next.displayName,
              authorHandle: next.handle,
              authorAvatar: next.avatarUrl,
            };
          });
          nextMap[postId] = updatedList;
        }
        return changed ? nextMap : prev;
      });
      setRawVerificationRequests((prev) =>
        prev.map((req) =>
          req.uid === next.uid
            ? {
                ...req,
                displayName: next.displayName,
                handle: next.handle,
                avatarUrl: next.avatarUrl,
              }
            : req
        )
      );
      setRawNotifications((prev) =>
        prev.map((notif) =>
          notif.actorId === next.uid
            ? enrichNotificationWithAuthor(notif, [], next)
            : notif
        )
      );
      setMessagesByChat((prev) => {
        let changed = false;
        const updatedChats: Record<string, ChatMessage[]> = {};
        for (const [chatId, list] of Object.entries(prev)) {
          const nextList = list.map((m) => {
            if (m.senderId !== next.uid) return m;
            changed = true;
            return {
              ...m,
              senderName: next.displayName,
              senderAvatar: next.avatarUrl,
            };
          });
          updatedChats[chatId] = nextList;
        }
        return changed ? updatedChats : prev;
      });

      broadcastRef.current?.postMessage({
        type: 'profile:updated',
        profile: next,
      });

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}`;
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        try {
          try {
            await updateDoc(userDocRef, {
              displayName: next.displayName,
              handle: next.handle,
              bio: next.bio,
              avatarUrl: next.avatarUrl,
              location: next.location,
              interests: next.interests,
              onboardingCompleted: next.onboardingCompleted,
              accountType:
                next.accountType === 'business' ? 'business' : 'personal',
              businessCategory: next.businessCategory ?? '',
              businessWebsiteUrl: next.businessWebsiteUrl ?? '',
              updatedAt: serverTimestamp(),
            });
          } catch (updateErr) {
            const code =
              updateErr &&
              typeof updateErr === 'object' &&
              'code' in updateErr
                ? String((updateErr as { code?: unknown }).code).toLowerCase()
                : '';
            if (code === 'not-found' || code.endsWith('/not-found')) {
              await setDoc(userDocRef, {
                uid: firebaseUser.uid,
                displayName: next.displayName,
                handle: next.handle,
                bio: next.bio,
                avatarUrl: next.avatarUrl,
                location: next.location,
                interests: next.interests,
                followersCount: next.followersCount,
                followingCount: next.followingCount,
                isVerified: Boolean(next.isVerified),
                onboardingCompleted: next.onboardingCompleted,
                accountType:
                  next.accountType === 'business' ? 'business' : 'personal',
                businessCategory: next.businessCategory ?? '',
                businessWebsiteUrl: next.businessWebsiteUrl ?? '',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } else {
              throw updateErr;
            }
          }

          void updateAuthUserProfile(next.displayName, next.avatarUrl).catch(
            () => {}
          );

          if (isAllowlistedAdminEmail(firebaseUser.email)) {
            void updateDoc(doc(db, 'admins', firebaseUser.uid), {
              displayName: next.displayName,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        } catch (err) {
          if (!isTransientFirestoreError(err)) {
            setProfile(previousProfile);
            writeStorage(STORAGE_KEYS.PROFILE, previousProfile);
            handleFirestoreError(err, OperationType.UPDATE, path);
          }
        }
      }
    },
    [firebaseUser, profile, requireAuthorized]
  );

  const updatePrivateSettings = useCallback(
    async (updates: Partial<UserPrivateSettings>) => {
      requireAuthorized();
      const next: UserPrivateSettings = {
        ...privateSettings,
        ...updates,
        uid: firebaseUser?.uid || profile.uid,
        email: firebaseUser?.email || privateSettings.email,
        themePreference: updates.themePreference || theme,
      };
      setPrivateSettings(next);
      if (typeof updates.pushEnabled === 'boolean') {
        setPushEnabled(updates.pushEnabled);
      }
      if (updates.themePreference) {
        setTheme(updates.themePreference);
      }

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/private/settings`;
        try {
          await setDoc(doc(db, 'users', firebaseUser.uid, 'private', 'settings'), {
            uid: firebaseUser.uid,
            email: firebaseUser.email || next.email,
            pushEnabled: next.pushEnabled,
            themePreference: next.themePreference,
            notifyLikes: next.notifyLikes,
            notifyComments: next.notifyComments,
            notifyMessages: next.notifyMessages,
            profileVisibility: next.profileVisibility,
            messagePrivacy: next.messagePrivacy,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
    },
    [firebaseUser, privateSettings, profile.uid, theme]
  );

  const restartOnboarding = useCallback(async () => {
    await updateProfile({ onboardingCompleted: false });
  }, [updateProfile]);

  const completeOnboarding = useCallback(
    async (
      data: Partial<
        Pick<
          UserProfile,
          'displayName' | 'handle' | 'bio' | 'location' | 'interests' | 'avatarUrl'
        >
      >
    ) => {
      requireAuthorized();
      await updateProfile({
        ...data,
        onboardingCompleted: true,
      });
      await triggerNotification({
        actorId: profile.uid,
        actorName: 'Looma',
        actorAvatar: profile.avatarUrl,
        type: 'system',
        title: 'Welcome to Looma',
        body: 'Real-time feed, instant chat, and push alerts are active.',
        targetPostId: '',
      });
    },
    [profile.avatarUrl, profile.uid, triggerNotification, updateProfile]
  );

  const saveHashtag = useCallback(
    async (rawTag: string) => {
      const cleanTag = normalizeHashtag(rawTag);
      if (!cleanTag) return;
      const alreadyExists =
        POPULAR_HASHTAGS.includes(cleanTag) || savedHashtags.includes(cleanTag);
      if (alreadyExists) return;

      setSavedHashtags((prev) => {
        const next = mergeSavedHashtags(prev, [cleanTag]);
        writeStorage(STORAGE_KEYS.HASHTAGS, next);
        return next;
      });

      if (firebaseUser) {
        try {
          const ref = doc(db, 'hashtags', cleanTag);
          const snap = await getDoc(ref);
          if (!snap.exists()) {
            await setDoc(ref, {
              tag: cleanTag,
              createdBy: firebaseUser.uid,
              createdAt: serverTimestamp(),
            });
          }
        } catch {
          // Ignore duplicate or offline hashtag writes
        }
      }
    },
    [firebaseUser, savedHashtags]
  );

  const saveHashtagsFromText = useCallback(
    async (text: string) => {
      const extracted = extractHashtags(text);
      if (extracted.length === 0) return;
      const newTags = extracted.filter(
        (tag) => !POPULAR_HASHTAGS.includes(tag) && !savedHashtags.includes(tag)
      );
      if (newTags.length === 0) return;

      setSavedHashtags((prev) => {
        const next = mergeSavedHashtags(prev, newTags);
        writeStorage(STORAGE_KEYS.HASHTAGS, next);
        return next;
      });

      if (firebaseUser) {
        await Promise.all(
          newTags.map(async (tag) => {
            try {
              const ref = doc(db, 'hashtags', tag);
              const snap = await getDoc(ref);
              if (!snap.exists()) {
                await setDoc(ref, {
                  tag,
                  createdBy: firebaseUser.uid,
                  createdAt: serverTimestamp(),
                });
              }
            } catch {
              // Ignore duplicate or offline hashtag writes
            }
          })
        );
      }
    },
    [firebaseUser, savedHashtags]
  );

  const createPost = useCallback(
    async (
      caption: string,
      category: PostCategory,
      imageUrl: string,
      extra?: {
        videoUrl?: string;
        audioUrl?: string;
        linkUrl?: string;
        mediaTitle?: string;
        attachedProductIds?: string[];
        businessAuthor?: {
          id: string;
          slug: string;
          displayName: string;
          logoUrl: string;
          verified: boolean;
        };
      }
    ) => {
      requireAuthorized();
      requireModerationAllowed('post');
      const postId = makeSafeId('post');
      const now = Date.now();
      const videoUrl = extra?.videoUrl || '';
      const audioUrl = extra?.audioUrl || '';
      const linkUrl = extra?.linkUrl || '';
      const mediaTitle = sanitizeMediaTitle(extra?.mediaTitle);
      const attachedProductIds = Array.isArray(extra?.attachedProductIds)
        ? extra.attachedProductIds.filter(Boolean).slice(0, 8)
        : undefined;
      const biz = extra?.businessAuthor;
      const isAuthorAdminVerified = biz
        ? Boolean(biz.verified)
        : Boolean(profile.isVerified);

      const newPost: Post = {
        id: postId,
        authorId: biz ? biz.id : profile.uid,
        authorType: biz ? 'business' : 'personal',
        ...(biz ? { businessProfileId: biz.id, actorUid: profile.uid } : {}),
        ...(attachedProductIds && attachedProductIds.length > 0 ? { attachedProductIds } : {}),
        authorName: biz ? biz.displayName : profile.displayName,
        authorHandle: biz ? biz.slug : profile.handle,
        authorAvatar: biz ? biz.logoUrl : profile.avatarUrl,
        ...(isAuthorAdminVerified ? { authorVerified: true } : {}),
        caption: caption.trim(),
        imageUrl,
        videoUrl,
        audioUrl,
        linkUrl,
        mediaTitle,
        category,
        likesCount: 0,
        commentsCount: 0,
        createdAtMs: now,
        updatedAtMs: now,
      };

      if (firebaseUser) {
        const path = `posts/${postId}`;
        try {
          await setDoc(doc(db, 'posts', postId), {
            id: postId,
            authorId: biz ? biz.id : firebaseUser.uid,
            authorType: biz ? 'business' : 'personal',
            ...(biz ? { businessProfileId: biz.id, actorUid: firebaseUser.uid } : {}),
            ...(attachedProductIds && attachedProductIds.length > 0 ? { attachedProductIds } : {}),
            authorName: newPost.authorName,
            authorHandle: newPost.authorHandle,
            authorAvatar: newPost.authorAvatar,
            ...(isAuthorAdminVerified ? { authorVerified: true } : {}),
            caption: newPost.caption,
            imageUrl: newPost.imageUrl,
            videoUrl: newPost.videoUrl,
            audioUrl: newPost.audioUrl,
            linkUrl: newPost.linkUrl,
            mediaTitle: newPost.mediaTitle,
            category: newPost.category,
            likesCount: 0,
            commentsCount: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setLocalPosts((prev) => [newPost, ...prev]);
        broadcastRef.current?.postMessage({ type: 'post:new', post: newPost });
      }

      void saveHashtagsFromText(newPost.caption);

      if (
        shouldAutoQueuePostReport(
          newPost.caption,
          newPost.linkUrl || extractFirstUrl(newPost.caption) || undefined,
          featureFlags.strictModerationQueue
        )
      ) {
        const autoReportId = makeSafeId('rep_auto');
        const autoReport: ContentReport = {
          id: autoReportId,
          targetType: 'post',
          targetId: postId,
          targetAuthorUid: profile.uid,
          targetSummary:
            newPost.caption.slice(0, 140) || 'External link post queued',
          reporterUid: profile.uid,
          reporterName: profile.displayName,
          category: 'other',
          severity: 'medium',
          reason:
            'Auto-queued by strict moderation policy because the post contains an external link.',
          status: 'open',
          resolutionAction: '',
          reviewedBy: '',
          reviewedAtMs: 0,
          createdAtMs: now,
          updatedAtMs: now,
        };
        setUserReports((prev) => [autoReport, ...prev]);
        const existingLocalReports = readStorage<ContentReport[]>(
          ADMIN_SYNC_STORAGE_KEYS.REPORTS,
          []
        );
        writeStorage(ADMIN_SYNC_STORAGE_KEYS.REPORTS, [
          autoReport,
          ...existingLocalReports,
        ]);
        if (firebaseUser) {
          void setDoc(doc(db, 'reports', autoReportId), {
            ...autoReport,
            reporterUid: firebaseUser.uid,
            targetAuthorUid: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
      }

      await triggerNotification({
        actorId: profile.uid,
        actorName: profile.displayName,
        actorAvatar: profile.avatarUrl,
        type: 'system',
        title: 'Post published to live feed',
        body: newPost.caption.slice(0, 90) || mediaTitle || 'Shared rich media post',
        targetPostId: postId,
      });

      const mentionedHandles = extractMentions(newPost.caption);
      for (const handle of mentionedHandles) {
        if (handle !== profile.handle.toLowerCase()) {
          const mentionedUser = communityUsersRef.current.find(
            (u) => u.handle.toLowerCase() === handle
          );
          if (firebaseUser && mentionedUser) {
            const mentionNotifId = makeSafeId('notif_mention');
            void setDoc(
              doc(db, 'users', mentionedUser.uid, 'notifications', mentionNotifId),
              {
                id: mentionNotifId,
                recipientId: mentionedUser.uid,
                actorId: firebaseUser.uid,
                actorName: profile.displayName,
                actorAvatar: profile.avatarUrl,
                type: 'mention',
                title: `${profile.displayName} mentioned you in a post`,
                body: newPost.caption.slice(0, 90) || 'Mentioned you in a post.',
                targetPostId: postId,
                read: false,
                createdAt: serverTimestamp(),
              }
            ).catch(() => {});
          } else {
            await triggerNotification({
              actorId: profile.uid,
              actorName: profile.displayName,
              actorAvatar: profile.avatarUrl,
              type: 'mention',
              title: `${profile.displayName} mentioned @${handle}`,
              body: newPost.caption.slice(0, 90) || 'Mentioned in a post.',
              targetPostId: postId,
            });
          }
        }
      }

      return newPost;
    },
    [
      featureFlags.strictModerationQueue,
      firebaseUser,
      profile,
      requireAuthorized,
      requireModerationAllowed,
      saveHashtagsFromText,
      triggerNotification,
    ]
  );

  const updatePost = useCallback(
    async (
      post: Post,
      updates: { caption: string; category: PostCategory }
    ) => {
      requireAuthorized();
      if (post.authorId !== profile.uid && post.authorType !== 'business') {
        throw new Error('You can only edit your own posts.');
      }
      const cleanCaption = updates.caption.trim();
      const hasAttachment = Boolean(
        post.imageUrl || post.videoUrl || post.audioUrl || post.linkUrl
      );
      const check = validatePostInput(
        cleanCaption,
        updates.category,
        hasAttachment
      );
      if (!check.valid) {
        throw new Error(check.error || 'Enter a valid post update.');
      }

      const isRemotePost = remotePosts.some((rp) => rp.id === post.id);
      if (firebaseUser && isRemotePost) {
        try {
          await updateDoc(doc(db, 'posts', post.id), {
            caption: cleanCaption,
            category: updates.category,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `posts/${post.id}`);
        }
      } else {
        setLocalPosts((prev) =>
          prev.map((p) =>
            p.id === post.id
              ? {
                  ...p,
                  caption: cleanCaption,
                  category: updates.category,
                  updatedAtMs: Date.now(),
                }
              : p
          )
        );
      }
      void saveHashtagsFromText(cleanCaption);
    },
    [firebaseUser, profile.uid, remotePosts, requireAuthorized, saveHashtagsFromText]
  );

  const toggleLike = useCallback(
    async (post: Post) => {
      requireAuthorized();
      const alreadyLiked = likedPostIds.includes(post.id);
      const nextLiked = !alreadyLiked;
      setLikedPostIds((prev) =>
        nextLiked ? [...prev, post.id] : prev.filter((id) => id !== post.id)
      );

      const isRemotePost = remotePosts.some((rp) => rp.id === post.id);
      if (firebaseUser && isRemotePost) {
        setRemotePosts((prev) =>
          applyOptimisticLikeCount(prev, post.id, nextLiked)
        );
        const batch = writeBatch(db);
        const likeRef = doc(db, 'posts', post.id, 'likes', firebaseUser.uid);
        const postRef = doc(db, 'posts', post.id);
        if (nextLiked) {
          batch.set(likeRef, {
            userId: firebaseUser.uid,
            createdAt: serverTimestamp(),
          });
          batch.update(postRef, {
            likesCount: increment(1),
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.delete(likeRef);
          batch.update(postRef, {
            likesCount: increment(-1),
            updatedAt: serverTimestamp(),
          });
        }
        try {
          await batch.commit();
          if (nextLiked && post.authorType === 'business' && post.businessProfileId) {
            void emitBusinessNotification({
              bpId: post.businessProfileId,
              actorId: firebaseUser.uid,
              actorName: profile.displayName,
              actorAvatar: profile.avatarUrl,
              type: 'like',
              title: `${profile.displayName} liked your business post`,
              body: post.caption.slice(0, 90) || 'Liked your post.',
              targetId: post.id,
            }).catch(() => {});
          }
        } catch (err) {
          setLikedPostIds((prev) =>
            alreadyLiked
              ? prev.includes(post.id)
                ? prev
                : [...prev, post.id]
              : prev.filter((id) => id !== post.id)
          );
          setRemotePosts((prev) =>
            applyOptimisticLikeCount(prev, post.id, alreadyLiked)
          );
          handleFirestoreError(err, OperationType.WRITE, `posts/${post.id}`);
        }
      } else {
        setLocalPosts((prev) =>
          applyOptimisticLikeCount(prev, post.id, nextLiked)
        );
      }
    },
    [firebaseUser, likedPostIds, remotePosts, requireAuthorized]
  );

  const toggleBookmark = useCallback(
    async (postId: string) => {
      requireAuthorized();
      const saved = bookmarkedPostIds.includes(postId);
      setBookmarkedPostIds((prev) =>
        saved ? prev.filter((id) => id !== postId) : [...prev, postId]
      );

      const isRemotePost = remotePosts.some((rp) => rp.id === postId);
      if (firebaseUser && isRemotePost) {
        const ref = doc(db, 'users', firebaseUser.uid, 'bookmarks', postId);
        try {
          if (saved) {
            await deleteDoc(ref);
          } else {
            await setDoc(ref, { postId, createdAt: serverTimestamp() });
          }
        } catch (err) {
          setBookmarkedPostIds((prev) =>
            saved
              ? prev.includes(postId)
                ? prev
                : [...prev, postId]
              : prev.filter((id) => id !== postId)
          );
          handleFirestoreError(
            err,
            OperationType.WRITE,
            `users/${firebaseUser.uid}/bookmarks/${postId}`
          );
        }
      }
    },
    [bookmarkedPostIds, firebaseUser, remotePosts, requireAuthorized]
  );

  const addComment = useCallback(
    async (
      post: Post,
      text: string,
      options?: {
        parentCommentId?: string;
        asBusinessProfile?: BusinessProfile | null;
      }
    ) => {
      requireAuthorized();
      requireModerationAllowed('comment');
      const cleanText = text.trim();
      if (!cleanText) return;

      const commentId = makeSafeId('cmt');
      const now = Date.now();
      const biz = options?.asBusinessProfile || null;
      const parentCommentId = options?.parentCommentId?.trim() || undefined;
      const isCommentAuthorVerified = biz
        ? Boolean(biz.verified)
        : Boolean(profile.isVerified);

      const newComment: PostComment = {
        id: commentId,
        postId: post.id,
        ...(parentCommentId ? { parentCommentId } : {}),
        authorId: biz ? biz.id : profile.uid,
        authorType: biz ? 'business' : 'personal',
        ...(biz ? { businessProfileId: biz.id, actorUid: profile.uid } : {}),
        authorName: biz ? biz.displayName : profile.displayName,
        authorHandle: biz ? biz.slug : profile.handle,
        authorAvatar: biz ? biz.logoUrl : profile.avatarUrl,
        authorVerified: isCommentAuthorVerified,
        text: cleanText,
        likesCount: 0,
        likedByCurrentUser: false,
        edited: false,
        createdAtMs: now,
      };

      setCommentsByPost((prev) => ({
        ...prev,
        [post.id]: [...(prev[post.id] || []), newComment],
      }));

      const isRemotePost = remotePosts.some((rp) => rp.id === post.id);
      if (firebaseUser && isRemotePost) {
        setRemotePosts((prev) =>
          applyOptimisticCommentCount(prev, post.id, 1)
        );
        const batch = writeBatch(db);
        batch.set(doc(db, 'posts', post.id, 'comments', commentId), {
          id: commentId,
          postId: post.id,
          ...(parentCommentId ? { parentCommentId } : {}),
          authorId: biz ? biz.id : firebaseUser.uid,
          authorType: biz ? 'business' : 'personal',
          ...(biz ? { businessProfileId: biz.id, actorUid: firebaseUser.uid } : {}),
          authorName: newComment.authorName,
          authorHandle: newComment.authorHandle,
          authorAvatar: newComment.authorAvatar,
          authorVerified: isCommentAuthorVerified,
          text: newComment.text,
          likesCount: 0,
          edited: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'posts', post.id), {
          commentsCount: increment(1),
          updatedAt: serverTimestamp(),
        });
        try {
          await batch.commit();
        } catch (err) {
          setCommentsByPost((prev) => ({
            ...prev,
            [post.id]: (prev[post.id] || []).filter((c) => c.id !== commentId),
          }));
          setRemotePosts((prev) =>
            applyOptimisticCommentCount(prev, post.id, -1)
          );
          handleFirestoreError(
            err,
            OperationType.WRITE,
            `posts/${post.id}/comments/${commentId}`
          );
        }
      } else {
        setLocalPosts((prev) =>
          applyOptimisticCommentCount(prev, post.id, 1)
        );
      }

      if (
        firebaseUser &&
        isRemotePost &&
        post.authorType === 'business' &&
        post.businessProfileId
      ) {
        void emitBusinessNotification({
          bpId: post.businessProfileId,
          actorId: firebaseUser.uid,
          actorName: biz ? biz.displayName : profile.displayName,
          actorAvatar: biz ? biz.logoUrl : profile.avatarUrl,
          type: 'comment',
          title: `${biz ? biz.displayName : profile.displayName} commented on your business post`,
          body: newComment.text,
          targetId: post.id,
        }).catch(() => {});
      }

      await triggerNotification({
        actorId: profile.uid,
        actorName: biz ? biz.displayName : profile.displayName,
        actorAvatar: biz ? biz.logoUrl : profile.avatarUrl,
        type: 'comment',
        title: `Commented on ${post.authorName}'s post`,
        body: newComment.text,
        targetPostId: post.id,
      });

      const mentionedHandles = extractMentions(newComment.text);
      for (const handle of mentionedHandles) {
        if (handle !== profile.handle.toLowerCase()) {
          await triggerNotification({
            actorId: profile.uid,
            actorName: biz ? biz.displayName : profile.displayName,
            actorAvatar: biz ? biz.logoUrl : profile.avatarUrl,
            type: 'mention',
            title: `${biz ? biz.displayName : profile.displayName} mentioned you in a comment`,
            body: newComment.text.slice(0, 90),
            targetPostId: post.id,
          });
        }
      }
    },
    [firebaseUser, profile, remotePosts, requireAuthorized, requireModerationAllowed, triggerNotification]
  );

  const updateComment = useCallback(
    async (postId: string, commentId: string, nextText: string) => {
      requireAuthorized();
      const clean = nextText.trim().slice(0, 500);
      if (!clean) {
        throw new Error('Comment cannot be empty.');
      }
      const prevComments = rawCommentsByPost[postId] || [];
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: (prev[postId] || []).map((c) =>
          c.id === commentId
            ? { ...c, text: clean, edited: true, updatedAtMs: Date.now() }
            : c
        ),
      }));

      const isRemotePost = remotePosts.some((rp) => rp.id === postId);
      if (firebaseUser && isRemotePost) {
        try {
          await updateDoc(doc(db, 'posts', postId, 'comments', commentId), {
            text: clean,
            edited: true,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          setCommentsByPost((prev) => ({
            ...prev,
            [postId]: prevComments,
          }));
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `posts/${postId}/comments/${commentId}`
          );
        }
      }
    },
    [firebaseUser, rawCommentsByPost, remotePosts, requireAuthorized]
  );

  const toggleCommentLike = useCallback(
    async (postId: string, commentId: string) => {
      requireAuthorized();
      const activeUid = firebaseUser?.uid || profile.uid;
      const prevList = rawCommentsByPost[postId] || [];
      const target = prevList.find((c) => c.id === commentId);
      if (!target) return;

      const currentlyLiked = Boolean(target.likedByCurrentUser);
      const nextLiked = !currentlyLiked;
      const currentLikesCount = Number(target.likesCount || 0);
      const nextCount = nextLiked
        ? currentLikesCount + 1
        : Math.max(0, currentLikesCount - 1);

      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: (prev[postId] || []).map((c) =>
          c.id === commentId
            ? { ...c, likedByCurrentUser: nextLiked, likesCount: nextCount }
            : c
        ),
      }));

      const isRemotePost = remotePosts.some((rp) => rp.id === postId);
      if (firebaseUser && isRemotePost) {
        const batch = writeBatch(db);
        const likeRef = doc(db, 'posts', postId, 'comments', commentId, 'likes', activeUid);
        const commentRef = doc(db, 'posts', postId, 'comments', commentId);
        if (nextLiked) {
          batch.set(likeRef, {
            userId: activeUid,
            createdAt: serverTimestamp(),
          });
        } else {
          batch.delete(likeRef);
        }
        batch.update(commentRef, {
          likesCount: nextCount,
          updatedAt: serverTimestamp(),
        });
        try {
          await batch.commit();
        } catch (err) {
          setCommentsByPost((prev) => ({
            ...prev,
            [postId]: prevList,
          }));
          handleFirestoreError(
            err,
            OperationType.WRITE,
            `posts/${postId}/comments/${commentId}/likes/${activeUid}`
          );
        }
      }
    },
    [firebaseUser, profile.uid, rawCommentsByPost, remotePosts, requireAuthorized]
  );

  const subscribePostComments = useCallback(
    (postId: string) => {
      if (!firebaseUser || !postId) return () => {};
      const q = query(
        collection(db, 'posts', postId, 'comments'),
        where('postId', '==', postId)
      );
      return onSnapshot(
        q,
        async (snap) => {
          const baseList: PostComment[] = snap.docs
            .map((docSnap) => {
              const d = docSnap.data();
              return {
                id: String(d.id || docSnap.id),
                postId: String(d.postId || postId),
                ...(typeof d.parentCommentId === 'string' && d.parentCommentId
                  ? { parentCommentId: d.parentCommentId }
                  : {}),
                authorId: String(d.authorId || ''),
                ...(d.authorType === 'business'
                  ? { authorType: 'business' as const }
                  : { authorType: 'personal' as const }),
                ...(typeof d.businessProfileId === 'string' && d.businessProfileId
                  ? { businessProfileId: d.businessProfileId }
                  : {}),
                ...(typeof d.actorUid === 'string' && d.actorUid
                  ? { actorUid: d.actorUid }
                  : {}),
                authorName: String(d.authorName || ''),
                authorHandle: String(d.authorHandle || ''),
                authorAvatar: String(d.authorAvatar || ''),
                authorVerified: Boolean(d.authorVerified),
                text: String(d.text || ''),
                likesCount: Number(d.likesCount || 0),
                edited: Boolean(d.edited),
                createdAtMs: timestampToMs(d.createdAt),
                ...(d.updatedAt ? { updatedAtMs: timestampToMs(d.updatedAt) } : {}),
              } satisfies PostComment;
            })
            .sort((a, b) => a.createdAtMs - b.createdAtMs);

          const likedEntries = await Promise.all(
            baseList.map(async (c) => {
              try {
                const likeSnap = await getDoc(
                  doc(db, 'posts', postId, 'comments', c.id, 'likes', firebaseUser.uid)
                );
                return [c.id, likeSnap.exists()] as const;
              } catch {
                return [c.id, false] as const;
              }
            })
          );
          const likedMap = new Map(likedEntries);
          const merged = baseList.map((c) => ({
            ...c,
            likedByCurrentUser: likedMap.get(c.id) ?? false,
          }));
          setCommentsByPost((prev) => ({
            ...prev,
            [postId]: merged,
          }));
        },
        () => {}
      );
    },
    [firebaseUser]
  );

  const deletePost = useCallback(
    async (post: Post) => {
      requireAuthorized();
      if (post.authorId !== profile.uid && post.authorType !== 'business') {
        throw new Error('You can only delete your own posts.');
      }

      const isRemotePost = remotePosts.some((rp) => rp.id === post.id);
      if (firebaseUser && isRemotePost) {
        try {
          await deleteDoc(doc(db, 'posts', post.id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `posts/${post.id}`);
        }
      } else {
        setLocalPosts((prev) => prev.filter((p) => p.id !== post.id));
      }

      const mediaCandidates = [post.imageUrl, post.videoUrl, post.audioUrl].filter(
        (u): u is string => Boolean(u && extractStorageKeyFromUrl(u))
      );
      if (firebaseUser) {
        await Promise.all(
          mediaCandidates.map((url) =>
            deleteUploadedMedia(url, { ignoreNotFound: true }).catch((err) => {
              console.warn('Media cleanup warning for post deletion:', err);
            })
          )
        );
      }

      setCommentsByPost((prev) => {
        if (!prev[post.id]) return prev;
        const copy = { ...prev };
        delete copy[post.id];
        return copy;
      });
      setLikedPostIds((prev) => prev.filter((id) => id !== post.id));
      setBookmarkedPostIds((prev) => prev.filter((id) => id !== post.id));
    },
    [firebaseUser, profile.uid, remotePosts, requireAuthorized]
  );

  const deleteComment = useCallback(
    async (post: Post, commentId: string) => {
      requireAuthorized();
      const postComments = rawCommentsByPost[post.id] || [];
      const targetComment = postComments.find((c) => c.id === commentId);
      if (
        targetComment &&
        targetComment.authorId !== profile.uid &&
        targetComment.actorUid !== profile.uid &&
        targetComment.authorType !== 'business' &&
        post.authorId !== profile.uid &&
        post.authorType !== 'business'
      ) {
        throw new Error('You can only delete your own comments or comments on your posts.');
      }

      setCommentsByPost((prev) => ({
        ...prev,
        [post.id]: (prev[post.id] || []).filter((c) => c.id !== commentId),
      }));

      const isRemotePost = remotePosts.some((rp) => rp.id === post.id);
      if (firebaseUser && isRemotePost) {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'posts', post.id, 'comments', commentId));
        if (post.commentsCount >= 1) {
          batch.update(doc(db, 'posts', post.id), {
            commentsCount: increment(-1),
            updatedAt: serverTimestamp(),
          });
        }
        try {
          await batch.commit();
        } catch (err) {
          if (targetComment) {
            setCommentsByPost((prev) => ({
              ...prev,
              [post.id]: [...(prev[post.id] || []), targetComment].sort(
                (a, b) => a.createdAtMs - b.createdAtMs
              ),
            }));
          }
          handleFirestoreError(
            err,
            OperationType.DELETE,
            `posts/${post.id}/comments/${commentId}`
          );
        }
      } else {
        setLocalPosts((prev) =>
          prev.map((p) =>
            p.id === post.id
              ? { ...p, commentsCount: Math.max(0, p.commentsCount - 1) }
              : p
          )
        );
      }
    },
    [firebaseUser, profile.uid, rawCommentsByPost, remotePosts, requireAuthorized]
  );

  const subscribeChatMessages = useCallback(
    (chatId: string) => {
      if (!firebaseUser) return () => {};
      const q = query(
        collection(db, 'chats', chatId, 'messages'),
        where('memberIds', 'array-contains', firebaseUser.uid)
      );
      let initialLoad = true;
      const unsubMessages = onSnapshot(
        q,
        (snap) => {
          const mapped: ChatMessage[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: d.id || docSnap.id,
              chatId: d.chatId,
              senderId: d.senderId,
              senderName: d.senderName,
              senderAvatar: d.senderAvatar,
              text: d.text,
              memberIds: Array.isArray(d.memberIds) ? d.memberIds : [],
              createdAtMs: timestampToMs(d.createdAt),
            };
          });
          if (!initialLoad) {
            const activeThread = threadsRef.current.find((t) => t.id === chatId);
            for (const change of snap.docChanges()) {
              if (change.type === 'added') {
                const d = change.doc.data();
                const msgId = d.id || change.doc.id;
                if (activeThread && d.senderId && d.senderId !== firebaseUser.uid) {
                  notifyIncomingChatMessage({
                    thread: activeThread,
                    senderId: d.senderId,
                    senderName: d.senderName || 'Community Member',
                    senderAvatar: d.senderAvatar || '',
                    text: d.text || '',
                    dedupeKey: `msg:${msgId}`,
                  });
                }
              }
            }
          }
          initialLoad = false;
          if (mapped.length > 0) {
            setMessagesByChat((prev) => ({
              ...prev,
              [chatId]: mapped.sort((a, b) => a.createdAtMs - b.createdAtMs),
            }));
          }
        },
        () => {
          // Seed threads not yet stored in Firestore remain available locally
        }
      );

      const typingQuery = query(
        collection(db, 'chats', chatId, 'typing'),
        where('memberIds', 'array-contains', firebaseUser.uid)
      );
      const unsubTyping = onSnapshot(
        typingQuery,
        (snap) => {
          const list: ChatTypingStatus[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              chatId: String(d.chatId || chatId),
              uid: String(d.uid || docSnap.id),
              isTyping: Boolean(d.isTyping),
              memberIds: Array.isArray(d.memberIds) ? d.memberIds : [],
              updatedAtMs: timestampToMs(d.updatedAt),
            };
          });
          setTypingByChat((prev) => ({ ...prev, [chatId]: list }));
        },
        () => {}
      );

      const readReceiptsQuery = query(
        collection(db, 'chats', chatId, 'readReceipts'),
        where('memberIds', 'array-contains', firebaseUser.uid)
      );
      const unsubReceipts = onSnapshot(
        readReceiptsQuery,
        (snap) => {
          const list: ChatReadReceipt[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              chatId: String(d.chatId || chatId),
              uid: String(d.uid || docSnap.id),
              lastReadAtMs: Number(d.lastReadAtMs || 0),
              lastReadMessageId: String(d.lastReadMessageId || ''),
              memberIds: Array.isArray(d.memberIds) ? d.memberIds : [],
              updatedAtMs: timestampToMs(d.updatedAt),
            };
          });
          setReadReceiptsByChat((prev) => ({ ...prev, [chatId]: list }));
        },
        () => {}
      );

      return () => {
        unsubMessages();
        unsubTyping();
        unsubReceipts();
      };
    },
    [firebaseUser, notifyIncomingChatMessage]
  );

  const setTypingStatus = useCallback(
    async (thread: ChatThread, isTyping: boolean) => {
      if (!isAuthorized) return;
      const memberIds = thread.memberIds.includes(profile.uid)
        ? thread.memberIds
        : [profile.uid, ...thread.memberIds].slice(0, 10);
      const status: ChatTypingStatus = {
        chatId: thread.id,
        uid: profile.uid,
        isTyping,
        memberIds,
        updatedAtMs: Date.now(),
      };
      setTypingByChat((prev) => {
        const filtered = (prev[thread.id] || []).filter(
          (item) => item.uid !== profile.uid
        );
        return { ...prev, [thread.id]: [...filtered, status] };
      });
      broadcastRef.current?.postMessage({ type: 'chat:typing', status });

      if (firebaseUser) {
        const ref = doc(db, 'chats', thread.id, 'typing', firebaseUser.uid);
        setDoc(ref, {
          chatId: thread.id,
          uid: firebaseUser.uid,
          isTyping,
          memberIds,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    [firebaseUser, isAuthorized, profile.uid]
  );

  const markThreadRead = useCallback(
    async (thread: ChatThread, lastMessage: ChatMessage) => {
      if (!isAuthorized || !lastMessage?.id) return;
      const memberIds = thread.memberIds.includes(profile.uid)
        ? thread.memberIds
        : [profile.uid, ...thread.memberIds].slice(0, 10);
      const receipt: ChatReadReceipt = {
        chatId: thread.id,
        uid: profile.uid,
        lastReadAtMs: Math.max(Date.now(), lastMessage.createdAtMs),
        lastReadMessageId: lastMessage.id,
        memberIds,
        updatedAtMs: Date.now(),
      };
      setReadReceiptsByChat((prev) => {
        const filtered = (prev[thread.id] || []).filter(
          (item) => item.uid !== profile.uid
        );
        return { ...prev, [thread.id]: [...filtered, receipt] };
      });
      broadcastRef.current?.postMessage({ type: 'chat:read', receipt });

      if (firebaseUser) {
        const ref = doc(
          db,
          'chats',
          thread.id,
          'readReceipts',
          firebaseUser.uid
        );
        setDoc(ref, {
          chatId: thread.id,
          uid: firebaseUser.uid,
          lastReadAtMs: receipt.lastReadAtMs,
          lastReadMessageId: receipt.lastReadMessageId,
          memberIds,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    [firebaseUser, isAuthorized, profile.uid]
  );

  const sendChatMessage = useCallback(
    async (thread: ChatThread, text: string) => {
      requireAuthorized();
      requireModerationAllowed('message');
      const trimmed = text.trim();
      if (!trimmed) return;
      const msgId = makeSafeId('msg');
      const now = Date.now();
      const memberIds = thread.memberIds.includes(profile.uid)
        ? thread.memberIds
        : [profile.uid, ...thread.memberIds].slice(0, 10);

      const newMsg: ChatMessage = {
        id: msgId,
        chatId: thread.id,
        senderId: profile.uid,
        senderName: profile.displayName,
        senderAvatar: profile.avatarUrl,
        text: trimmed,
        memberIds,
        createdAtMs: now,
      };

      const prevThreadState = {
        lastMessageText: thread.lastMessageText,
        lastMessageSenderId: thread.lastMessageSenderId,
        updatedAtMs: thread.updatedAtMs,
      };

      setMessagesByChat((prev) => ({
        ...prev,
        [thread.id]: [...(prev[thread.id] || []), newMsg],
      }));
      setRawThreads((prev) =>
        prev
          .map((t) =>
            t.id === thread.id
              ? {
                  ...t,
                  lastMessageText: trimmed,
                  lastMessageSenderId: profile.uid,
                  updatedAtMs: now,
                }
              : t
          )
          .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      );

      if (firebaseUser) {
        try {
          const threadRef = doc(db, 'chats', thread.id);
          const threadSnap = await readDocResilient(threadRef);
          const batch = writeBatch(db);
          let syncedMemberIds = memberIds;
          if (!threadSnap || !threadSnap.exists()) {
            batch.set(threadRef, {
              id: thread.id,
              title: thread.isGroup ? thread.title : DIRECT_CHAT_SHARED_TITLE,
              isGroup: thread.isGroup,
              memberIds,
              lastMessageText: trimmed,
              lastMessageSenderId: firebaseUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            const remoteData = threadSnap.data();
            if (Array.isArray(remoteData.memberIds) && remoteData.memberIds.length > 0) {
              syncedMemberIds = remoteData.memberIds;
            }
            batch.update(threadRef, {
              lastMessageText: trimmed,
              lastMessageSenderId: firebaseUser.uid,
              updatedAt: serverTimestamp(),
            });
          }
          batch.set(doc(db, 'chats', thread.id, 'messages', msgId), {
            id: msgId,
            chatId: thread.id,
            senderId: firebaseUser.uid,
            senderName: profile.displayName,
            senderAvatar: profile.avatarUrl,
            text: trimmed,
            memberIds: syncedMemberIds,
            createdAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          setMessagesByChat((prev) => ({
            ...prev,
            [thread.id]: (prev[thread.id] || []).filter((m) => m.id !== msgId),
          }));
          setRawThreads((prev) =>
            prev
              .map((t) =>
                t.id === thread.id
                  ? { ...t, ...prevThreadState }
                  : t
              )
              .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
          );
          handleFirestoreError(
            err,
            OperationType.WRITE,
            `chats/${thread.id}/messages/${msgId}`
          );
        }
      }

      broadcastRef.current?.postMessage({
        type: 'chat:message',
        threadId: thread.id,
        message: newMsg,
      });
    },
    [firebaseUser, profile, requireAuthorized]
  );

  const deleteChatMessage = useCallback(
    async (thread: ChatThread, message: ChatMessage) => {
      requireAuthorized();
      if (!canDeletePersonalChatMessage(thread, message, profile.uid)) {
        throw new Error('You do not have permission to delete this message.');
      }

      const prevMessages = messagesByChatRef.current[thread.id] || [];
      const remaining = prevMessages.filter((m) => m.id !== message.id);
      const nextPreview = computePersonalThreadPreviewAfterMessageDelete(
        remaining,
        profile.uid
      );
      const now = Date.now();
      const prevThreadState = {
        lastMessageText: thread.lastMessageText,
        lastMessageSenderId: thread.lastMessageSenderId,
        updatedAtMs: thread.updatedAtMs,
      };

      setMessagesByChat((prev) => ({
        ...prev,
        [thread.id]: (prev[thread.id] || []).filter((m) => m.id !== message.id),
      }));
      setRawThreads((prev) =>
        prev
          .map((t) =>
            t.id === thread.id
              ? {
                  ...t,
                  lastMessageText: nextPreview.lastMessageText,
                  lastMessageSenderId: nextPreview.lastMessageSenderId,
                  updatedAtMs: now,
                }
              : t
          )
          .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      );

      if (firebaseUser) {
        try {
          const threadRef = doc(db, 'chats', thread.id);
          const threadSnap = await readDocResilient(threadRef);
          const batch = writeBatch(db);
          batch.delete(doc(db, 'chats', thread.id, 'messages', message.id));
          if (threadSnap && threadSnap.exists()) {
            batch.update(threadRef, {
              lastMessageText: nextPreview.lastMessageText,
              lastMessageSenderId: nextPreview.lastMessageSenderId,
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        } catch (err) {
          setMessagesByChat((prev) => ({
            ...prev,
            [thread.id]: prevMessages,
          }));
          setRawThreads((prev) =>
            prev
              .map((t) =>
                t.id === thread.id ? { ...t, ...prevThreadState } : t
              )
              .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
          );
          handleFirestoreError(
            err,
            OperationType.DELETE,
            `chats/${thread.id}/messages/${message.id}`
          );
        }
      }

      broadcastRef.current?.postMessage({
        type: 'chat:message_deleted',
        threadId: thread.id,
        messageId: message.id,
        lastMessageText: nextPreview.lastMessageText,
        lastMessageSenderId: nextPreview.lastMessageSenderId,
        updatedAtMs: now,
      });
    },
    [firebaseUser, profile.uid, requireAuthorized]
  );

  const startDirectThread = useCallback(
    async (creator: UserProfile): Promise<ChatThread> => {
      requireAuthorized();
      const pairCheck = createDirectThreadMemberIds(profile.uid, creator.uid);
      if (!pairCheck.valid) {
        throw new Error(
          pairCheck.error || 'Cannot start a direct conversation with yourself.'
        );
      }

      setFetchedChatUsers((prev) => ({
        ...prev,
        [creator.uid]: creator,
      }));

      const existing = threads.find((t) =>
        matchesDirectThreadParticipants(t, profile.uid, creator.uid)
      );
      if (existing) {
        return resolveChatThreadForViewer(
          existing,
          profile.uid,
          [creator, ...allKnownChatUsers],
          profile
        );
      }

      const chatId = makeSafeId('chat');
      const now = Date.now();
      const sharedThread: ChatThread = {
        id: chatId,
        title: DIRECT_CHAT_SHARED_TITLE,
        isGroup: false,
        memberIds: pairCheck.memberIds,
        partnerAvatar: '',
        partnerHandle: '',
        lastMessageText: 'Started a new conversation',
        lastMessageSenderId: profile.uid,
        createdAtMs: now,
        updatedAtMs: now,
      };
      setRawThreads((prev) => [sharedThread, ...prev]);
      broadcastRef.current?.postMessage({
        type: 'chat:thread_created',
        thread: sharedThread,
      });

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'chats', chatId), {
            id: chatId,
            title: DIRECT_CHAT_SHARED_TITLE,
            isGroup: false,
            memberIds: pairCheck.memberIds,
            lastMessageText: sharedThread.lastMessageText,
            lastMessageSenderId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `chats/${chatId}`);
        }
      }
      return resolveChatThreadForViewer(
        sharedThread,
        profile.uid,
        [creator, ...allKnownChatUsers],
        profile
      );
    },
    [allKnownChatUsers, firebaseUser, profile, requireAuthorized, threads]
  );

  const createGroupThread = useCallback(
    async (title: string, participantIds: string[]): Promise<ChatThread> => {
      requireAuthorized();
      const validation = validateGroupChatInput(title, participantIds, profile.uid);
      if (!validation.valid || !validation.title || !validation.memberIds) {
        throw new Error(validation.error || 'Invalid group chat details.');
      }

      const pool = [...communityUsers];
      const participants = validation.memberIds
        .filter((uid) => uid !== profile.uid)
        .map(
          (uid) =>
            pool.find((u) => u.uid === uid) || {
              uid,
              displayName: uid,
              handle: sanitizeHandle(uid),
              bio: '',
              avatarUrl: '',
              location: 'Looma',
              interests: [],
              followersCount: 0,
              followingCount: 0,
              onboardingCompleted: true,
              createdAtMs: Date.now(),
              updatedAtMs: Date.now(),
            }
        );

      const chatId = makeSafeId('group');
      const now = Date.now();
      const newThread = createGroupThreadRecord({
        id: chatId,
        title: validation.title,
        creator: profile,
        participants,
        nowMs: now,
      });

      setRawThreads((prev) => [newThread, ...prev]);
      broadcastRef.current?.postMessage({
        type: 'chat:thread_created',
        thread: newThread,
      });

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'chats', chatId), {
            id: chatId,
            title: newThread.title,
            isGroup: true,
            memberIds: newThread.memberIds,
            adminIds: newThread.adminIds || [firebaseUser.uid],
            lastMessageText: newThread.lastMessageText,
            lastMessageSenderId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `chats/${chatId}`);
        }
      }

      await triggerNotification({
        actorId: profile.uid,
        actorName: profile.displayName,
        actorAvatar: profile.avatarUrl,
        type: 'message',
        title: `Group "${newThread.title}" created`,
        body: `${newThread.memberIds.length} participants ready for real-time messaging.`,
        targetPostId: '',
      });

      return newThread;
    },
    [communityUsers, firebaseUser, profile, requireAuthorized, triggerNotification]
  );

  const persistGroupThreadUpdate = useCallback(
    async (updatedThread: ChatThread) => {
      if (!firebaseUser) return;
      const threadRef = doc(db, 'chats', updatedThread.id);
      try {
        const snap = await readDocResilient(threadRef);
        const adminPayload =
          Array.isArray(updatedThread.adminIds) && updatedThread.adminIds.length > 0
            ? { adminIds: updatedThread.adminIds }
            : {};
        if (!snap || !snap.exists()) {
          await setDoc(threadRef, {
            id: updatedThread.id,
            title: updatedThread.title,
            isGroup: true,
            memberIds: updatedThread.memberIds,
            adminIds: updatedThread.adminIds || [firebaseUser.uid],
            lastMessageText: updatedThread.lastMessageText,
            lastMessageSenderId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(threadRef, {
            title: updatedThread.title,
            memberIds: updatedThread.memberIds,
            ...adminPayload,
            lastMessageText: updatedThread.lastMessageText,
            lastMessageSenderId: firebaseUser.uid,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `chats/${updatedThread.id}`
        );
      }
    },
    [firebaseUser]
  );

  const addGroupParticipants = useCallback(
    async (chatId: string, participantIds: string[]): Promise<ChatThread | null> => {
      requireAuthorized();
      const target = threads.find((t) => t.id === chatId);
      if (!target || !target.isGroup) return null;

      const pool = [...communityUsers];
      const usersToAdd = participantIds
        .map((uid) => pool.find((u) => u.uid === uid))
        .filter((u): u is UserProfile => Boolean(u));

      const result = addGroupParticipantsState(
        target,
        usersToAdd,
        profile.displayName
      );
      if (result.error) {
        throw new Error(result.error);
      }
      if (result.addedUsers.length === 0) {
        return target;
      }

      setRawThreads((prev) =>
        prev
          .map((t) => (t.id === chatId ? result.thread : t))
          .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      );
      broadcastRef.current?.postMessage({
        type: 'chat:thread_updated',
        thread: result.thread,
      });

      await persistGroupThreadUpdate(result.thread);

      await triggerNotification({
        actorId: profile.uid,
        actorName: profile.displayName,
        actorAvatar: profile.avatarUrl,
        type: 'message',
        title: `${result.thread.title}`,
        body: result.thread.lastMessageText,
        targetPostId: '',
      });

      return result.thread;
    },
    [
      communityUsers,
      persistGroupThreadUpdate,
      profile,
      requireAuthorized,
      threads,
      triggerNotification,
    ]
  );

  const removeGroupParticipant = useCallback(
    async (chatId: string, targetUid: string): Promise<ChatThread | null> => {
      requireAuthorized();
      const target = threads.find((t) => t.id === chatId);
      if (!target || !target.isGroup) return null;

      const pool = [profile, ...communityUsers];
      const member = pool.find((u) => u.uid === targetUid);
      const targetName =
        targetUid === profile.uid
          ? profile.displayName
          : member?.displayName || targetUid;

      const result = removeGroupParticipantState(
        target,
        targetUid,
        targetName,
        profile.uid
      );
      if (result.error) {
        throw new Error(result.error);
      }

      // Persist before removing self from Firestore memberIds so rules allow existing member update
      await persistGroupThreadUpdate(result.thread);

      if (result.removedSelf) {
        leftChatIdsRef.current.add(chatId);
        setRawThreads((prev) => prev.filter((t) => t.id !== chatId));
      } else {
        setRawThreads((prev) =>
          prev
            .map((t) => (t.id === chatId ? result.thread : t))
            .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
        );
      }

      broadcastRef.current?.postMessage({
        type: 'chat:thread_updated',
        thread: result.thread,
      });

      await triggerNotification({
        actorId: profile.uid,
        actorName: profile.displayName,
        actorAvatar: profile.avatarUrl,
        type: 'message',
        title: `${result.thread.title}`,
        body: result.thread.lastMessageText,
        targetPostId: '',
      });

      return result.thread;
    },
    [
      communityUsers,
      persistGroupThreadUpdate,
      profile,
      requireAuthorized,
      threads,
      triggerNotification,
    ]
  );

  const renameGroupThread = useCallback(
    async (chatId: string, nextTitle: string): Promise<ChatThread | null> => {
      requireAuthorized();
      const target = threads.find((t) => t.id === chatId);
      const cleanTitle = nextTitle.trim().slice(0, 80);
      if (!target || !target.isGroup || !cleanTitle) return null;

      const updated: ChatThread = {
        ...target,
        title: cleanTitle,
        lastMessageText: `${profile.displayName} renamed the group to "${cleanTitle}"`,
        lastMessageSenderId: profile.uid,
        updatedAtMs: Date.now(),
      };

      setRawThreads((prev) =>
        prev
          .map((t) => (t.id === chatId ? updated : t))
          .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      );
      broadcastRef.current?.postMessage({
        type: 'chat:thread_updated',
        thread: updated,
      });
      await persistGroupThreadUpdate(updated);
      return updated;
    },
    [persistGroupThreadUpdate, profile, requireAuthorized, threads]
  );

  const promoteGroupAdmin = useCallback(
    async (chatId: string, targetUid: string): Promise<ChatThread | null> => {
      requireAuthorized();
      const target = threads.find((t) => t.id === chatId);
      if (!target || !target.isGroup) return null;

      const pool = [profile, ...allKnownChatUsers];
      const member = pool.find((u) => u.uid === targetUid);
      const targetName = member?.displayName || targetUid;
      const result = promoteGroupAdminState(
        target,
        targetUid,
        targetName,
        profile.uid
      );
      if (result.error) {
        throw new Error(result.error);
      }

      setRawThreads((prev) =>
        prev
          .map((t) => (t.id === chatId ? result.thread : t))
          .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      );
      broadcastRef.current?.postMessage({
        type: 'chat:thread_updated',
        thread: result.thread,
      });
      await persistGroupThreadUpdate(result.thread);
      return result.thread;
    },
    [allKnownChatUsers, persistGroupThreadUpdate, profile, requireAuthorized, threads]
  );

  const toggleMuteChat = useCallback((chatId: string) => {
    setMutedChatIds((prev) =>
      prev.includes(chatId)
        ? prev.filter((id) => id !== chatId)
        : [...prev, chatId]
    );
  }, []);

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      setRawNotifications((prev) => {
        const next = prev.map((n) =>
          n.id === notificationId ? { ...n, read: true } : n
        );
        writeStorage(STORAGE_KEYS.NOTIFICATIONS, next);
        return next;
      });
      setActiveToast((prev) => (prev?.id === notificationId ? null : prev));
      if (firebaseUser) {
        updateDoc(
          doc(db, 'users', firebaseUser.uid, 'notifications', notificationId),
          { read: true }
        ).catch((err) => {
          if (!isTransientFirestoreError(err)) {
            handleFirestoreError(
              err,
              OperationType.UPDATE,
              `users/${firebaseUser.uid}/notifications/${notificationId}`
            );
          }
        });
      }
    },
    [firebaseUser]
  );

  const toggleFollowUser = useCallback(
    (targetUid: string) => {
      if (!isAuthorized) return;
      if (!targetUid || targetUid === profile.uid || targetUid === firebaseUser?.uid) return;
      const result = toggleFollowState(
        followedUserIds,
        targetUid,
        followedUserIds.length,
        profile.uid
      );
      hasRemoteFollowingRef.current = true;
      setFollowedUserIds(result.followedIds);
      writeStorage(STORAGE_KEYS.FOLLOWED_IDS, result.followedIds);
      setProfile((prev) => ({
        ...prev,
        followingCount: result.followedIds.length,
        updatedAtMs: Date.now(),
      }));
      if (firebaseUser) {
        const followRef = doc(
          db,
          'users',
          firebaseUser.uid,
          'following',
          targetUid
        );
        const followerMirrorRef = doc(
          db,
          'users',
          targetUid,
          'followers',
          firebaseUser.uid
        );
        const syncOp = result.isFollowing
          ? setDoc(followRef, {
              followerId: firebaseUser.uid,
              targetUid,
              createdAt: serverTimestamp(),
            })
          : deleteDoc(followRef);
        syncOp.catch((err) => {
          if (isTransientFirestoreError(err)) return;
          handleFirestoreError(
            err,
            OperationType.WRITE,
            `users/${firebaseUser.uid}/following/${targetUid}`
          );
        });
        const mirrorOp = result.isFollowing
          ? setDoc(followerMirrorRef, {
              followerId: firebaseUser.uid,
              targetUid,
              createdAt: serverTimestamp(),
            })
          : deleteDoc(followerMirrorRef);
        mirrorOp.catch(() => {});
        updateDoc(doc(db, 'users', firebaseUser.uid), {
          followingCount: result.followedIds.length,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    [firebaseUser, followedUserIds, isAuthorized, profile.uid]
  );

  const fetchOtherUserConnections = useCallback(
    async (targetUid: string) => {
      let remoteFollowersIds: string[] = [];
      let remoteFollowingIds: string[] = [];
      if (firebaseUser) {
        try {
          const [followersSnap, followingSnap] = await Promise.all([
            getDocs(
              query(
                collection(db, 'users', targetUid, 'followers'),
                where('targetUid', '==', targetUid)
              )
            ),
            getDocs(
              query(
                collection(db, 'users', targetUid, 'following'),
                where('followerId', '==', targetUid)
              )
            ),
          ]);
          remoteFollowersIds = followersSnap.docs.map((d) => d.id);
          remoteFollowingIds = followingSnap.docs.map((d) => d.id);
        } catch {
          // Seed-only creators do not have Firestore subcollections; fallback cleanly
        }
      }
      return computeOtherUserConnections(
        targetUid,
        profile,
        communityUsers,
        followedUserIds,
        followerUserIds,
        {},
        remoteFollowersIds,
        remoteFollowingIds
      );
    },
    [communityUsers, firebaseUser, followedUserIds, followerUserIds, profile]
  );

  const fetchPublicUserProfile = useCallback(
    async (targetUid: string, fallbackPost?: Post): Promise<UserProfile | null> => {
      const localMatch = resolvePublicProfile(
        targetUid,
        profile,
        allKnownChatUsers,
        fallbackPost ? [fallbackPost, ...posts] : posts
      );
      if (
        firebaseUser &&
        targetUid !== firebaseUser.uid &&
        !communityUsers.some((c) => c.uid === targetUid)
      ) {
        const path = `users/${targetUid}`;
        try {
          const snap = await readDocResilient(doc(db, 'users', targetUid));
          if (snap && snap.exists()) {
            const d = snap.data();
            const fetchedProfile: UserProfile = {
              uid: d.uid || snap.id,
              displayName: d.displayName,
              handle: d.handle,
              bio: d.bio || '',
              avatarUrl: normalizeAssetUrl(d.avatarUrl || ''),
              location: d.location || '',
              interests: Array.isArray(d.interests) ? d.interests : [],
              followersCount: Number(d.followersCount || 0),
              followingCount: Number(d.followingCount || 0),
              isVerified: Boolean(d.isVerified),
              onboardingCompleted: Boolean(d.onboardingCompleted),
              accountType: d.accountType === 'business' ? 'business' : 'personal',
              businessCategory:
                typeof d.businessCategory === 'string'
                  ? d.businessCategory.trim().slice(0, 60)
                  : '',
              businessWebsiteUrl: sanitizeSafeHttpUrl(
                typeof d.businessWebsiteUrl === 'string' ? d.businessWebsiteUrl : '',
                200
              ),
              createdAtMs: timestampToMs(d.createdAt),
              updatedAtMs: timestampToMs(d.updatedAt),
            };
            setFetchedChatUsers((prev) => ({
              ...prev,
              [fetchedProfile.uid]: fetchedProfile,
            }));
            return fetchedProfile;
          }
        } catch (err) {
          if (!isTransientFirestoreError(err)) {
            handleFirestoreError(err, OperationType.GET, path);
          }
        }
      }
      return localMatch;
    },
    [allKnownChatUsers, communityUsers, firebaseUser, posts, profile]
  );

  const markAllNotificationsRead = useCallback(async () => {
    setRawNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      writeStorage(STORAGE_KEYS.NOTIFICATIONS, next);
      return next;
    });
    setActiveToast(null);
    if (firebaseUser) {
      const batch = writeBatch(db);
      notifications
        .filter((n) => !n.read)
        .forEach((n) => {
          batch.update(
            doc(db, 'users', firebaseUser.uid, 'notifications', n.id),
            { read: true }
          );
        });
      batch.commit().catch((err) => {
        if (!isTransientFirestoreError(err)) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `users/${firebaseUser.uid}/notifications`
          );
        }
      });
    }
  }, [firebaseUser, notifications]);

  const deleteNotification = useCallback(
    async (notificationId: string) => {
      if (!notificationId) return;
      setRawNotifications((prev) => {
        const next = deleteNotificationItem(prev, notificationId);
        if (!firebaseUser) {
          writeStorage(STORAGE_KEYS.NOTIFICATIONS, next);
        }
        return next;
      });
      setActiveToast((prev) => (prev?.id === notificationId ? null : prev));
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/notifications/${notificationId}`;
        try {
          await deleteDoc(
            doc(db, 'users', firebaseUser.uid, 'notifications', notificationId)
          );
        } catch (err) {
          if (!isTransientFirestoreError(err)) {
            handleFirestoreError(err, OperationType.DELETE, path);
          }
        }
      }
    },
    [firebaseUser]
  );

  const clearAllNotifications = useCallback(async () => {
    const existing = notifications;
    setRawNotifications([]);
    setActiveToast(null);
    if (!firebaseUser) {
      writeStorage(STORAGE_KEYS.NOTIFICATIONS, []);
      return;
    }
    if (existing.length === 0) return;
    try {
      const batch = writeBatch(db);
      existing.forEach((n) => {
        batch.delete(doc(db, 'users', firebaseUser.uid, 'notifications', n.id));
      });
      await batch.commit();
    } catch (err) {
      if (!isTransientFirestoreError(err)) {
        handleFirestoreError(
          err,
          OperationType.DELETE,
          `users/${firebaseUser.uid}/notifications`
        );
      }
    }
  }, [firebaseUser, notifications]);

  const addStory = useCallback(
    async (
      caption: string,
      imageUrl: string,
      options?: {
        businessAuthor?: {
          id: string;
          slug: string;
          displayName: string;
          logoUrl: string;
          verified?: boolean;
        } | null;
      }
    ) => {
      requireAuthorized();
      requireModerationAllowed('story');
      if (!featureFlags.storiesEnabled) {
        throw new Error('Stories are currently paused by platform administrators.');
      }
      const now = Date.now();
      const storyId = makeSafeId('story');
      const trimmedCaption = caption.trim();
      const safeCaption =
        trimmedCaption.length > 280
          ? `${trimmedCaption.slice(0, 277).trimEnd()}...`
          : trimmedCaption;
      const businessAuthor = options?.businessAuthor || null;
      const isBusiness = Boolean(businessAuthor);
      const isAuthorVerified = isBusiness
        ? Boolean(businessAuthor!.verified)
        : Boolean(profile.isVerified);
      const newStory: StoryItem = {
        id: storyId,
        authorId: isBusiness ? businessAuthor!.id : profile.uid,
        authorType: isBusiness ? 'business' : 'personal',
        ...(isBusiness
          ? { businessProfileId: businessAuthor!.id, actorUid: profile.uid }
          : {}),
        authorName: isBusiness ? businessAuthor!.displayName : profile.displayName,
        authorHandle: isBusiness ? businessAuthor!.slug : profile.handle,
        authorAvatar: isBusiness ? businessAuthor!.logoUrl : profile.avatarUrl,
        authorVerified: isAuthorVerified,
        imageUrl,
        caption: safeCaption,
        createdAtMs: now,
        expiresAtMs: now + 24 * 3_600_000,
      };
      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'stories', storyId), {
            id: storyId,
            authorId: isBusiness ? businessAuthor!.id : firebaseUser.uid,
            authorType: isBusiness ? 'business' : 'personal',
            ...(isBusiness
              ? { businessProfileId: businessAuthor!.id, actorUid: firebaseUser.uid }
              : {}),
            authorName: newStory.authorName,
            authorHandle: newStory.authorHandle,
            authorAvatar: newStory.authorAvatar,
            authorVerified: isAuthorVerified,
            imageUrl: newStory.imageUrl,
            caption: newStory.caption,
            expiresAtMs: newStory.expiresAtMs,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `stories/${storyId}`);
        }
      } else {
        setLocalStories((prev) => [...prev, newStory]);
        broadcastRef.current?.postMessage({ type: 'story:new', story: newStory });
      }
      if (isBusiness && businessAuthor) {
        void emitBusinessNotification({
          bpId: businessAuthor.id,
          actorId: profile.uid,
          actorName: profile.displayName,
          actorAvatar: profile.avatarUrl,
          type: 'system',
          title: 'Business story published',
          body: newStory.caption || `Published a 24h story for ${businessAuthor.displayName}.`,
          targetId: storyId,
        }).catch(() => {});
      }
      await triggerNotification({
        actorId: profile.uid,
        actorName: profile.displayName,
        actorAvatar: profile.avatarUrl,
        type: 'system',
        title: isBusiness ? `${businessAuthor!.displayName} story added` : 'Story added to your header',
        body: newStory.caption || 'Shared a new 24h visual story.',
        targetPostId: '',
      });
      return newStory;
    },
    [
      featureFlags.storiesEnabled,
      firebaseUser,
      profile,
      requireAuthorized,
      requireModerationAllowed,
      triggerNotification,
    ]
  );

  const sharePostToStory = useCallback(
    async (post: Post) => {
      requireAuthorized();
      requireModerationAllowed('story');
      if (!featureFlags.storiesEnabled) {
        throw new Error('Stories are currently paused by platform administrators.');
      }
      const { imageUrl, caption } = buildStoryFromPost(post);
      let businessAuthor: {
        id: string;
        slug: string;
        displayName: string;
        logoUrl: string;
        verified?: boolean;
      } | null = null;
      if (post.authorType === 'business' && post.businessProfileId) {
        const liveBiz = allActiveBusinesses.find((b) => b.id === post.businessProfileId);
        businessAuthor = liveBiz
          ? {
              id: liveBiz.id,
              slug: liveBiz.slug,
              displayName: liveBiz.displayName,
              logoUrl: liveBiz.logoUrl,
              verified: liveBiz.verified,
            }
          : {
              id: post.businessProfileId,
              slug: post.authorHandle,
              displayName: post.authorName,
              logoUrl: post.authorAvatar,
              verified: post.authorVerified,
            };
      }
      return await addStory(caption, imageUrl, { businessAuthor });
    },
    [
      addStory,
      allActiveBusinesses,
      featureFlags.storiesEnabled,
      requireAuthorized,
      requireModerationAllowed,
    ]
  );

  const markStoryViewed = useCallback((storyId: string) => {
    setViewedStoryIds((prev) =>
      prev.includes(storyId) ? prev : [...prev, storyId]
    );
  }, []);

  const deleteStory = useCallback(
    async (story: StoryItem) => {
      requireAuthorized();
      const isPersonalOwner =
        story.authorId === profile.uid || story.actorUid === profile.uid;
      const isBusinessStory =
        story.authorType === 'business' && Boolean(story.businessProfileId);
      if (!isPersonalOwner && !isBusinessStory) {
        throw new Error('You can only delete your own stories.');
      }
      if (firebaseUser) {
        try {
          await deleteDoc(doc(db, 'stories', story.id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `stories/${story.id}`);
        }
        if (story.imageUrl && extractStorageKeyFromUrl(story.imageUrl)) {
          await deleteUploadedMedia(story.imageUrl, { ignoreNotFound: true }).catch(
            (err) => {
              console.warn('Media cleanup warning for story deletion:', err);
            }
          );
        }
      } else {
        setLocalStories((prev) => prev.filter((s) => s.id !== story.id));
      }
    },
    [firebaseUser, profile.uid, requireAuthorized]
  );

  const [callSession, setCallSession] = useState<CallSession | null>(null);

  useEffect(() => {
    callSessionRef.current = callSession;
  }, [callSession]);

  const persistCallChatEventMessage = useCallback(
    async (chatId: string, fallbackMemberIds: string[], messageText: string) => {
      if (!firebaseUser || !chatId || chatId.startsWith('room_')) return;
      const safeName =
        (profile.displayName || 'Looma Member').trim().slice(0, 60) || 'Looma Member';
      const safeFallback = Array.from(
        new Set([firebaseUser.uid, ...fallbackMemberIds].filter(Boolean))
      ).slice(0, 10);
      const threadRef = doc(db, 'chats', chatId);
      const threadSnap = await readDocResilient(threadRef).catch(() => null);
      const batch = writeBatch(db);
      let syncedMemberIds = safeFallback;
      if (!threadSnap || !threadSnap.exists()) {
        const localThread = threadsRef.current.find((t) => t.id === chatId);
        const safeThreadTitle =
          (localThread?.isGroup ? localThread.title : DIRECT_CHAT_SHARED_TITLE)
            .trim()
            .slice(0, 80) || DIRECT_CHAT_SHARED_TITLE;
        batch.set(threadRef, {
          id: chatId,
          title: safeThreadTitle,
          isGroup: Boolean(localThread?.isGroup),
          memberIds: syncedMemberIds,
          ...(localThread?.isGroup
            ? {
                adminIds: localThread.adminIds?.length
                  ? localThread.adminIds
                  : [firebaseUser.uid],
              }
            : {}),
          lastMessageText: messageText.slice(0, 400),
          lastMessageSenderId: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const remoteData = threadSnap.data();
        if (Array.isArray(remoteData.memberIds) && remoteData.memberIds.length > 0) {
          syncedMemberIds = remoteData.memberIds;
        }
        batch.update(threadRef, {
          lastMessageText: messageText.slice(0, 400),
          lastMessageSenderId: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        });
      }
      const eventMsgId = makeSafeId('msg_call');
      batch.set(doc(db, 'chats', chatId, 'messages', eventMsgId), {
        id: eventMsgId,
        chatId,
        senderId: firebaseUser.uid,
        senderName: safeName,
        senderAvatar: profile.avatarUrl,
        text: messageText.slice(0, 1000),
        memberIds: syncedMemberIds,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    },
    [firebaseUser, profile.avatarUrl, profile.displayName]
  );

  const startCall = useCallback(
    async (thread: ChatThread, isAudioOnly: boolean) => {
      requireAuthorized();
      requireModerationAllowed('call');
      if (!featureFlags.callsEnabled) {
        throw new Error('Voice & video calls are currently disabled by platform administrators.');
      }
      const resolvedThread = resolveChatThreadForViewer(
        thread,
        profile.uid,
        allKnownChatUsersRef.current,
        profile
      );
      const callId = makeSafeId('call');
      const safeTitle =
        (resolvedThread.title || 'Looma Call').trim().slice(0, 80) || 'Looma Call';
      const safeCallerName =
        (profile.displayName || 'Looma Member').trim().slice(0, 60) || 'Looma Member';
      const uniqueMembers = Array.from(
        new Set([profile.uid, ...resolvedThread.memberIds].filter(Boolean))
      ).slice(0, 10);

      const participants: CallParticipant[] = uniqueMembers.map((uid) => {
        const u = allKnownChatUsersRef.current.find((member) => member.uid === uid);
        return {
          uid,
          name:
            uid === profile.uid
              ? safeCallerName
              : u?.displayName || 'Participant',
          avatar: uid === profile.uid ? profile.avatarUrl : u?.avatarUrl || '',
          isMuted: false,
          isVideoOff: isAudioOnly,
          connectionState: uid === profile.uid ? 'joined' : 'invited',
        };
      });

      if (firebaseUser) {
        await setDoc(doc(db, 'calls', callId), {
          id: callId,
          chatId: resolvedThread.id,
          title: safeTitle,
          callerId: firebaseUser.uid,
          callerName: safeCallerName,
          callerAvatar: profile.avatarUrl,
          isAudioOnly,
          status: 'ringing',
          memberIds: uniqueMembers,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => {
          console.warn('Failed to create call room in Firestore:', err);
        });

        const callInviteMsg = formatCallMessage(callId, isAudioOnly, safeTitle);
        void persistCallChatEventMessage(
          resolvedThread.id,
          uniqueMembers,
          callInviteMsg
        ).catch(() => {});
      }

      setCallSession({
        callId,
        chatId: resolvedThread.id,
        title: safeTitle,
        callerId: profile.uid,
        callerName: safeCallerName,
        callerAvatar: profile.avatarUrl,
        isAudioOnly,
        active: true,
        status: 'ringing',
        isMuted: false,
        isVideoOff: isAudioOnly,
        isScreenSharing: false,
        participants,
        startedAtMs: Date.now(),
      });
    },
    [firebaseUser, persistCallChatEventMessage, profile, requireAuthorized]
  );

  const startInstantCall = useCallback(
    async (title: string = 'Studio Live Room', isAudioOnly: boolean = false) => {
      requireAuthorized();
      requireModerationAllowed('call');
      if (!featureFlags.callsEnabled) {
        throw new Error('Voice & video calls are currently disabled by platform administrators.');
      }
      const callId = makeSafeId('call');
      const roomChatId = makeSafeId('room');
      const safeTitle = title.trim().slice(0, 80) || 'Studio Live Room';
      const safeCallerName =
        (profile.displayName || 'Looma Member').trim().slice(0, 60) || 'Looma Member';
      const memberIds = [profile.uid];

      if (firebaseUser) {
        await setDoc(doc(db, 'calls', callId), {
          id: callId,
          chatId: roomChatId,
          title: safeTitle,
          callerId: firebaseUser.uid,
          callerName: safeCallerName,
          callerAvatar: profile.avatarUrl,
          isAudioOnly,
          status: 'ringing',
          memberIds,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => {
          console.warn('Failed to create instant call room in Firestore:', err);
        });
      }

      setCallSession({
        callId,
        chatId: roomChatId,
        title: safeTitle,
        callerId: profile.uid,
        callerName: safeCallerName,
        callerAvatar: profile.avatarUrl,
        isAudioOnly,
        active: true,
        status: 'ringing',
        isMuted: false,
        isVideoOff: isAudioOnly,
        isScreenSharing: false,
        participants: [
          {
            uid: profile.uid,
            name: safeCallerName,
            avatar: profile.avatarUrl || '',
            isMuted: false,
            isVideoOff: isAudioOnly,
            connectionState: 'joined',
          },
        ],
        startedAtMs: Date.now(),
      });
    },
    [firebaseUser, profile.avatarUrl, profile.displayName, profile.uid, requireAuthorized]
  );

  const startCallWithUser = useCallback(
    async (creator: UserProfile, isAudioOnly: boolean) => {
      const thread = await startDirectThread(creator);
      await startCall(thread, isAudioOnly);
    },
    [startCall, startDirectThread]
  );

  const acceptIncomingCall = useCallback(
    async (invite: IncomingCallInvite) => {
      requireAuthorized();
      requireModerationAllowed('call');
      if (!featureFlags.callsEnabled) {
        throw new Error('Voice & video calls are currently disabled by platform administrators.');
      }
      setIncomingCallInvite(null);
      const safeDisplayName =
        (profile.displayName || 'Looma Member').trim().slice(0, 60) || 'Looma Member';
      const participants: CallParticipant[] = invite.memberIds.map((uid) => {
        const u = communityUsersRef.current.find((member) => member.uid === uid);
        return {
          uid,
          name:
            uid === profile.uid
              ? safeDisplayName
              : uid === invite.callerId
                ? invite.callerName
                : u?.displayName || 'Participant',
          avatar:
            uid === profile.uid
              ? profile.avatarUrl
              : uid === invite.callerId
                ? invite.callerAvatar
                : u?.avatarUrl || '',
          isMuted: false,
          isVideoOff: invite.isAudioOnly,
          connectionState:
            uid === profile.uid || uid === invite.callerId ? 'joined' : 'invited',
        };
      });

      if (firebaseUser) {
        const batch = writeBatch(db);
        batch.update(doc(db, 'calls', invite.callId), {
          status: 'active',
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'calls', invite.callId, 'peers', firebaseUser.uid), {
          callId: invite.callId,
          uid: firebaseUser.uid,
          displayName: safeDisplayName,
          avatarUrl: profile.avatarUrl,
          cfSessionId: '',
          audioTrackName: '',
          videoTrackName: '',
          isMuted: false,
          isVideoOff: invite.isAudioOnly,
          isScreenSharing: false,
          state: 'joined',
          memberIds: invite.memberIds,
          updatedAt: serverTimestamp(),
        });
        await batch.commit().catch(() => {});
      }

      setCallSession({
        callId: invite.callId,
        chatId: invite.chatId,
        title: invite.title,
        callerId: invite.callerId,
        callerName: invite.callerName,
        callerAvatar: invite.callerAvatar,
        isAudioOnly: invite.isAudioOnly,
        active: true,
        status: 'active',
        isMuted: false,
        isVideoOff: invite.isAudioOnly,
        isScreenSharing: false,
        participants,
        startedAtMs: Date.now(),
      });
    },
    [firebaseUser, profile.avatarUrl, profile.displayName, profile.uid, requireAuthorized]
  );

  const declineIncomingCall = useCallback(
    async (invite: IncomingCallInvite) => {
      declinedCallIdsRef.current.add(invite.callId);
      setIncomingCallInvite(null);
      if (firebaseUser) {
        const safeDisplayName =
          (profile.displayName || 'Looma Member').trim().slice(0, 60) || 'Looma Member';
        await setDoc(doc(db, 'calls', invite.callId, 'peers', firebaseUser.uid), {
          callId: invite.callId,
          uid: firebaseUser.uid,
          displayName: safeDisplayName,
          avatarUrl: profile.avatarUrl,
          cfSessionId: '',
          audioTrackName: '',
          videoTrackName: '',
          isMuted: true,
          isVideoOff: true,
          isScreenSharing: false,
          state: 'declined',
          memberIds: invite.memberIds,
          updatedAt: serverTimestamp(),
        }).catch(() => {});

        if (invite.memberIds.length <= 2) {
          await updateDoc(doc(db, 'calls', invite.callId), {
            status: 'ended',
            updatedAt: serverTimestamp(),
          }).catch(() => {});

          if (invite.chatId) {
            const missedText = formatMissedCallMessage(
              invite.callId,
              invite.isAudioOnly,
              invite.title
            );
            await persistCallChatEventMessage(
              invite.chatId,
              invite.memberIds,
              missedText
            ).catch(() => {});
          }
        }
      }
    },
    [firebaseUser, persistCallChatEventMessage, profile.avatarUrl, profile.displayName]
  );

  const publishCallPeerSession = useCallback(
    async (
      callId: string,
      payload: {
        cfSessionId: string;
        audioTrackName?: string;
        videoTrackName?: string;
        isMuted: boolean;
        isVideoOff: boolean;
        isScreenSharing: boolean;
        state: 'joined' | 'declined' | 'left';
      }
    ) => {
      if (!firebaseUser || !callId) return;
      const session = callSessionRef.current;
      const safeDisplayName =
        (profile.displayName || 'Looma Member').trim().slice(0, 60) || 'Looma Member';
      const memberIds =
        session?.participants.map((p) => p.uid).filter(Boolean) || [firebaseUser.uid];
      const safeMemberIds = memberIds.includes(firebaseUser.uid)
        ? memberIds
        : [firebaseUser.uid, ...memberIds];

      await setDoc(doc(db, 'calls', callId, 'peers', firebaseUser.uid), {
        callId,
        uid: firebaseUser.uid,
        displayName: safeDisplayName,
        avatarUrl: profile.avatarUrl,
        cfSessionId: payload.cfSessionId.slice(0, 128),
        audioTrackName: (payload.audioTrackName || '').slice(0, 64),
        videoTrackName: (payload.videoTrackName || '').slice(0, 64),
        isMuted: payload.isMuted,
        isVideoOff: payload.isVideoOff,
        isScreenSharing: payload.isScreenSharing,
        state: payload.state,
        memberIds: safeMemberIds.slice(0, 10),
        updatedAt: serverTimestamp(),
      }).catch(() => {});

      if (
        shouldPeerJoinActivateCall({
          callerId: session?.callerId || firebaseUser.uid,
          actorUid: firebaseUser.uid,
          participantCount: safeMemberIds.length,
          currentStatus: session?.status,
          peerState: payload.state,
        })
      ) {
        await updateDoc(doc(db, 'calls', callId), {
          status: 'active',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    [firebaseUser, profile.avatarUrl, profile.displayName]
  );

  const subscribeCallPeers = useCallback(
    (callId: string, onPeers: (peers: CallParticipant[]) => void) => {
      if (!firebaseUser || !callId) return () => {};
      const peersQuery = query(
        collection(db, 'calls', callId, 'peers'),
        where('memberIds', 'array-contains', firebaseUser.uid)
      );
      return onSnapshot(
        peersQuery,
        (snapshot) => {
          const peers: CallParticipant[] = snapshot.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              uid: String(d.uid || docSnap.id),
              name: String(d.displayName || 'Participant'),
              avatar: normalizeAssetUrl(String(d.avatarUrl || '')),
              isMuted: Boolean(d.isMuted),
              isVideoOff: Boolean(d.isVideoOff),
              isScreenSharing: Boolean(d.isScreenSharing),
              connectionState:
                d.state === 'declined' || d.state === 'left' ? d.state : 'joined',
              cfSessionId: String(d.cfSessionId || ''),
              audioTrackName: String(d.audioTrackName || ''),
              videoTrackName: String(d.videoTrackName || ''),
            };
          });
          onPeers(peers);
          setCallSession((prev) =>
            reconcileCallSessionWithPeers(prev, callId, firebaseUser.uid, peers)
          );
        },
        () => {}
      );
    },
    [firebaseUser]
  );

  const endCall = useCallback(() => {
    const active = callSessionRef.current;
    setCallSession(null);
    if (!active?.callId) return;

    const otherJoined = active.participants.some(
      (p) => p.uid !== profile.uid && p.connectionState === 'joined'
    );
    const shouldLogMissed =
      active.callerId === profile.uid &&
      active.status === 'ringing' &&
      !otherJoined &&
      active.participants.length > 1 &&
      Boolean(active.chatId);

    const missedText = shouldLogMissed
      ? formatMissedCallMessage(active.callId, active.isAudioOnly, active.title)
      : '';

    if (firebaseUser) {
      const safeDisplayName =
        (profile.displayName || 'Looma Member').trim().slice(0, 60) || 'Looma Member';
      const memberIds = active.participants.map((p) => p.uid);
      const safeMembers = memberIds.includes(firebaseUser.uid)
        ? memberIds
        : [firebaseUser.uid, ...memberIds];
      setDoc(doc(db, 'calls', active.callId, 'peers', firebaseUser.uid), {
        callId: active.callId,
        uid: firebaseUser.uid,
        displayName: safeDisplayName,
        avatarUrl: profile.avatarUrl,
        cfSessionId: '',
        audioTrackName: '',
        videoTrackName: '',
        isMuted: true,
        isVideoOff: true,
        isScreenSharing: false,
        state: 'left',
        memberIds: safeMembers.slice(0, 10),
        updatedAt: serverTimestamp(),
      }).catch(() => {});

      if (active.callerId === firebaseUser.uid || !otherJoined) {
        updateDoc(doc(db, 'calls', active.callId), {
          status: 'ended',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }

      if (shouldLogMissed && missedText) {
        void persistCallChatEventMessage(
          active.chatId,
          safeMembers,
          missedText
        ).catch(() => {});
      }
    } else if (shouldLogMissed && missedText) {
      const now = Date.now();
      const missedMsg: ChatMessage = {
        id: makeSafeId('msg_missed'),
        chatId: active.chatId,
        senderId: profile.uid,
        senderName: profile.displayName,
        senderAvatar: profile.avatarUrl,
        text: missedText,
        memberIds: Array.from(
          new Set([profile.uid, ...active.participants.map((p) => p.uid)])
        ),
        createdAtMs: now,
      };
      setMessagesByChat((prev) => ({
        ...prev,
        [active.chatId]: [...(prev[active.chatId] || []), missedMsg],
      }));
      setRawThreads((prev) =>
        prev.map((t) =>
          t.id === active.chatId
            ? {
                ...t,
                lastMessageText: missedText,
                lastMessageSenderId: profile.uid,
                updatedAtMs: now,
              }
            : t
        )
      );
    }
  }, [firebaseUser, persistCallChatEventMessage, profile.avatarUrl, profile.displayName, profile.uid]);

  const toggleCallMute = useCallback(() => {
    setCallSession((prev) => (prev ? { ...prev, isMuted: !prev.isMuted } : null));
  }, []);

  const toggleCallVideo = useCallback(() => {
    setCallSession((prev) => (prev ? { ...prev, isVideoOff: !prev.isVideoOff } : null));
  }, []);

  const toggleCallScreenShare = useCallback(() => {
    setCallSession((prev) => (prev ? { ...prev, isScreenSharing: !prev.isScreenSharing } : null));
  }, []);

  const submitContentReport = useCallback(
    async (input: {
      targetType: 'post' | 'story' | 'comment' | 'user' | 'chat' | 'message';
      targetId: string;
      targetAuthorUid: string;
      targetSummary: string;
      category: ReportCategory;
      reason: string;
    }) => {
      requireAuthorized();
      const cleanReason = input.reason.trim().slice(0, 500);
      if (!cleanReason) {
        throw new Error('Please describe why you are reporting this content.');
      }
      const now = Date.now();
      const reportId = makeSafeId('rep');
      const safeReporterName =
        (profile.displayName || 'Looma Member').trim().slice(0, 60) ||
        'Looma Member';
      const newReport: ContentReport = {
        id: reportId,
        targetType: input.targetType,
        targetId: input.targetId,
        targetAuthorUid: input.targetAuthorUid.slice(0, 128),
        targetSummary: input.targetSummary.trim().slice(0, 240),
        reporterUid: profile.uid,
        reporterName: safeReporterName,
        category: input.category,
        severity:
          input.category === 'harassment' || input.category === 'nudity'
            ? 'high'
            : 'medium',
        reason: cleanReason,
        status: 'open',
        resolutionAction: '',
        reviewedBy: '',
        reviewedAtMs: 0,
        createdAtMs: now,
        updatedAtMs: now,
      };
      setUserReports((prev) => [newReport, ...prev]);
      const existingLocal = readStorage<ContentReport[]>(
        ADMIN_SYNC_STORAGE_KEYS.REPORTS,
        []
      );
      writeStorage(ADMIN_SYNC_STORAGE_KEYS.REPORTS, [newReport, ...existingLocal]);

      if (firebaseUser) {
        await setDoc(doc(db, 'reports', reportId), {
          id: newReport.id,
          targetType: newReport.targetType,
          targetId: newReport.targetId,
          targetAuthorUid: newReport.targetAuthorUid,
          targetSummary: newReport.targetSummary,
          reporterUid: firebaseUser.uid,
          reporterName: newReport.reporterName,
          category: newReport.category,
          severity: newReport.severity,
          reason: newReport.reason,
          status: 'open',
          resolutionAction: '',
          reviewedBy: '',
          reviewedAtMs: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return newReport;
    },
    [firebaseUser, profile.displayName, profile.uid, requireAuthorized]
  );

  const submitModerationAppeal = useCallback(
    async (input: { reason: string; reportId?: string; targetId?: string }) => {
      requireAuthorized();
      const cleanReason = input.reason.trim().slice(0, 600);
      if (!cleanReason) {
        throw new Error('Please explain why your account restriction should be lifted.');
      }
      const now = Date.now();
      const appealId = makeSafeId('app');
      const safeName =
        (profile.displayName || 'Looma Member').trim().slice(0, 60) ||
        'Looma Member';
      const newAppeal: ModerationAppeal = {
        id: appealId,
        appellantUid: profile.uid,
        appellantName: safeName,
        appellantHandle: (profile.handle || '').slice(0, 32),
        reportId: (input.reportId || '').slice(0, 128),
        targetId: (input.targetId || profile.uid).slice(0, 128),
        reason: cleanReason,
        status: 'pending',
        reviewerUid: '',
        reviewerNote: '',
        createdAtMs: now,
        updatedAtMs: now,
      };
      setUserAppeals((prev) => [newAppeal, ...prev]);
      const existingLocal = readStorage<ModerationAppeal[]>(
        ADMIN_SYNC_STORAGE_KEYS.APPEALS,
        []
      );
      writeStorage(ADMIN_SYNC_STORAGE_KEYS.APPEALS, [newAppeal, ...existingLocal]);

      if (firebaseUser) {
        await setDoc(doc(db, 'appeals', appealId), {
          id: newAppeal.id,
          appellantUid: firebaseUser.uid,
          appellantName: newAppeal.appellantName,
          appellantHandle: newAppeal.appellantHandle,
          reportId: newAppeal.reportId,
          targetId: newAppeal.targetId,
          reason: newAppeal.reason,
          status: 'pending',
          reviewerUid: '',
          reviewerNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return newAppeal;
    },
    [firebaseUser, profile.displayName, profile.handle, profile.uid, requireAuthorized]
  );

  const categories = useMemo(
    () => mergeCategoryNames(customCategoryNames, []),
    [customCategoryNames]
  );

  const connections = computeConnections(
    communityUsers,
    followerUserIds,
    followedUserIds
  );
  const storyGroups = resolveStoryGroupsIdentity(
    enrichStoryGroupsWithVerifiedAuthors(
      groupStoriesByAuthor(stories, profile.uid, viewedStoryIds),
      communityUsers,
      profile,
      allActiveBusinesses
    ),
    identityMaps
  );

  const normalizedProfile: UserProfile = {
    ...profile,
    avatarUrl: normalizeAssetUrl(profile.avatarUrl),
    followersCount: connections.followers.length,
    followingCount: connections.following.length,
  };

  return {
    firebaseUser,
    isAuthenticated,
    isAuthorized,
    isLocalAutostart: autostart,
    authReady,
    authError,
    authLoading,
    loginWithGoogle,
    loginWithApple,
    loginWithEmail,
    signupWithEmail,
    resendEmailVerificationLink,
    sendPasswordResetLink,
    refreshVerificationStatus,
    logout,
    deleteAccount,
    theme,
    toggleTheme,
    setThemeExplicit,
    pushPermission,
    pushEnabled,
    enablePushNotifications,
    profile: normalizedProfile,
    privateSettings,
    updateProfile,
    updatePrivateSettings,
    restartOnboarding,
    completeOnboarding,
    posts,
    stories,
    storyGroups,
    viewedStoryIds,
    addStory,
    deleteStory,
    sharePostToStory,
    markStoryViewed,
    onlineUserIds,
    commentsByPost,
    likedPostIds,
    bookmarkedPostIds,
    followedUserIds,
    followerUserIds,
    communityUsers,
    allKnownChatUsers,
    connections,
    toggleFollowUser,
    fetchPublicUserProfile,
    fetchOtherUserConnections,
    createPost,
    updatePost,
    deletePost,
    toggleLike,
    toggleBookmark,
    addComment,
    updateComment,
    toggleCommentLike,
    subscribePostComments,
    deleteComment,
    allActiveBusinesses,
    threads,
    messagesByChat,
    mutedChatIds,
    typingByChat,
    readReceiptsByChat,
    subscribeChatMessages,
    sendChatMessage,
    deleteChatMessage,
    setTypingStatus,
    markThreadRead,
    startDirectThread,
    createGroupThread,
    addGroupParticipants,
    removeGroupParticipant,
    renameGroupThread,
    promoteGroupAdmin,
    toggleMuteChat,
    notifications,
    activeToast,
    dismissToast: () => setActiveToast(null),
    triggerNotification,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    clearAllNotifications,
    savedHashtags,
    saveHashtag,
    categories,
    callSession,
    incomingCallInvite,
    startCall,
    startCallWithUser,
    startInstantCall,
    acceptIncomingCall,
    declineIncomingCall,
    publishCallPeerSession,
    subscribeCallPeers,
    endCall,
    toggleCallMute,
    toggleCallVideo,
    toggleCallScreenShare,
    featureFlags,
    hiddenPostIds,
    guidelines,
    termsConfig,
    privacyConfig,
    announcements,
    memberModeration,
    userReports,
    userAppeals,
    submitContentReport,
    submitModerationAppeal,
    currentUserVerificationRequest,
    submitVerificationRequest,
    resubmitVerificationRequest,
  };
}
