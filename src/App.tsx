import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  LogOut,
  MessageSquare,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useSocialStore } from './hooks/useSocialStore';
import {
  ActiveIdentityProvider,
  useActiveIdentity,
} from './contexts/ActiveIdentityContext';
import type { BusinessProfile } from './types/business';
import {
  fetchActiveBusinessProfilesForOwner,
  getBusinessProfileBySlug,
} from './services/businessProfiles';
import { startOrOpenBusinessInquiry } from './services/businessChat';
import { startOrOpenLocalAutostartBusinessChat } from './services/localAutostartBusiness';
import type {
  ChatThread,
  ConnectionsTab,
  Post,
  StoryGroup,
  TabId,
  UserProfile,
} from './types/social';
import {
  computeOtherUserConnections,
  countUnreadNotifications,
  extractAnnouncementIdFromNotificationId,
  formatLastMessageSnippet,
  formatRelativeTime,
  formatSharedPostMessage,
  getThreadOnlineStatus,
  isUserOnline,
  mergeAnnouncementsIntoNotifications,
  normalizeHashtag,
  resolveAppStage,
  resolveLiveProfile,
  resolvePublicProfile,
} from './utils/socialLogic';
import {
  getLegalRoutePath,
  hasRequiredAccountConsent,
  parseLegalRoute,
  type AccountConsentState,
  type LegalDocId,
} from './utils/legalLogic';
import {
  getTabRoutePath,
  resolveRouteAccess,
} from './utils/workspaceAccess';
import {
  resolveSafeNotificationTarget,
  sanitizeActiveTabForMode,
} from './utils/profileIsolation';
import { resolveAccountCapabilities } from './utils/accountCapabilities';
import { Avatar } from './components/Avatar';
import { AuthView, type AuthMode } from './components/AuthView';
import { BusinessPlatformLayout } from './components/BusinessPlatformLayout';
import { FeedView } from './components/FeedView';
import { NormalPlatformLayout } from './components/NormalPlatformLayout';
import { OfflineIndicator } from './components/OfflineIndicator';
import { VerifiedBadge } from './components/VerifiedBadge';
import { LoomaLogo } from './components/LoomaLogo';
import { OrbitSyncOverlay } from './components/OrbitSyncOverlay';
import { DeferredMount } from './components/DeferredMount';
import { RightRailSkeleton, RouteSkeleton } from './components/SkeletonScreens';
import { scheduleIdlePrefetch } from './utils/routePrefetch';
import { useInitialization } from './app/initialization';
import { InitializationScreen } from './app/startup/InitializationScreen';

const AddStoryModal = lazy(() =>
  import('./components/AddStoryModal').then((m) => ({
    default: m.AddStoryModal,
  }))
);
const BrandLogoModal = lazy(() =>
  import('./components/BrandLogoModal').then((m) => ({
    default: m.BrandLogoModal,
  }))
);
const BusinessProfileModal = lazy(() =>
  import('./components/BusinessProfileModal').then((m) => ({
    default: m.BusinessProfileModal,
  }))
);
const CreatePostModal = lazy(() =>
  import('./components/CreatePostModal').then((m) => ({
    default: m.CreatePostModal,
  }))
);
const IncomingCallModal = lazy(() =>
  import('./components/IncomingCallModal').then((m) => ({
    default: m.IncomingCallModal,
  }))
);
const NotificationsView = lazy(() =>
  import('./components/NotificationsView').then((m) => ({
    default: m.NotificationsView,
  }))
);
const OnboardingFlow = lazy(() =>
  import('./components/OnboardingFlow').then((m) => ({
    default: m.OnboardingFlow,
  }))
);
const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({
    default: m.ProfileView,
  }))
);
const StoryViewerModal = lazy(() =>
  import('./components/StoryViewerModal').then((m) => ({
    default: m.StoryViewerModal,
  }))
);
const CallRoomModal = lazy(() =>
  import('./components/CallRoomModal').then((m) => ({
    default: m.CallRoomModal,
  }))
);
const ChatView = lazy(() =>
  import('./components/ChatView').then((m) => ({
    default: m.ChatView,
  }))
);
const ConnectionsView = lazy(() =>
  import('./components/ConnectionsView').then((m) => ({
    default: m.ConnectionsView,
  }))
);
const LegalDocumentView = lazy(() =>
  import('./components/LegalDocumentView').then((m) => ({
    default: m.LegalDocumentView,
  }))
);
const ProfileSettingsView = lazy(() =>
  import('./components/ProfileSettingsView').then((m) => ({
    default: m.ProfileSettingsView,
  }))
);
const PublicProfileView = lazy(() =>
  import('./components/PublicProfileView').then((m) => ({
    default: m.PublicProfileView,
  }))
);
const MarketplaceView = lazy(() =>
  import('./components/MarketplaceView').then((m) => ({
    default: m.MarketplaceView,
  }))
);
const ProductDetailPage = lazy(() =>
  import('./components/ProductDetailPage').then((m) => ({
    default: m.ProductDetailPage,
  }))
);
const BusinessProfilePage = lazy(() =>
  import('./components/BusinessProfilePage').then((m) => ({
    default: m.BusinessProfilePage,
  }))
);
const SearchView = lazy(() =>
  import('./components/SearchView').then((m) => ({
    default: m.SearchView,
  }))
);
const CommentThreadView = lazy(() =>
  import('./components/CommentThreadView').then((m) => ({
    default: m.CommentThreadView,
  }))
);
const AdminApp = lazy(() => import('../admin/AdminApp'));
const LandingPageApp = lazy(() => import('../landingpage/LandingPageApp'));
import { isAllowlistedAdminEmail } from '../admin/adminLogic';
import {
  getSessionStoryAds,
  loadHiddenAdIds,
  persistHiddenAdId,
} from './services/ads';
import type { ServedAd } from './utils/adFeedLogic';

export default function App() {
  const store = useSocialStore();
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  return (
    <>
      {mapsQuotaExceeded && (
        <div
          role="alert"
          data-testid="gmp-quota-banner"
          className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
        >
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <ActiveIdentityProvider
        profile={store.profile}
        firebaseUser={store.firebaseUser}
        isLocalAutostart={store.isLocalAutostart}
      >
        <AppContent store={store} />
      </ActiveIdentityProvider>
    </>
  );
}

function AppContent({ store }: { store: ReturnType<typeof useSocialStore> }) {
  const { snapshot: initSnapshot } = useInitialization();
  const {
    activeProfileId,
    activeBusinessProfile,
    activeBusinessMembership,
    activeMembershipRole,
    activeIdentity,
    businesses,
    canManageActiveBusiness,
    memberships,
    businessNotifications,
    activeBusinessConversations,
    unreadBusinessNotifications,
    unreadBusinessChats,
    switchEpoch,
    markBusinessNotificationRead,
    markAllBusinessNotificationsRead,
    deleteBusinessNotification,
    deleteSelectedBusinessNotifications,
    clearAllBusinessNotifications,
    isTransitioning,
    platformMode,
    switchToNormal,
    switchToBusiness,
  } = useActiveIdentity();
  const isBusinessMode =
    platformMode === 'business' &&
    Boolean(activeBusinessProfile && activeBusinessMembership);
  const accountCapabilities = useMemo(
    () =>
      resolveAccountCapabilities({
        isAuthenticated: store.isAuthorized,
        accountType: store.profile.accountType,
        memberships,
        activeBusinessProfileId: activeBusinessProfile?.id || null,
      }),
    [activeBusinessProfile?.id, memberships, store.isAuthorized, store.profile.accountType]
  );
  const canManageBusinessIds = accountCapabilities.manageableBusinessIds;
  const searchParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : null;
  const onboardingParam = searchParams?.get('onboarding') === '1';
  const authQuery = searchParams?.get('auth');
  const initialAuthMode: AuthMode =
    authQuery === 'signup' ? 'signup' : 'signin';

  const [routeLocation, setRouteLocation] = useState<{
    pathname: string;
    search: string;
  }>(() =>
    typeof window !== 'undefined'
      ? {
          pathname: window.location.pathname || '/',
          search: window.location.search || '',
        }
      : { pathname: '/', search: '' }
  );

  const [activeTab, setActiveTab] = useState<TabId>('feed');
  const [connectionsTab, setConnectionsTab] =
    useState<ConnectionsTab>('followers');
  const [authMode, setAuthMode] = useState<AuthMode>(initialAuthMode);
  const [signupConsent, setSignupConsent] = useState<AccountConsentState>({
    termsAccepted: false,
    privacyAccepted: false,
  });
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocId | null>(() =>
    typeof window !== 'undefined'
      ? parseLegalRoute(window.location.pathname, window.location.search)
      : null
  );

  const isUserAdmin = Boolean(
    store.firebaseUser?.email && isAllowlistedAdminEmail(store.firebaseUser.email)
  );
  const legalReturnPathRef = useRef<string>('/');
  const pendingProtectedPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (!store.isAuthorized) return;
    return scheduleIdlePrefetch(['marketplace', 'messages', 'profile']);
  }, [store.isAuthorized]);
  const [protectedRedirectNotice, setProtectedRedirectNotice] = useState<
    string | null
  >(null);
  const [previewOnboarding, setPreviewOnboarding] =
    useState<boolean>(onboardingParam);
  const [publicProfileReturnTab, setPublicProfileReturnTab] = useState<
    'feed' | 'connections' | 'profile' | 'messages' | 'marketplace'
  >('feed');
  const [composerOpen, setComposerOpen] = useState(false);
  const [businessModalOpen, setBusinessModalOpen] = useState(false);
  const [businessModalMode, setBusinessModalMode] = useState<'create' | 'edit'>('create');
  const [editingBusinessProfile, setEditingBusinessProfile] = useState<BusinessProfile | null>(null);
  const [selectedBusinessSlug, setSelectedBusinessSlug] = useState<string | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedCommentPostId, setSelectedCommentPostId] = useState<string | null>(null);
  const [addStoryOpen, setAddStoryOpen] = useState(false);
  const [storyBusinessTarget, setStoryBusinessTarget] =
    useState<BusinessProfile | null>(null);
  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [activeStoryAuthorId, setActiveStoryAuthorId] = useState<string | null>(
    null
  );
  const [storyAds, setStoryAds] = useState<ServedAd[]>([]);
  const [hiddenStoryAdIds, setHiddenStoryAdIds] = useState<Set<string>>(() =>
    loadHiddenAdIds()
  );

  useEffect(() => {
    if (!activeStoryAuthorId || storyAds.length > 0) return;
    let cancelled = false;
    void getSessionStoryAds().then((ads) => {
      if (!cancelled && ads.length > 0) {
        setStoryAds(ads);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeStoryAuthorId, storyAds.length]);

  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [activeBusinessChatId, setActiveBusinessChatId] = useState<string | null>(null);

  const [selectedPublicProfile, setSelectedPublicProfile] =
    useState<UserProfile | null>(null);
  const [loadingPublicProfile, setLoadingPublicProfile] = useState(false);
  const [publicProfileBusinesses, setPublicProfileBusinesses] = useState<
    BusinessProfile[]
  >([]);
  const [loadingPublicBusinesses, setLoadingPublicBusinesses] = useState(false);
  const [connectionsOwner, setConnectionsOwner] = useState<UserProfile | null>(
    null
  );
  const [remoteOtherConnections, setRemoteOtherConnections] = useState<{
    targetUid: string;
    followerIds: string[];
    followingIds: string[];
  } | null>(null);
  const [feedSearchQuery, setFeedSearchQuery] = useState('');

  const readStoredUidList = (prefix: string, uid: string): string[] => {
    if (typeof window === 'undefined' || !uid) return [];
    try {
      const raw = window.localStorage.getItem(`${prefix}_${uid}`);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string')
        : [];
    } catch {
      return [];
    }
  };

  const writeStoredUidList = (prefix: string, uid: string, ids: string[]) => {
    if (typeof window === 'undefined' || !uid) return;
    try {
      window.localStorage.setItem(`${prefix}_${uid}`, JSON.stringify(ids));
    } catch {
      // Ignore storage quota errors
    }
  };

  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>(() =>
    readStoredUidList('looma_ann_read_v1', store.profile.uid)
  );
  const [deletedAnnouncementIds, setDeletedAnnouncementIds] = useState<string[]>(() =>
    readStoredUidList('looma_ann_deleted_v1', store.profile.uid)
  );

  useEffect(() => {
    const uid = store.profile.uid;
    setReadAnnouncementIds(readStoredUidList('looma_ann_read_v1', uid));
    setDeletedAnnouncementIds(readStoredUidList('looma_ann_deleted_v1', uid));
  }, [store.profile.uid]);

  const [appealModalOpen, setAppealModalOpen] = useState(false);
  const [appealReason, setAppealReason] = useState('');
  const [submittingAppeal, setSubmittingAppeal] = useState(false);
  const [appealError, setAppealError] = useState<string | null>(null);
  const [appealSuccessNotice, setAppealSuccessNotice] = useState<string | null>(null);

  const activityNotifications = useMemo(
    () =>
      mergeAnnouncementsIntoNotifications(store.notifications, store.announcements, {
        recipientId: store.profile.uid,
        isVerified: Boolean(store.profile.isVerified),
        isAdmin: isUserAdmin,
        readAnnouncementIds,
        deletedAnnouncementIds,
      }),
    [
      deletedAnnouncementIds,
      isUserAdmin,
      readAnnouncementIds,
      store.announcements,
      store.notifications,
      store.profile.isVerified,
      store.profile.uid,
    ]
  );

  const persistReadAnnouncements = (ids: string[]) => {
    setReadAnnouncementIds((prev) => {
      const merged = Array.from(new Set([...prev, ...ids]));
      writeStoredUidList('looma_ann_read_v1', store.profile.uid, merged);
      return merged;
    });
  };

  const persistDeletedAnnouncements = (ids: string[]) => {
    setDeletedAnnouncementIds((prev) => {
      const merged = Array.from(new Set([...prev, ...ids]));
      writeStoredUidList('looma_ann_deleted_v1', store.profile.uid, merged);
      return merged;
    });
    persistReadAnnouncements(ids);
  };

  useEffect(() => {
    if (activeTab === 'notifications') {
      store.dismissToast();
    }
  }, [activeTab]);

  const verifiedUidSet = useMemo(() => {
    const set = new Set<string>();
    if (store.profile.isVerified) {
      set.add(store.profile.uid);
    }
    for (const u of store.communityUsers) {
      if (u.isVerified) {
        set.add(u.uid);
      }
    }
    for (const p of store.posts) {
      if (p.authorVerified) {
        set.add(p.authorId);
      }
    }
    return set;
  }, [store.communityUsers, store.posts, store.profile.isVerified, store.profile.uid]);

  const unreadCount = isBusinessMode
    ? unreadBusinessNotifications
    : countUnreadNotifications(activityNotifications);
  const activeCommentPost = useMemo(
    () =>
      selectedCommentPostId
        ? store.posts.find((p) => p.id === selectedCommentPostId) || null
        : null,
    [selectedCommentPostId, store.posts]
  );
  const appStage = resolveAppStage(
    store.isAuthorized,
    store.profile.onboardingCompleted,
    store.authReady
  );

  const navigateToPath = (rawTargetPath: string, replace = false) => {
    if (typeof window === 'undefined') return;
    const url = new URL(rawTargetPath, window.location.origin);
    if (store.isLocalAutostart && !url.searchParams.has('autostart')) {
      url.searchParams.set('autostart', '1');
    }
    const nextPath = url.pathname || '/';
    const nextSearch = url.search || '';
    const full = `${nextPath}${nextSearch}`;
    if (replace) {
      window.history.replaceState({}, '', full);
    } else {
      window.history.pushState({}, '', full);
    }
    setRouteLocation({ pathname: nextPath, search: nextSearch });
    setActiveLegalDoc(parseLegalRoute(nextPath, nextSearch));
  };

  const selectWorkspaceTab = (tab: TabId) => {
    const safeTab = sanitizeActiveTabForMode(
      tab,
      isBusinessMode ? 'business' : 'normal'
    );
    setActiveTab(safeTab);
    if (safeTab === 'profile' && isBusinessMode && activeBusinessProfile) {
      setSelectedBusinessSlug(activeBusinessProfile.slug);
      navigateToPath('/profile');
      return;
    }
    if (safeTab === 'business-profile' && isBusinessMode && activeBusinessProfile) {
      const targetSlug = selectedBusinessSlug || activeBusinessProfile.slug;
      setSelectedBusinessSlug(targetSlug);
      navigateToPath(`/business/${targetSlug}`);
      return;
    }
    if (safeTab !== 'public-profile') {
      navigateToPath(getTabRoutePath(safeTab));
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      const nextPath = window.location.pathname || '/';
      const nextSearch = window.location.search || '';
      setRouteLocation({ pathname: nextPath, search: nextSearch });
      setActiveLegalDoc(parseLegalRoute(nextPath, nextSearch));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const routeAccess = useMemo(
    () =>
      resolveRouteAccess({
        pathname: routeLocation.pathname,
        search: routeLocation.search,
        isAuthorized: store.isAuthorized,
        onboardingCompleted: store.profile.onboardingCompleted,
        authReady: store.authReady,
        platformMode: isBusinessMode ? 'business' : 'normal',
        activeBusinessProfileId: activeBusinessProfile?.id || null,
        activeBusinessSlug: activeBusinessProfile?.slug || null,
      }),
    [
      activeBusinessProfile?.id,
      activeBusinessProfile?.slug,
      isBusinessMode,
      routeLocation.pathname,
      routeLocation.search,
      store.authReady,
      store.isAuthorized,
      store.profile.onboardingCompleted,
    ]
  );

  // Enforce Protected Workspace Redirect: unauthenticated visitors hitting /feed, /messages, /settings, /admin, etc. are moved to /auth cleanly
  useEffect(() => {
    if (routeAccess.surface === 'auth' && routeAccess.protectedNotice) {
      pendingProtectedPathRef.current = routeAccess.returnToPath || '/feed';
      setProtectedRedirectNotice(routeAccess.protectedNotice);
      if (routeLocation.pathname !== '/auth') {
        navigateToPath('/auth', true);
      }
    } else if (routeAccess.surface !== 'auth' && store.isAuthorized) {
      setProtectedRedirectNotice(null);
    }
  }, [
    routeAccess.protectedNotice,
    routeAccess.returnToPath,
    routeAccess.surface,
    routeLocation.pathname,
    store.isAuthorized,
  ]);

  // Keep workspace activeTab & URL sub-params aligned and block personal-only routes/deep links in Business mode
  useEffect(() => {
    if (routeAccess.redirectedFromPersonalRoute && routeAccess.surface === 'workspace' && isBusinessMode) {
      setActiveChatId(null);
      setActiveBusinessChatId(null);
      setFeedSearchQuery('');
      setSelectedPublicProfile(null);
      setConnectionsOwner(null);
      setActiveTab('feed');
      if (routeLocation.pathname !== '/feed') {
        navigateToPath('/feed', true);
      }
      return;
    }

    const params = new URLSearchParams(routeLocation.search || '');
    const deepChatId = (params.get('chat') || params.get('thread') || '').trim();
    const deepBizChatId = (params.get('bchat') || '').trim();

    if (deepChatId) {
      const check = resolveSafeNotificationTarget({
        platformMode: isBusinessMode ? 'business' : 'normal',
        activeBusinessProfileId: activeBusinessProfile?.id || null,
        personalUid: store.profile.uid,
        targetScope: 'personal',
        targetTab: 'messages',
        threadKind: 'personal',
      });
      if (!check.allowed) {
        setActiveChatId(null);
        setActiveBusinessChatId(null);
        setActiveTab(check.fallbackTab);
        navigateToPath(getTabRoutePath(check.fallbackTab), true);
        return;
      }
      setActiveBusinessChatId(null);
      setActiveChatId(deepChatId);
    } else if (deepBizChatId) {
      const targetBpFromId = deepBizChatId.startsWith('bchat_')
        ? deepBizChatId.split('_')[1] || ''
        : '';
      const check = resolveSafeNotificationTarget({
        platformMode: isBusinessMode ? 'business' : 'normal',
        activeBusinessProfileId: activeBusinessProfile?.id || null,
        personalUid: store.profile.uid,
        targetScope: 'business',
        targetBusinessProfileId: targetBpFromId || activeBusinessProfile?.id || null,
        targetTab: 'messages',
        threadKind: 'business',
      });
      if (!check.allowed) {
        setActiveBusinessChatId(null);
        setActiveTab(check.fallbackTab);
        navigateToPath(getTabRoutePath(check.fallbackTab), true);
        return;
      }
      setActiveChatId(null);
      setActiveBusinessChatId(deepBizChatId);
    }

    if (routeAccess.businessSlug) {
      setSelectedBusinessSlug(routeAccess.businessSlug);
    } else if (routeAccess.tab === 'profile' && isBusinessMode && activeBusinessProfile) {
      setSelectedBusinessSlug(activeBusinessProfile.slug);
    }
    if (routeAccess.productId !== undefined) {
      setSelectedProductId(routeAccess.productId || null);
    }
    if (routeAccess.postId !== undefined) {
      setSelectedCommentPostId(routeAccess.postId || null);
    }
    if (routeAccess.tab === 'search') {
      const q = params.get('q');
      if (q !== null) {
        setFeedSearchQuery(q);
      }
    }
    if (routeAccess.surface === 'workspace' && routeAccess.tab) {
      setActiveTab(
        sanitizeActiveTabForMode(
          routeAccess.tab,
          isBusinessMode ? 'business' : 'normal'
        )
      );
    }
  }, [
    activeBusinessProfile,
    isBusinessMode,
    routeAccess.businessSlug,
    routeAccess.postId,
    routeAccess.productId,
    routeAccess.redirectedFromPersonalRoute,
    routeAccess.surface,
    routeAccess.tab,
    routeLocation.pathname,
    routeLocation.search,
    store.profile.uid,
  ]);

  // Reload workspace cleanly when explicitly switching between Personal and Business identities (Facebook Profile vs Page model)
  const prevSwitchEpochRef = useRef<number>(switchEpoch);
  useEffect(() => {
    if (prevSwitchEpochRef.current === switchEpoch) return;
    prevSwitchEpochRef.current = switchEpoch;

    setActiveChatId(null);
    setActiveBusinessChatId(null);
    setFeedSearchQuery('');
    setSelectedPublicProfile(null);
    setConnectionsOwner(null);
    setRemoteOtherConnections(null);
    setComposerOpen(false);
    setAddStoryOpen(false);
    setActiveStoryAuthorId(null);
    setBusinessModalOpen(false);
    setBrandModalOpen(false);
    store.dismissToast();

    if (isBusinessMode && activeBusinessProfile) {
      setSelectedBusinessSlug(activeBusinessProfile.slug);
      setActiveTab('feed');
      navigateToPath('/feed', true);
    } else {
      setSelectedBusinessSlug(null);
      setActiveTab('feed');
      navigateToPath('/feed', true);
    }
  }, [activeBusinessProfile, isBusinessMode, switchEpoch]);

  const openBusinessProfileRoute = (
    slug: string,
    tab?: 'posts' | 'shop' | 'team'
  ) => {
    const clean = slug.trim().toLowerCase();
    if (!clean) return;
    setSelectedBusinessSlug(clean);
    setActiveTab('business-profile');
    navigateToPath(
      tab && tab !== 'posts'
        ? `/business/${clean}?tab=${encodeURIComponent(tab)}`
        : `/business/${clean}`
    );
  };

  const openProductDetailRoute = (productId: string) => {
    const clean = productId.trim();
    if (!clean) return;
    setSelectedProductId(clean);
    setActiveTab('product-detail');
    navigateToPath(`/marketplace/product/${clean}`);
  };

  const openSearchRoute = (query?: string) => {
    const q = (query ?? '').trim();
    if (query !== undefined) {
      setFeedSearchQuery(query);
    }
    setActiveTab('search');
    navigateToPath(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  const openPostCommentsRoute = (postId: string) => {
    const clean = postId.trim();
    if (!clean) return;
    setSelectedCommentPostId(clean);
    setActiveTab('post-comments');
    navigateToPath(`/post/${clean}/comments`);
  };

  const handleMessageBusiness = async (
    bp: BusinessProfile,
    initialMessage?: string,
    listingContext?: {
      id: string;
      title: string;
      priceFormatted: string;
      imageUrl?: string;
      priceCents?: number;
      currency?: string;
      storeSlug?: string;
    }
  ) => {
    if (!store.isAuthorized) {
      navigateToPath('/auth');
      return;
    }

    const actingAsDifferentBusiness =
      activeIdentity.type === 'business' &&
      activeBusinessProfile &&
      canManageActiveBusiness &&
      activeBusinessProfile.id !== bp.id;

    const senderParams = actingAsDifferentBusiness
      ? {
          customerUid: activeBusinessProfile.ownerUid,
          customerName: activeBusinessProfile.displayName,
          customerAvatar: activeBusinessProfile.logoUrl,
          customerHandle: activeBusinessProfile.slug,
          customerType: 'business' as const,
          customerBusinessProfileId: activeBusinessProfile.id,
        }
      : {
          customerUid: store.profile.uid,
          customerName: store.profile.displayName,
          customerAvatar: store.profile.avatarUrl,
          customerHandle: store.profile.handle,
          customerType: 'personal' as const,
          customerBusinessProfileId: undefined,
        };

    if (!store.firebaseUser || store.isLocalAutostart) {
      const thread = startOrOpenLocalAutostartBusinessChat(store.profile, {
        businessProfileId: bp.id,
        businessName: bp.displayName,
        businessAvatar: bp.logoUrl,
        businessSlug: bp.slug,
        businessOwnerUid: bp.ownerUid,
        ...senderParams,
        actorUid: store.profile.uid,
        initialMessage,
        linkedProduct: listingContext,
      });
      setActiveChatId(null);
      setActiveBusinessChatId(thread.id);
      selectWorkspaceTab('messages');
      return;
    }

    const thread = await startOrOpenBusinessInquiry({
      businessProfileId: bp.id,
      businessName: bp.displayName,
      businessAvatar: bp.logoUrl,
      businessSlug: bp.slug,
      businessOwnerUid: bp.ownerUid,
      ...senderParams,
      actorUid: store.profile.uid,
      initialMessage,
      linkedProduct: listingContext,
    });
    setActiveChatId(null);
    setActiveBusinessChatId(thread.id);
    selectWorkspaceTab('messages');
  };

  const handleMarketplaceMessageSeller = async (
    sellerUid: string,
    initialMessage?: string,
    listingContext?: {
      id: string;
      title: string;
      priceFormatted: string;
      imageUrl?: string;
      priceCents?: number;
      currency?: string;
      storeName?: string;
      storeSlug?: string;
    }
  ) => {
    if (!store.isAuthorized) {
      navigateToPath('/auth');
      return;
    }

    if (listingContext?.storeSlug) {
      const cleanSlug = listingContext.storeSlug.trim().toLowerCase();
      const matchedBp =
        store.allActiveBusinesses.find(
          (b) => b.slug.trim().toLowerCase() === cleanSlug
        ) || (await getBusinessProfileBySlug(cleanSlug).catch(() => null));
      if (matchedBp) {
        await handleMessageBusiness(matchedBp, initialMessage, listingContext);
        return;
      }
    }

    if (isBusinessMode) return;
    if (!sellerUid || sellerUid === store.profile.uid) return;
    const cached = store.allKnownChatUsers.find((u) => u.uid === sellerUid);
    const fetched =
      cached || (await store.fetchPublicUserProfile(sellerUid).catch(() => null));
    const fallbackHandle =
      (listingContext?.storeSlug || sellerUid)
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '')
        .slice(0, 24) || 'seller';
    const targetUser: UserProfile = fetched || {
      uid: sellerUid,
      displayName: listingContext?.storeName?.trim() || 'Marketplace Seller',
      handle: fallbackHandle,
      bio: 'Looma Marketplace seller',
      avatarUrl: '',
      location: '',
      interests: [],
      followersCount: 0,
      followingCount: 0,
      onboardingCompleted: true,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
    const thread = await store.startDirectThread(targetUser);
    if (initialMessage && initialMessage.trim()) {
      const formatted = listingContext
        ? `${initialMessage.trim()}\n[${listingContext.title} · ${listingContext.priceFormatted}]`
        : initialMessage.trim();
      await store.sendChatMessage(thread, formatted);
    }
    setActiveBusinessChatId(null);
    setActiveChatId(thread.id);
    selectWorkspaceTab('messages');
  };


  useEffect(() => {
    const targetUid =
      activeTab === 'public-profile' ? selectedPublicProfile?.uid : undefined;
    if (!targetUid || store.isLocalAutostart) {
      setPublicProfileBusinesses([]);
      setLoadingPublicBusinesses(false);
      return;
    }
    let active = true;
    setLoadingPublicBusinesses(true);
    void fetchActiveBusinessProfilesForOwner(targetUid)
      .then((list) => {
        if (active) setPublicProfileBusinesses(list);
      })
      .catch(() => {
        if (active) setPublicProfileBusinesses([]);
      })
      .finally(() => {
        if (active) setLoadingPublicBusinesses(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab, selectedPublicProfile?.uid, store.isLocalAutostart]);

  const openLegalDocument = (docId: LegalDocId) => {
    if (typeof window !== 'undefined') {
      const currentLegal = parseLegalRoute(
        window.location.pathname,
        window.location.search
      );
      if (!currentLegal) {
        legalReturnPathRef.current =
          `${window.location.pathname}${window.location.search}` || '/';
      }
    }
    navigateToPath(getLegalRoutePath(docId));
  };

  const closeLegalDocument = () => {
    if (typeof window !== 'undefined') {
      const currentLegal = parseLegalRoute(
        window.location.pathname,
        window.location.search
      );
      if (currentLegal) {
        const target = legalReturnPathRef.current || '/';
        navigateToPath(target);
        return;
      }
    }
    setActiveLegalDoc(null);
  };

  const navigateAfterAuthentication = () => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search || '');
      const rawRedirect = (params.get('redirect') || '').trim();
      if (rawRedirect) {
        if (
          rawRedirect === 'https://looma-admin.prigidcollection.workers.dev/' ||
          rawRedirect === 'https://looma-admin.prigidcollection.workers.dev' ||
          rawRedirect === 'https://admin.prigidcollection.workers.dev/' ||
          rawRedirect === 'https://admin.prigidcollection.workers.dev'
        ) {
          window.location.href = rawRedirect;
          return;
        }
        if (
          rawRedirect === '/admin' ||
          rawRedirect === '/admin/' ||
          rawRedirect === '/landingpage' ||
          rawRedirect === '/landingpage/'
        ) {
          pendingProtectedPathRef.current = null;
          setProtectedRedirectNotice(null);
          navigateToPath(rawRedirect.endsWith('/') ? rawRedirect : `${rawRedirect}/`, true);
          return;
        }
      }
    }
    const target = pendingProtectedPathRef.current || '/feed';
    pendingProtectedPathRef.current = null;
    setProtectedRedirectNotice(null);
    navigateToPath(target, true);
  };

  const handleLogout = async () => {
    switchToNormal();
    await store.logout();
    pendingProtectedPathRef.current = null;
    setProtectedRedirectNotice(null);
    setPreviewOnboarding(false);
    setAuthMode('signin');
    setActiveTab('feed');
    setFeedSearchQuery('');
    setActiveChatId(null);
    setActiveBusinessChatId(null);
    setSelectedPublicProfile(null);
    setConnectionsOwner(null);
    setRemoteOtherConnections(null);
    setComposerOpen(false);
    setAddStoryOpen(false);
    setActiveStoryAuthorId(null);
    navigateToPath('/auth', true);
  };

  const handleOpenMention = (handle: string) => {
    if (isBusinessMode) return;
    const clean = handle.toLowerCase().replace(/^@+/, '');
    if (clean === store.profile.handle.toLowerCase()) {
      selectWorkspaceTab('profile');
      return;
    }
    const foundUser = store.communityUsers.find(
      (u) => u.handle.toLowerCase() === clean
    );
    if (foundUser) {
      handleOpenPublicProfile(
        foundUser.uid,
        undefined,
        activeTab === 'public-profile' ? publicProfileReturnTab : (activeTab as any)
      );
      return;
    }
    const postMatch = store.posts.find(
      (p) => p.authorHandle.toLowerCase() === clean
    );
    if (postMatch) {
      handleOpenPublicProfile(
        postMatch.authorId,
        postMatch,
        activeTab === 'public-profile' ? publicProfileReturnTab : (activeTab as any)
      );
    }
  };

  const handleHashtagClick = (tag: string) => {
    const clean = normalizeHashtag(tag);
    openSearchRoute(clean ? `#${clean}` : '');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenDm = async (creator: UserProfile) => {
    if (isBusinessMode) return;
    if (creator.uid === store.profile.uid) return;
    const thread = await store.startDirectThread(creator);
    setActiveBusinessChatId(null);
    setActiveChatId(thread.id);
    selectWorkspaceTab('messages');
  };

  const handleOpenPublicProfile = async (
    targetUid: string,
    fallbackPost?: Post,
    returnTab: 'feed' | 'connections' | 'profile' | 'messages' | 'marketplace' = 'feed'
  ) => {
    if (isBusinessMode) return;
    if (targetUid === store.profile.uid) {
      selectWorkspaceTab('profile');
      return;
    }
    setPublicProfileReturnTab(returnTab);
    const immediate = resolvePublicProfile(
      targetUid,
      store.profile,
      store.allKnownChatUsers,
      fallbackPost ? [fallbackPost, ...store.posts] : store.posts
    );
    if (immediate) {
      setSelectedPublicProfile(immediate);
    }
    setActiveTab('public-profile');
    setLoadingPublicProfile(true);
    try {
      const [resolved, otherConns] = await Promise.all([
        store.fetchPublicUserProfile(targetUid, fallbackPost),
        store.fetchOtherUserConnections(targetUid),
      ]);
      if (resolved) {
        setSelectedPublicProfile(resolved);
      }
      setRemoteOtherConnections({
        targetUid,
        followerIds: otherConns.followerIds,
        followingIds: otherConns.followingIds,
      });
    } finally {
      setLoadingPublicProfile(false);
    }
  };

  const openConnections = (
    tab: ConnectionsTab = 'followers',
    owner: UserProfile | null = null
  ) => {
    if (isBusinessMode) {
      selectWorkspaceTab('feed');
      return;
    }
    setConnectionsOwner(owner);
    setConnectionsTab(tab);
    selectWorkspaceTab('connections');
  };

  const getConnectionsForUser = (target: UserProfile) => {
    const remoteMatch =
      remoteOtherConnections?.targetUid === target.uid
        ? remoteOtherConnections
        : null;
    return computeOtherUserConnections(
      target.uid,
      store.profile,
      store.communityUsers,
      store.followedUserIds,
      store.followerUserIds,
      {},
      remoteMatch?.followerIds || [],
      remoteMatch?.followingIds || []
    );
  };

  const handleReplyToStory = async (group: StoryGroup, text: string) => {
    if (group.authorType === 'business') {
      const targetBizId = group.businessProfileId || group.authorId;
      if (canManageBusinessIds.includes(targetBizId)) return;
      const liveBiz =
        store.allActiveBusinesses.find((b) => b.id === targetBizId) ||
        (group.authorHandle
          ? await getBusinessProfileBySlug(group.authorHandle)
          : null);
      if (!liveBiz) return;
      await handleMessageBusiness(liveBiz, `Story reply: ${text}`);
      return;
    }
    if (group.authorId === store.profile.uid) return;
    const matchedCreator =
      store.communityUsers.find((u) => u.uid === group.authorId) || {
        uid: group.authorId,
        displayName: group.authorName,
        handle: group.authorHandle,
        bio: 'Creator on Looma.',
        avatarUrl: group.authorAvatar,
        location: 'Looma Community',
        interests: [],
        followersCount: 0,
        followingCount: 0,
        onboardingCompleted: true,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
    const thread = await store.startDirectThread(matchedCreator);
    await store.sendChatMessage(thread, `Story reply: ${text}`);
  };

  const handleSharePostToChat = async (thread: ChatThread, post: Post) => {
    await store.sendChatMessage(thread, formatSharedPostMessage(post));
  };

  if (activeLegalDoc) {
    return (
      <>
        <Suspense fallback={<RouteSkeleton variant="generic" />}>
          <LegalDocumentView
            activeDocId={activeLegalDoc}
            theme={store.theme}
            guidelinesConfig={store.guidelines}
            termsConfig={store.termsConfig}
            privacyConfig={store.privacyConfig}
            fromAuthSignup={!store.isAuthorized && authMode === 'signup'}
            consentAlreadyAccepted={hasRequiredAccountConsent(signupConsent)}
            onSelectDoc={openLegalDocument}
            onSetTheme={store.setThemeExplicit}
            onBack={closeLegalDocument}
            onAcceptAndReturn={() => {
              setSignupConsent({ termsAccepted: true, privacyAccepted: true });
              closeLegalDocument();
            }}
          />
        </Suspense>
        <OfflineIndicator />
      </>
    );
  }

  if (routeAccess.surface === 'landing') {
    return (
      <div className="looma-stage-enter">
        <Suspense fallback={<RouteSkeleton variant="generic" />}>
          <LandingPageApp
            embedded
            onOpenLegal={openLegalDocument}
          />
        </Suspense>
      </div>
    );
  }

  if (routeAccess.surface === 'admin') {
    return (
      <div className="looma-stage-enter">
        <Suspense fallback={<RouteSkeleton variant="generic" />}>
          <AdminApp embedded />
        </Suspense>
      </div>
    );
  }

  if (appStage === 'loading') {
    return (
      <>
        <InitializationScreen
          snapshot={initSnapshot}
          messageOverride="Restoring your session..."
        />
        <OfflineIndicator />
      </>
    );
  }

  if (!store.isAuthorized && (routeAccess.surface === 'marketplace' || routeAccess.surface === 'business-profile')) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 looma-stage-enter">
        <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigateToPath('/marketplace')}
              className="flex items-center cursor-pointer"
            >
              <LoomaLogo />
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigateToPath('/marketplace')}
                className="min-h-[38px] px-3 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Marketplace
              </button>
              <button
                type="button"
                onClick={() => navigateToPath('/auth')}
                className="min-h-[38px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                Sign In
              </button>
            </div>
          </div>
        </header>
        <main
          className={
            routeAccess.surface === 'marketplace' && !routeAccess.productId
              ? 'w-full min-h-[calc(100dvh-3.5rem)] md:min-h-[calc(100dvh-4rem)]'
              : 'max-w-7xl mx-auto px-4 md:px-6 py-6'
          }
        >
          <Suspense
            fallback={
              <RouteSkeleton
                variant={
                  routeAccess.surface === 'business-profile'
                    ? 'profile'
                    : routeAccess.productId
                      ? 'product-detail'
                      : 'marketplace'
                }
              />
            }
          >
            {routeAccess.surface === 'business-profile' && routeAccess.businessSlug ? (
              <BusinessProfilePage
                slug={routeAccess.businessSlug}
                currentProfile={store.profile}
                isAuthorized={false}
                memberships={[]}
                posts={store.posts}
                commentsByPost={store.commentsByPost}
                likedPostIds={[]}
                bookmarkedPostIds={[]}
                shareThreads={[]}
                categories={store.categories}
                onBack={() => navigateToPath('/marketplace')}
                onRequireAuth={() => navigateToPath('/auth')}
                onEditBusiness={() => navigateToPath('/auth')}
                onCreateBusinessPost={() => navigateToPath('/auth')}
                onMessageOwner={() => navigateToPath('/auth')}
                onOpenProduct={openProductDetailRoute}
                onToggleLike={() => navigateToPath('/auth')}
                onToggleBookmark={() => navigateToPath('/auth')}
                onAddComment={async () => {
                  navigateToPath('/auth');
                }}
                onUpdatePost={async () => {}}
                onDeletePost={async () => {}}
                onDeleteComment={async () => {}}
                onShareToStory={() => {}}
                onShareToChat={async () => {}}
                onMentionClick={() => navigateToPath('/auth')}
                onSelectHashtag={() => navigateToPath('/auth')}
              />
            ) : routeAccess.productId ? (
              <ProductDetailPage
                productId={routeAccess.productId}
                currentProfile={store.profile}
                accountEmail={null}
                isAuthorized={false}
                isFirebaseBacked={true}
                onBack={() => navigateToPath('/marketplace')}
                onRequireAuth={() => navigateToPath('/auth')}
                onOpenBusinessProfile={openBusinessProfileRoute}
                onMessageSeller={() => navigateToPath('/auth')}
              />
            ) : (
              <MarketplaceView
                profile={store.profile}
                knownUsers={[store.profile, ...store.allKnownChatUsers]}
                followedUserIds={[]}
                threads={[]}
                accountEmail={null}
                isAuthorized={false}
                isFirebaseBacked={true}
                initialStoreSlug={
                  searchParams?.get('store') || searchParams?.get('storeId') || null
                }
                marketplaceEnabled={store.featureFlags.marketplaceEnabled ?? true}
                onMessageSeller={() => navigateToPath('/auth')}
                onToggleFollowSeller={() => navigateToPath('/auth')}
                onOpenInbox={() => navigateToPath('/auth')}
                onOpenChatThread={() => navigateToPath('/auth')}
                onOpenSellerProfile={() => navigateToPath('/auth')}
                onOpenBusinessProfile={openBusinessProfileRoute}
                onOpenProductDetail={openProductDetailRoute}
                allBusinesses={store.allActiveBusinesses}
                onRequireAuth={() => navigateToPath('/auth')}
              />
            )}
          </Suspense>
        </main>
        <OfflineIndicator />
      </div>
    );
  }

  if (appStage === 'auth' || !store.isAuthorized || routeAccess.surface === 'auth') {
    return (
      <div className="looma-stage-enter">
        <AuthView
          initialMode={authMode}
          mode={authMode}
          onModeChange={(nextMode) => {
            setAuthMode(nextMode);
            if (routeLocation.pathname === '/auth') {
              navigateToPath(
                nextMode === 'signup' ? '/auth?mode=signup' : '/auth',
                true
              );
            }
          }}
          consent={signupConsent}
          onConsentChange={setSignupConsent}
          onOpenLegal={openLegalDocument}
          protectedRedirectNotice={
            protectedRedirectNotice || routeAccess.protectedNotice || null
          }
          profile={store.profile}
          firebaseUser={store.firebaseUser}
          authLoading={store.authLoading}
          authError={store.authError}
          theme={store.theme}
          onSetTheme={store.setThemeExplicit}
          onLoginGoogle={async (options) => {
            await store.loginWithGoogle(options);
            navigateAfterAuthentication();
          }}
          onLoginApple={async (options) => {
            await store.loginWithApple(options);
            navigateAfterAuthentication();
          }}
          onLoginEmail={async (email, pass) => {
            await store.loginWithEmail(email, pass);
            navigateAfterAuthentication();
          }}
          onSignupEmail={async (email, pass, name, consent) => {
            await store.signupWithEmail(email, pass, name, consent);
            navigateAfterAuthentication();
          }}
          onResendVerification={store.resendEmailVerificationLink}
          onCheckVerified={store.refreshVerificationStatus}
          onSendPasswordReset={store.sendPasswordResetLink}
          onLogout={handleLogout}
          onContinueAuthenticated={() => {
            navigateAfterAuthentication();
          }}
          registrationsOpen={store.featureFlags.registrationsOpen}
          maintenanceMode={store.featureFlags.maintenanceMode}
        />
        <OfflineIndicator />
      </div>
    );
  }

  if (previewOnboarding || appStage === 'onboarding') {
    return (
      <div className="looma-stage-enter">
        <Suspense fallback={<RouteSkeleton variant="generic" />}>
          <OnboardingFlow
            profile={store.profile}
            firebaseUser={store.firebaseUser}
            theme={store.theme}
            pushPermission={store.pushPermission}
            categories={store.categories}
            suggestedCreators={store.communityUsers}
            followedUserIds={store.followedUserIds}
            followersCount={store.profile.followersCount}
            onToggleFollow={store.toggleFollowUser}
            onSetTheme={store.setThemeExplicit}
            onEnablePush={store.enablePushNotifications}
            onSkip={async () => {
              await store.completeOnboarding({});
              setPreviewOnboarding(false);
              navigateAfterAuthentication();
            }}
            onComplete={async (data) => {
              await store.completeOnboarding(data);
              setPreviewOnboarding(false);
              navigateAfterAuthentication();
            }}
          />
        </Suspense>
        <OfflineIndicator />
      </div>
    );
  }

  const handleAppealSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingAppeal) return;
    setAppealError(null);
    setAppealSuccessNotice(null);
    setSubmittingAppeal(true);
    try {
      await store.submitModerationAppeal({
        reason: appealReason,
        targetId: store.profile.uid,
      });
      setAppealReason('');
      setAppealSuccessNotice('Your appeal has been submitted for moderator review.');
    } catch (err) {
      setAppealError(err instanceof Error ? err.message : 'Unable to submit appeal.');
    } finally {
      setSubmittingAppeal(false);
    }
  };

  if (store.memberModeration?.status === 'suspended' && !isUserAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
        <header className="h-16 px-4 md:px-8 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4">
          <LoomaLogo />
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Log Out</span>
          </button>
        </header>
        <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-8 md:py-12 space-y-6">
          <section
            data-testid="account-suspended-gate"
            className="rounded-2xl border border-rose-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <span className="inline-block px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 text-[11px] font-semibold">
                  Account Suspended
                </span>
                <h1 className="font-display text-xl sm:text-2xl font-bold mt-2">
                  Your account access is temporarily suspended
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {store.memberModeration.reason ||
                    'Your account has been suspended by a Looma moderator following a community safety review.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => openLegalDocument('guidelines')}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Read Community Guidelines
              </button>
            </div>

            <form onSubmit={handleAppealSubmit} className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <h2 className="text-sm font-bold">Submit a Moderation Appeal</h2>
              <textarea
                rows={3}
                value={appealReason}
                onChange={(e) => setAppealReason(e.target.value)}
                maxLength={600}
                placeholder="Explain why your account should be reinstated or clarify what happened..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
              />
              {appealError && (
                <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                  {appealError}
                </p>
              )}
              {appealSuccessNotice && (
                <p role="status" className="text-xs text-emerald-700 dark:text-emerald-300">
                  {appealSuccessNotice}
                </p>
              )}
              <button
                type="submit"
                disabled={submittingAppeal}
                className="min-h-[42px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {submittingAppeal ? 'Submitting Appeal...' : 'Submit Appeal'}
              </button>
            </form>

            {store.userAppeals.length > 0 && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Recent Appeals
                </h3>
                <div className="space-y-2">
                  {store.userAppeals.map((appeal) => (
                    <div
                      key={appeal.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold capitalize px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {appeal.status}
                        </span>
                        <span className="text-slate-400 tabular-nums">
                          {formatRelativeTime(appeal.createdAtMs)}
                        </span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300">{appeal.reason}</p>
                      {appeal.reviewerNote && (
                        <p className="text-slate-500 dark:text-slate-400">
                          Reviewer note: {appeal.reviewerNote}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </main>
        <OfflineIndicator />
      </div>
    );
  }

  const isMessageProfileFullScreen =
    activeTab === 'public-profile' && publicProfileReturnTab === 'messages';


  const normalRightRail = (
    <aside
      aria-label="Community creators and active conversations"
      className="hidden xl:flex xl:w-80 shrink-0 flex-col gap-4 sticky top-23"
    >
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-bold">Active Chats</h2>
          <button
            type="button"
            onClick={() => {
              selectWorkspaceTab('messages');
            }}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            Open all
          </button>
        </div>
        {store.threads.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
            No active conversations yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {store.threads.slice(0, 3).map((thread) => (
              <button
                key={thread.id}
                type="button"
                onClick={() => {
                  setActiveBusinessChatId(null);
                  setActiveChatId(thread.id);
                  selectWorkspaceTab('messages');
                }}
                className="w-full py-2.5 flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-xl px-1.5 transition-colors cursor-pointer"
              >
                <Avatar
                  src={thread.partnerAvatar}
                  name={thread.title}
                  size="sm"
                  online={
                    getThreadOnlineStatus(
                      thread,
                      store.profile.uid,
                      store.onlineUserIds
                    ).isOnline
                  }
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold truncate">{thread.title}</p>
                    <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                      {formatRelativeTime(thread.updatedAtMs)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {formatLastMessageSnippet(thread.lastMessageText)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <DeferredMount mode="idle" delayMs={220} fallback={<RightRailSkeleton />}>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <h2 className="font-display text-sm font-bold">Community Members</h2>
          {store.communityUsers.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-1">
              No other members have joined yet.
            </p>
          ) : (
            <div className="space-y-3">
              {store.communityUsers.slice(0, 4).map((creator) => (
                <div
                  key={creator.uid}
                  className="flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => handleOpenPublicProfile(creator.uid)}
                    aria-label={`View ${creator.displayName}'s profile`}
                    className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                  >
                    <Avatar
                      src={creator.avatarUrl}
                      name={creator.displayName}
                      size="sm"
                      online={isUserOnline(creator.uid, store.onlineUserIds)}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors inline-flex items-center gap-1 max-w-full">
                        <span className="truncate">{creator.displayName}</span>
                        {creator.isVerified && <VerifiedBadge size={12} />}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        @{creator.handle}
                        {creator.location ? ` · ${creator.location}` : ''}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenDm(creator)}
                    aria-label={`Message ${creator.displayName}`}
                    className="min-h-[36px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Chat</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </DeferredMount>
    </aside>
  );

  const renderAuthenticatedWorkspaceShell = () => {
    if (isBusinessMode && activeBusinessProfile && activeBusinessMembership) {
      const effectiveBusinessTab = sanitizeActiveTabForMode(activeTab, 'business');
      const role = activeMembershipRole || activeBusinessMembership.role;
      const targetBusinessSlug =
        effectiveBusinessTab === 'business-profile' && selectedBusinessSlug
          ? selectedBusinessSlug
          : activeBusinessProfile.slug;

      const businessRightRail = (
        <aside
          aria-label="Business page inbox and tools"
          className="hidden xl:flex xl:w-80 shrink-0 flex-col gap-4 sticky top-23"
        >
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold">Page Inbox</h2>
              <button
                type="button"
                onClick={() => selectWorkspaceTab('messages')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Open all
              </button>
            </div>
            {activeBusinessConversations.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                No customer inquiries yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeBusinessConversations.slice(0, 3).map((conv) => (
                  <button
                    key={conv.key}
                    type="button"
                    onClick={() => {
                      setActiveChatId(null);
                      setActiveBusinessChatId(conv.threadId || null);
                      selectWorkspaceTab('messages');
                    }}
                    className="w-full py-2.5 flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-xl px-1.5 transition-colors cursor-pointer"
                  >
                    <Avatar
                      src={conv.displayAvatar}
                      name={conv.displayName}
                      size="sm"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold truncate">{conv.displayName}</p>
                        <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                          {formatRelativeTime(conv.updatedAtMs)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {formatLastMessageSnippet(conv.snippet)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <h2 className="font-display text-sm font-bold">Page Identity</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              You are acting as{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {activeBusinessProfile.displayName}
              </span>{' '}
              (@{activeBusinessProfile.slug}). Posts, stories, comments, inbox, and notifications are scoped to this Business Page.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => selectWorkspaceTab('profile')}
                className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Manage Page
              </button>
              <button
                type="button"
                onClick={() => selectWorkspaceTab('marketplace')}
                className="min-h-[38px] px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                Marketplace
              </button>
            </div>
          </div>
        </aside>
      );

      return (
        <BusinessPlatformLayout
          key={`business:${activeProfileId}:${switchEpoch}`}
          profile={store.profile}
          businessProfile={activeBusinessProfile}
          role={role}
          activeTab={effectiveBusinessTab}
          unreadBusinessNotifications={unreadBusinessNotifications}
          unreadBusinessChats={unreadBusinessChats}
          theme={store.theme}
          searchQuery={feedSearchQuery}
          maintenanceMode={store.featureFlags.maintenanceMode}
          onSelectTab={(tab) => selectWorkspaceTab(tab)}
          onLogoClick={() => setBrandModalOpen(true)}
          onSearchChange={(query) => setFeedSearchQuery(query)}
          onSearchSubmit={(query) => openSearchRoute(query)}
          onToggleTheme={store.toggleTheme}
          onCreateBusiness={() => {
            setBusinessModalMode('create');
            setEditingBusinessProfile(null);
            setBusinessModalOpen(true);
          }}
          onLogout={handleLogout}
          rightRail={businessRightRail}
        >
          {effectiveBusinessTab === 'feed' && (
            <FeedView
              profile={store.profile}
              platformMode="business"
              activeBusinessProfile={
                accountCapabilities.business.publishBusinessPost
                  ? activeBusinessProfile
                  : null
              }
              posts={store.posts}
              canManageBusinessIds={canManageBusinessIds}
              storyGroups={store.storyGroups}
              commentsByPost={store.commentsByPost}
              likedPostIds={store.likedPostIds}
              bookmarkedPostIds={store.bookmarkedPostIds}
              followedUserIds={store.followedUserIds}
              shareThreads={[]}
              categories={store.categories}
              searchQuery={feedSearchQuery}
              onSearchQueryChange={setFeedSearchQuery}
              onOpenComposer={() => setComposerOpen(true)}
              onOpenStory={(group) => setActiveStoryAuthorId(group.authorId)}
              onOpenAddStory={() => {
                setStoryBusinessTarget(
                  accountCapabilities.business.publishBusinessStory
                    ? activeBusinessProfile
                    : null
                );
                setAddStoryOpen(true);
              }}
              onToggleLike={store.toggleLike}
              onToggleBookmark={store.toggleBookmark}
              onAddComment={store.addComment}
              onOpenComments={(post) => openPostCommentsRoute(post.id)}
              onUpdatePost={store.updatePost}
              onDeletePost={store.deletePost}
              onDeleteComment={store.deleteComment}
              onShareToStory={store.sharePostToStory}
              onShareToChat={async () => {}}
              onAuthorClick={(post) => {
                if (post.authorType === 'business' && post.authorHandle) {
                  openBusinessProfileRoute(post.authorHandle);
                }
              }}
              onMentionClick={handleOpenMention}
              onSelectHashtag={handleHashtagClick}
              storiesEnabled={store.featureFlags.storiesEnabled}
              onReportPost={async (post, category, reason) => {
                await store.submitContentReport({
                  targetType: 'post',
                  targetId: post.id,
                  targetAuthorUid: post.authorId,
                  targetSummary:
                    post.caption ||
                    post.mediaTitle ||
                    `Post by @${post.authorHandle}`,
                  category,
                  reason,
                });
              }}
            />
          )}

          {effectiveBusinessTab === 'search' && (
            <Suspense fallback={<RouteSkeleton variant="search" />}>
              <div className="max-w-4xl mx-auto px-4 md:px-6 py-5 md:py-7">
                <SearchView
                  initialQuery={feedSearchQuery}
                  users={[store.profile, ...store.communityUsers]}
                  businesses={store.allActiveBusinesses}
                  posts={store.posts}
                  savedHashtags={store.savedHashtags}
                  likedPostIds={store.likedPostIds}
                  bookmarkedPostIds={store.bookmarkedPostIds}
                  commentsByPost={store.commentsByPost}
                  shareThreads={[]}
                  categories={store.categories}
                  currentUserId={store.profile.uid}
                  canManageBusinessIds={canManageBusinessIds}
                  onBack={() => selectWorkspaceTab('feed')}
                  onQueryChange={(nextQ) => setFeedSearchQuery(nextQ)}
                  onOpenPublicProfile={() => {}}
                  onOpenBusinessProfile={openBusinessProfileRoute}
                  onOpenProduct={openProductDetailRoute}
                  onOpenComments={(post) => openPostCommentsRoute(post.id)}
                  onSelectHashtag={handleHashtagClick}
                  onToggleLike={store.toggleLike}
                  onToggleBookmark={store.toggleBookmark}
                  onAddComment={store.addComment}
                  onUpdatePost={store.updatePost}
                  onDeletePost={store.deletePost}
                  onDeleteComment={store.deleteComment}
                  onShareToStory={store.sharePostToStory}
                  onShareToChat={async () => {}}
                  onMentionClick={handleOpenMention}
                />
              </div>
            </Suspense>
          )}

          {effectiveBusinessTab === 'post-comments' && (
            <Suspense fallback={<RouteSkeleton variant="feed" />}>
              <div className="w-full max-w-3xl mx-auto flex-1 min-h-0 flex flex-col px-4 md:px-6 py-4 md:py-6 overflow-hidden">
                <CommentThreadView
                  post={activeCommentPost}
                  comments={
                    selectedCommentPostId
                      ? store.commentsByPost[selectedCommentPostId] || []
                      : []
                  }
                  currentProfile={store.profile}
                  platformMode="business"
                  activeBusinessProfile={activeBusinessProfile}
                  canCommentAsBusiness={accountCapabilities.business.commentAsBusiness}
                  onBack={() => selectWorkspaceTab('feed')}
                  onSubscribeComments={store.subscribePostComments}
                  onAddComment={store.addComment}
                  onUpdateComment={store.updateComment}
                  onDeleteComment={store.deleteComment}
                  onToggleCommentLike={store.toggleCommentLike}
                  onOpenAuthor={(post) => {
                    if (post.authorType === 'business' && post.authorHandle) {
                      openBusinessProfileRoute(post.authorHandle);
                    }
                  }}
                  onSelectHashtag={handleHashtagClick}
                  onMentionClick={handleOpenMention}
                />
              </div>
            </Suspense>
          )}

          {effectiveBusinessTab === 'marketplace' && (() => {
            const mktParams = new URLSearchParams(routeLocation.search || '');
            const viewParam = mktParams.get('view');
            const initialView =
              viewParam === 'orders'
                ? 'orders'
                : viewParam === 'inbox'
                  ? 'inbox'
                  : undefined;
            const initialCatalogMode = viewParam === 'map' ? 'map' : undefined;
            return (
              <Suspense fallback={<RouteSkeleton variant="marketplace" />}>
                <MarketplaceView
                  profile={store.profile}
                  knownUsers={[store.profile, ...store.allKnownChatUsers]}
                  followedUserIds={store.followedUserIds}
                  threads={[]}
                  accountEmail={store.firebaseUser?.email || null}
                  isAuthorized={store.isAuthorized}
                  isFirebaseBacked={
                    Boolean(store.firebaseUser) && !store.isLocalAutostart
                  }
                  initialStoreSlug={
                    mktParams.get('store') || mktParams.get('storeId') || null
                  }
                  initialView={initialView}
                  initialCatalogMode={initialCatalogMode}
                  marketplaceEnabled={store.featureFlags.marketplaceEnabled ?? true}
                  allBusinesses={store.allActiveBusinesses}
                  onMessageBusiness={handleMessageBusiness}
                  onMessageSeller={handleMarketplaceMessageSeller}
                  onToggleFollowSeller={(sellerUid) => store.toggleFollowUser(sellerUid)}
                  onOpenInbox={() => selectWorkspaceTab('messages')}
                  onOpenChatThread={() => selectWorkspaceTab('messages')}
                  onOpenSellerProfile={() => {}}
                  onOpenBusinessProfile={openBusinessProfileRoute}
                  onOpenProductDetail={openProductDetailRoute}
                  onRequireAuth={() => navigateToPath('/auth')}
                  canUseBusinessSellerTools={
                    accountCapabilities.business.fulfillSellerOrders ||
                    accountCapabilities.business.manageMarketplaceCatalog
                  }
                  manageableBusinessIds={accountCapabilities.manageableBusinessIds}
                />
              </Suspense>
            );
          })()}

          {effectiveBusinessTab === 'product-detail' && selectedProductId && (
            <Suspense fallback={<RouteSkeleton variant="product-detail" />}>
              <ProductDetailPage
                productId={selectedProductId}
                currentProfile={store.profile}
                accountEmail={store.firebaseUser?.email || null}
                isAuthorized={store.isAuthorized}
                isFirebaseBacked={
                  Boolean(store.firebaseUser) && !store.isLocalAutostart
                }
                onBack={() => selectWorkspaceTab('marketplace')}
                onViewOrders={() => navigateToPath('/marketplace?view=orders')}
                onRequireAuth={() => navigateToPath('/auth')}
                onOpenBusinessProfile={openBusinessProfileRoute}
                onMessageBusiness={handleMessageBusiness}
                onMessageSeller={handleMarketplaceMessageSeller}
              />
            </Suspense>
          )}

          {effectiveBusinessTab === 'messages' && (
            <Suspense fallback={<RouteSkeleton variant="messages" />}>
              <ChatView
                profile={store.profile}
                platformMode="business"
                activeBusinessProfile={activeBusinessProfile}
                memberships={memberships}
                managedBusinesses={businesses}
                allBusinesses={store.allActiveBusinesses}
                initialBusinessChatId={activeBusinessChatId}
                isAuthorized={store.isAuthorized}
                threads={[]}
                messagesByChat={store.messagesByChat}
                mutedChatIds={store.mutedChatIds}
                pushEnabled={store.pushEnabled}
                onlineUserIds={store.onlineUserIds}
                communityUsers={[]}
                chatUsers={[]}
                initialThreadId={null}
                isFirebaseBacked={
                  Boolean(store.firebaseUser) && !store.isLocalAutostart
                }
                typingByChat={store.typingByChat}
                readReceiptsByChat={store.readReceiptsByChat}
                onSubscribeThread={store.subscribeChatMessages}
                onSendMessage={store.sendChatMessage}
                onDeleteMessage={store.deleteChatMessage}
                onSetTyping={store.setTypingStatus}
                onMarkThreadRead={store.markThreadRead}
                onStartDirectThread={store.startDirectThread}
                onCreateGroupThread={store.createGroupThread}
                onAddParticipants={async (chatId, ids) => {
                  await store.addGroupParticipants(chatId, ids);
                }}
                onRemoveParticipant={async (chatId, uid) => {
                  await store.removeGroupParticipant(chatId, uid);
                }}
                onRenameGroup={async (chatId, nextTitle) => {
                  await store.renameGroupThread(chatId, nextTitle);
                }}
                onPromoteAdmin={async (chatId, uid) => {
                  await store.promoteGroupAdmin(chatId, uid);
                }}
                onToggleMuteChat={store.toggleMuteChat}
                onEnablePush={store.enablePushNotifications}
                onOpenPublicProfile={() => selectWorkspaceTab('feed')}
                onOpenBusinessProfile={(slug) => openBusinessProfileRoute(slug)}
                onOpenProduct={openProductDetailRoute}
                onStartCall={store.startCall}
                onStartInstantCall={store.startInstantCall}
                onReportChat={async (thread, category, reason) => {
                  await store.submitContentReport({
                    targetType: 'chat',
                    targetId: thread.id,
                    targetAuthorUid:
                      thread.partnerUid ||
                      thread.memberIds.find((id) => id !== store.profile.uid) ||
                      '',
                    targetSummary: `Chat: ${thread.title}`,
                    category,
                    reason,
                  });
                }}
                callsEnabled={false}
                voiceNotesEnabled={store.featureFlags.voiceNotesEnabled}
              />
            </Suspense>
          )}

          {effectiveBusinessTab === 'notifications' && (
            <Suspense fallback={<RouteSkeleton variant="notifications" />}>
              <NotificationsView
                profile={store.profile}
                notifications={[]}
                activeBusinessProfile={activeBusinessProfile}
                businessNotifications={businessNotifications}
                onMarkBusinessNotificationRead={markBusinessNotificationRead}
                onMarkAllBusinessNotificationsRead={markAllBusinessNotificationsRead}
                onDeleteBusinessNotification={deleteBusinessNotification}
                onDeleteSelectedBusinessNotifications={
                  deleteSelectedBusinessNotifications
                }
                onClearAllBusinessNotifications={clearAllBusinessNotifications}
                verifiedAuthorIds={Array.from(verifiedUidSet)}
                pushPermission={store.pushPermission}
                onEnablePush={store.enablePushNotifications}
                onMarkRead={() => {}}
                onMarkAllRead={() => {}}
                onDeleteNotification={async () => {}}
              />
            </Suspense>
          )}

          {(effectiveBusinessTab === 'profile' ||
            effectiveBusinessTab === 'business-profile') && (
            <Suspense fallback={<RouteSkeleton variant="profile" />}>
              <BusinessProfilePage
                platformMode="business"
                slug={targetBusinessSlug}
                initialSubTab={
                  searchParams?.get('tab') === 'shop' ||
                  searchParams?.get('tab') === 'team'
                    ? (searchParams.get('tab') as 'shop' | 'team')
                    : 'posts'
                }
                currentProfile={store.profile}
                isAuthorized={store.isAuthorized}
                memberships={memberships}
                canManageBusinessIds={canManageBusinessIds}
                posts={store.posts}
                storyGroups={store.storyGroups}
                commentsByPost={store.commentsByPost}
                likedPostIds={store.likedPostIds}
                bookmarkedPostIds={store.bookmarkedPostIds}
                shareThreads={[]}
                categories={store.categories}
                theme={store.theme}
                onSubmitVerificationRequest={(bp, reason, links, documentUrls) =>
                  store.submitVerificationRequest(reason, links, {
                    targetType: 'business',
                    businessProfile: bp,
                    documentUrls,
                  })
                }
                onResubmitVerificationRequest={(requestId, reason, links, documentUrls) =>
                  store.resubmitVerificationRequest(requestId, {
                    reason,
                    links,
                    documentUrls,
                  })
                }
                onBack={() => selectWorkspaceTab('feed')}
                onRequireAuth={() => navigateToPath('/auth')}
                onEditBusiness={(bp) => {
                  setBusinessModalMode('edit');
                  setEditingBusinessProfile(bp);
                  setBusinessModalOpen(true);
                }}
                onCreateBusinessPost={() => {
                  setComposerOpen(true);
                }}
                onOpenStory={(group) => setActiveStoryAuthorId(group.authorId)}
                onAddBusinessStory={(bp) => {
                  setStoryBusinessTarget(bp);
                  setAddStoryOpen(true);
                }}
                onMessageBusiness={(bp) => handleMessageBusiness(bp)}
                onOpenProduct={openProductDetailRoute}
                onToggleLike={store.toggleLike}
                onToggleBookmark={store.toggleBookmark}
                onAddComment={store.addComment}
                onOpenComments={(post) => openPostCommentsRoute(post.id)}
                onUpdatePost={store.updatePost}
                onDeletePost={store.deletePost}
                onDeleteComment={store.deleteComment}
                onShareToStory={store.sharePostToStory}
                onShareToChat={async () => {}}
                onReportPost={async (post, category, reason) => {
                  await store.submitContentReport({
                    targetType: 'post',
                    targetId: post.id,
                    targetAuthorUid: post.authorId,
                    targetSummary:
                      post.caption ||
                      post.mediaTitle ||
                      `Post by @${post.authorHandle}`,
                    category,
                    reason,
                  });
                }}
                onMentionClick={handleOpenMention}
                onSelectHashtag={handleHashtagClick}
              />
            </Suspense>
          )}
        </BusinessPlatformLayout>
      );
    }

    return (
      <NormalPlatformLayout
          key={`normal:${activeProfileId}:${switchEpoch}`}
          profile={store.profile}
          isUserAdmin={isUserAdmin}
          activeTab={activeTab}
          publicProfileReturnTab={publicProfileReturnTab}
          unreadNotifications={unreadCount}
          friendsCount={store.connections.friends.length}
          theme={store.theme}
          searchQuery={feedSearchQuery}
          maintenanceMode={store.featureFlags.maintenanceMode}
          memberModeration={store.memberModeration}
          userAppeals={store.userAppeals}
          activeToast={store.activeToast}
          onDismissToast={store.dismissToast}
          onSelectTab={(tab) => {
            selectWorkspaceTab(tab);
          }}
          onLogoClick={() => setBrandModalOpen(true)}
          onSearchChange={(query) => {
            setFeedSearchQuery(query);
          }}
          onSearchSubmit={(query) => {
            openSearchRoute(query);
          }}
          onOpenConnections={(tab) => openConnections(tab, null)}
          onToggleTheme={store.toggleTheme}
          onOpenAppealModal={() => {
            setAppealError(null);
            setAppealSuccessNotice(null);
            setAppealModalOpen(true);
          }}
          onCreateBusiness={() => {
            setBusinessModalMode('create');
            setEditingBusinessProfile(null);
            setBusinessModalOpen(true);
          }}
          onLogout={handleLogout}
          rightRail={normalRightRail}
        >

          {activeTab === 'feed' && (
            <FeedView
              profile={store.profile}
              platformMode={platformMode}
              activeBusinessProfile={
                platformMode === 'business' && accountCapabilities.business.publishBusinessPost
                  ? activeBusinessProfile
                  : null
              }
              posts={store.posts}
              canManageBusinessIds={canManageBusinessIds}
              storyGroups={store.storyGroups}
              commentsByPost={store.commentsByPost}
              likedPostIds={store.likedPostIds}
              bookmarkedPostIds={store.bookmarkedPostIds}
              followedUserIds={store.followedUserIds}
              shareThreads={store.threads}
              categories={store.categories}
              searchQuery={feedSearchQuery}
              onSearchQueryChange={setFeedSearchQuery}
              onOpenComposer={() => setComposerOpen(true)}
              onOpenStory={(group) => setActiveStoryAuthorId(group.authorId)}
              onOpenAddStory={() => {
                setStoryBusinessTarget(
                  platformMode === 'business' && accountCapabilities.business.publishBusinessStory
                    ? activeBusinessProfile
                    : null
                );
                setAddStoryOpen(true);
              }}
              onToggleLike={store.toggleLike}
              onToggleBookmark={store.toggleBookmark}
              onAddComment={store.addComment}
              onOpenComments={(post) => openPostCommentsRoute(post.id)}
              onUpdatePost={store.updatePost}
              onDeletePost={store.deletePost}
              onDeleteComment={store.deleteComment}
              onShareToStory={store.sharePostToStory}
              onShareToChat={handleSharePostToChat}
              onAuthorClick={(post) => {
                if (post.authorType === 'business' && post.authorHandle) {
                  openBusinessProfileRoute(post.authorHandle);
                  return;
                }
                handleOpenPublicProfile(post.authorId, post);
              }}
              onMentionClick={handleOpenMention}
              onSelectHashtag={handleHashtagClick}
              storiesEnabled={store.featureFlags.storiesEnabled}
              onReportPost={async (post, category, reason) => {
                await store.submitContentReport({
                  targetType: 'post',
                  targetId: post.id,
                  targetAuthorUid: post.authorId,
                  targetSummary: post.caption || post.mediaTitle || `Post by @${post.authorHandle}`,
                  category,
                  reason,
                });
              }}
            />
          )}

          {activeTab === 'search' && (
            <Suspense fallback={<RouteSkeleton variant="search" />}>
              <div className="max-w-4xl mx-auto px-4 md:px-6 py-5 md:py-7">
                <SearchView
                  initialQuery={feedSearchQuery}
                  users={[store.profile, ...store.communityUsers]}
                  businesses={store.allActiveBusinesses}
                  posts={store.posts}
                  savedHashtags={store.savedHashtags}
                  likedPostIds={store.likedPostIds}
                  bookmarkedPostIds={store.bookmarkedPostIds}
                  commentsByPost={store.commentsByPost}
                  shareThreads={store.threads}
                  categories={store.categories}
                  currentUserId={store.profile.uid}
                  canManageBusinessIds={canManageBusinessIds}
                  onBack={() =>
                    selectWorkspaceTab(
                      platformMode === 'business' && activeBusinessProfile
                        ? 'profile'
                        : 'feed'
                    )
                  }
                  onQueryChange={(nextQ) => setFeedSearchQuery(nextQ)}
                  onOpenPublicProfile={(uid) => handleOpenPublicProfile(uid, undefined, 'feed')}
                  onOpenBusinessProfile={openBusinessProfileRoute}
                  onOpenProduct={openProductDetailRoute}
                  onOpenComments={(post) => openPostCommentsRoute(post.id)}
                  onSelectHashtag={handleHashtagClick}
                  onToggleLike={store.toggleLike}
                  onToggleBookmark={store.toggleBookmark}
                  onAddComment={store.addComment}
                  onUpdatePost={store.updatePost}
                  onDeletePost={store.deletePost}
                  onDeleteComment={store.deleteComment}
                  onShareToStory={store.sharePostToStory}
                  onShareToChat={handleSharePostToChat}
                  onMentionClick={handleOpenMention}
                />
              </div>
            </Suspense>
          )}

          {activeTab === 'post-comments' && (
            <Suspense fallback={<RouteSkeleton variant="feed" />}>
              <div className="w-full max-w-3xl mx-auto flex-1 min-h-0 flex flex-col px-4 md:px-6 py-4 md:py-6 overflow-hidden">
                <CommentThreadView
                  post={activeCommentPost}
                  comments={
                    selectedCommentPostId
                      ? store.commentsByPost[selectedCommentPostId] || []
                      : []
                  }
                  currentProfile={store.profile}
                  platformMode={platformMode}
                  activeBusinessProfile={activeBusinessProfile}
                  canCommentAsBusiness={accountCapabilities.business.commentAsBusiness}
                  onBack={() => {
                    if (typeof window !== 'undefined' && window.history.length > 1) {
                      window.history.back();
                    } else {
                      selectWorkspaceTab(
                        platformMode === 'business' && activeBusinessProfile
                          ? 'profile'
                          : 'feed'
                      );
                    }
                  }}
                  onSubscribeComments={store.subscribePostComments}
                  onAddComment={store.addComment}
                  onUpdateComment={store.updateComment}
                  onDeleteComment={store.deleteComment}
                  onToggleCommentLike={store.toggleCommentLike}
                  onOpenAuthor={(post) => {
                    if (post.authorType === 'business' && post.authorHandle) {
                      openBusinessProfileRoute(post.authorHandle);
                    } else {
                      handleOpenPublicProfile(post.authorId, post);
                    }
                  }}
                  onSelectHashtag={handleHashtagClick}
                  onMentionClick={handleOpenMention}
                />
              </div>
            </Suspense>
          )}

          {activeTab === 'business-profile' && selectedBusinessSlug && (
            <Suspense fallback={<RouteSkeleton variant="profile" />}>
              <BusinessProfilePage
                slug={selectedBusinessSlug}
                initialSubTab={
                  searchParams?.get('tab') === 'shop' || searchParams?.get('tab') === 'team'
                    ? (searchParams.get('tab') as 'shop' | 'team')
                    : 'posts'
                }
                currentProfile={store.profile}
                isAuthorized={store.isAuthorized}
                memberships={memberships}
                canManageBusinessIds={canManageBusinessIds}
                posts={store.posts}
                storyGroups={store.storyGroups}
                commentsByPost={store.commentsByPost}
                likedPostIds={store.likedPostIds}
                bookmarkedPostIds={store.bookmarkedPostIds}
                shareThreads={store.threads}
                categories={store.categories}
                theme={store.theme}
                onSubmitVerificationRequest={(bp, reason, links, documentUrls) =>
                  store.submitVerificationRequest(reason, links, {
                    targetType: 'business',
                    businessProfile: bp,
                    documentUrls,
                  })
                }
                onResubmitVerificationRequest={(requestId, reason, links, documentUrls) =>
                  store.resubmitVerificationRequest(requestId, {
                    reason,
                    links,
                    documentUrls,
                  })
                }
                onBack={() =>
                  selectWorkspaceTab(
                    platformMode === 'business' && activeBusinessProfile
                      ? 'profile'
                      : 'feed'
                  )
                }
                onRequireAuth={() => navigateToPath('/auth')}
                onEditBusiness={(bp) => {
                  setBusinessModalMode('edit');
                  setEditingBusinessProfile(bp);
                  setBusinessModalOpen(true);
                }}
                onCreateBusinessPost={(bp) => {
                  switchToBusiness(bp.id);
                  setComposerOpen(true);
                }}
                onOpenStory={(group) => setActiveStoryAuthorId(group.authorId)}
                onAddBusinessStory={(bp) => {
                  setStoryBusinessTarget(bp);
                  setAddStoryOpen(true);
                }}
                onMessageBusiness={(bp) => handleMessageBusiness(bp)}
                onMessageOwner={async (ownerUid, businessName) => {
                  if (!ownerUid || ownerUid === store.profile.uid) return;
                  const target =
                    store.allKnownChatUsers.find((u) => u.uid === ownerUid) ||
                    (await store.fetchPublicUserProfile(ownerUid));
                  if (target) {
                    const thread = await store.startDirectThread(target);
                    setActiveBusinessChatId(null);
                    setActiveChatId(thread.id);
                    selectWorkspaceTab('messages');
                  } else {
                    setProtectedRedirectNotice(`Chat unavailable for ${businessName}.`);
                  }
                }}
                onOpenProduct={openProductDetailRoute}
                onToggleLike={store.toggleLike}
                onToggleBookmark={store.toggleBookmark}
                onAddComment={store.addComment}
                onOpenComments={(post) => openPostCommentsRoute(post.id)}
                onUpdatePost={store.updatePost}
                onDeletePost={store.deletePost}
                onDeleteComment={store.deleteComment}
                onShareToStory={store.sharePostToStory}
                onShareToChat={handleSharePostToChat}
                onReportPost={async (post, category, reason) => {
                  await store.submitContentReport({
                    targetType: 'post',
                    targetId: post.id,
                    targetAuthorUid: post.authorId,
                    targetSummary: post.caption || post.mediaTitle || `Post by @${post.authorHandle}`,
                    category,
                    reason,
                  });
                }}
                onMentionClick={handleOpenMention}
                onSelectHashtag={handleHashtagClick}
              />
            </Suspense>
          )}

          {activeTab === 'marketplace' && (() => {
            const mktParams = new URLSearchParams(routeLocation.search || '');
            const viewParam = mktParams.get('view');
            const initialView =
              viewParam === 'orders'
                ? 'orders'
                : viewParam === 'inbox'
                  ? 'inbox'
                  : undefined;
            const initialCatalogMode = viewParam === 'map' ? 'map' : undefined;
            return (
              <Suspense fallback={<RouteSkeleton variant="marketplace" />}>
                <MarketplaceView
                  profile={store.profile}
                  knownUsers={[store.profile, ...store.allKnownChatUsers]}
                  followedUserIds={store.followedUserIds}
                  threads={store.threads}
                  accountEmail={store.firebaseUser?.email || null}
                  isAuthorized={store.isAuthorized}
                  isFirebaseBacked={
                    Boolean(store.firebaseUser) && !store.isLocalAutostart
                  }
                  initialStoreSlug={
                    mktParams.get('store') || mktParams.get('storeId') || null
                  }
                  initialView={initialView}
                  initialCatalogMode={initialCatalogMode}
                  marketplaceEnabled={store.featureFlags.marketplaceEnabled ?? true}
                  allBusinesses={store.allActiveBusinesses}
                  onMessageBusiness={handleMessageBusiness}
                  onMessageSeller={handleMarketplaceMessageSeller}
                  onToggleFollowSeller={(sellerUid) => store.toggleFollowUser(sellerUid)}
                  onOpenInbox={() => {
                    selectWorkspaceTab('messages');
                  }}
                  onOpenChatThread={(threadId) => {
                    setActiveBusinessChatId(null);
                    if (threadId) {
                      setActiveChatId(threadId);
                    }
                    selectWorkspaceTab('messages');
                  }}
                  onOpenSellerProfile={(sellerUid) =>
                    handleOpenPublicProfile(sellerUid, undefined, 'marketplace')
                  }
                  onOpenBusinessProfile={openBusinessProfileRoute}
                  onOpenProductDetail={openProductDetailRoute}
                  onRequireAuth={() => navigateToPath('/auth')}
                  canUseBusinessSellerTools={
                    accountCapabilities.business.fulfillSellerOrders ||
                    accountCapabilities.business.manageMarketplaceCatalog
                  }
                  manageableBusinessIds={accountCapabilities.manageableBusinessIds}
                />
              </Suspense>
            );
          })()}

          {activeTab === 'product-detail' && selectedProductId && (
            <Suspense fallback={<RouteSkeleton variant="product-detail" />}>
              <ProductDetailPage
                productId={selectedProductId}
                currentProfile={store.profile}
                accountEmail={store.firebaseUser?.email || null}
                isAuthorized={store.isAuthorized}
                isFirebaseBacked={
                  Boolean(store.firebaseUser) && !store.isLocalAutostart
                }
                onBack={() => selectWorkspaceTab('marketplace')}
                onViewOrders={() => navigateToPath('/marketplace?view=orders')}
                onRequireAuth={() => navigateToPath('/auth')}
                onOpenBusinessProfile={openBusinessProfileRoute}
                onMessageBusiness={handleMessageBusiness}
                onMessageSeller={handleMarketplaceMessageSeller}
              />
            </Suspense>
          )}

          {activeTab === 'public-profile' && selectedPublicProfile && (() => {
            const liveCreator =
              resolveLiveProfile(
                selectedPublicProfile,
                store.profile,
                store.allKnownChatUsers
              ) || selectedPublicProfile;
            const creatorConnections = getConnectionsForUser(liveCreator);
            return (
              <Suspense fallback={<RouteSkeleton variant="profile" />}>
                <PublicProfileView
                  creator={liveCreator}
                  currentUserId={store.profile.uid}
                  canManageBusinessIds={canManageBusinessIds}
                  loading={loadingPublicProfile}
                  fullScreen={isMessageProfileFullScreen}
                  ownerBusinesses={publicProfileBusinesses}
                  loadingBusinesses={loadingPublicBusinesses}
                  onOpenBusinessProfile={openBusinessProfileRoute}
                  onOpenBusinessShop={(slug) => openBusinessProfileRoute(slug, 'shop')}
                  isFollowing={store.followedUserIds.includes(
                    liveCreator.uid
                  )}
                  followersCount={creatorConnections.followers.length}
                  followingCount={creatorConnections.following.length}
                  friendsCount={creatorConnections.friends.length}
                  posts={store.posts}
                  categories={store.categories}
                  likedPostIds={store.likedPostIds}
                  bookmarkedPostIds={store.bookmarkedPostIds}
                  commentsByPost={store.commentsByPost}
                  shareThreads={store.threads}
                  backLabel={
                    publicProfileReturnTab === 'connections'
                      ? 'Back to Connections'
                      : publicProfileReturnTab === 'profile'
                        ? 'Back to Profile'
                        : publicProfileReturnTab === 'messages'
                          ? 'Back to Messages'
                          : publicProfileReturnTab === 'marketplace'
                            ? 'Back to Marketplace'
                            : 'Back to Feed'
                  }
                  onToggleFollow={store.toggleFollowUser}
                  onMessage={handleOpenDm}
                  onStartCallWithUser={store.startCallWithUser}
                  onOpenConnections={(tab) =>
                    openConnections(tab, liveCreator)
                  }
                  onBack={() => selectWorkspaceTab(publicProfileReturnTab)}
                  onToggleLike={store.toggleLike}
                  onToggleBookmark={store.toggleBookmark}
                  onAddComment={store.addComment}
                  onOpenComments={(post) => openPostCommentsRoute(post.id)}
                  onUpdatePost={store.updatePost}
                  onDeletePost={store.deletePost}
                  onDeleteComment={store.deleteComment}
                  onShareToStory={store.sharePostToStory}
                  onShareToChat={handleSharePostToChat}
                  onMentionClick={handleOpenMention}
                  onSelectHashtag={handleHashtagClick}
                  callsEnabled={store.featureFlags.callsEnabled}
                  storiesEnabled={store.featureFlags.storiesEnabled}
                  onReportPost={async (post, category, reason) => {
                    await store.submitContentReport({
                      targetType: 'post',
                      targetId: post.id,
                      targetAuthorUid: post.authorId,
                      targetSummary: post.caption || post.mediaTitle || `Post by @${post.authorHandle}`,
                      category,
                      reason,
                    });
                  }}
                  onReportUser={async (creator, category, reason) => {
                    await store.submitContentReport({
                      targetType: 'user',
                      targetId: creator.uid,
                      targetAuthorUid: creator.uid,
                      targetSummary: `${creator.displayName} (@${creator.handle})`,
                      category,
                      reason,
                    });
                  }}
                />
              </Suspense>
            );
          })()}

          {activeTab === 'messages' && (
            <Suspense fallback={<RouteSkeleton variant="messages" />}>
              <ChatView
                profile={store.profile}
                platformMode="normal"
                activeBusinessProfile={null}
                memberships={memberships}
                managedBusinesses={businesses}
                allBusinesses={store.allActiveBusinesses}
                initialBusinessChatId={activeBusinessChatId}
                isAuthorized={store.isAuthorized}
                threads={store.threads}
                messagesByChat={store.messagesByChat}
                mutedChatIds={store.mutedChatIds}
                pushEnabled={store.pushEnabled}
                onlineUserIds={store.onlineUserIds}
                communityUsers={store.communityUsers}
                chatUsers={store.allKnownChatUsers}
                initialThreadId={activeChatId}
                isFirebaseBacked={
                  Boolean(store.firebaseUser) && !store.isLocalAutostart
                }
                typingByChat={store.typingByChat}
                readReceiptsByChat={store.readReceiptsByChat}
                onSubscribeThread={store.subscribeChatMessages}
                onSendMessage={store.sendChatMessage}
                onDeleteMessage={store.deleteChatMessage}
                onSetTyping={store.setTypingStatus}
                onMarkThreadRead={store.markThreadRead}
                onStartDirectThread={store.startDirectThread}
                onCreateGroupThread={store.createGroupThread}
                onAddParticipants={async (chatId, ids) => {
                  await store.addGroupParticipants(chatId, ids);
                }}
                onRemoveParticipant={async (chatId, uid) => {
                  await store.removeGroupParticipant(chatId, uid);
                }}
                onRenameGroup={async (chatId, nextTitle) => {
                  await store.renameGroupThread(chatId, nextTitle);
                }}
                onPromoteAdmin={async (chatId, uid) => {
                  await store.promoteGroupAdmin(chatId, uid);
                }}
                onToggleMuteChat={store.toggleMuteChat}
                onEnablePush={store.enablePushNotifications}
                onOpenPublicProfile={(uid) =>
                  handleOpenPublicProfile(uid, undefined, 'messages')
                }
                onOpenBusinessProfile={openBusinessProfileRoute}
                onOpenProduct={openProductDetailRoute}
                onStartCall={store.startCall}
                onStartInstantCall={store.startInstantCall}
                onReportChat={async (thread, category, reason) => {
                  await store.submitContentReport({
                    targetType: 'chat',
                    targetId: thread.id,
                    targetAuthorUid:
                      thread.partnerUid ||
                      thread.memberIds.find((id) => id !== store.profile.uid) ||
                      '',
                    targetSummary: `${thread.isGroup ? 'Group' : 'Direct'} chat: ${thread.title}`,
                    category,
                    reason,
                  });
                }}
                callsEnabled={store.featureFlags.callsEnabled}
                voiceNotesEnabled={store.featureFlags.voiceNotesEnabled}
              />
            </Suspense>
          )}

          {activeTab === 'notifications' && (
            <Suspense fallback={<RouteSkeleton variant="notifications" />}>
              <NotificationsView
                profile={store.profile}
                notifications={activityNotifications}
                activeBusinessProfile={activeBusinessProfile}
                businessNotifications={businessNotifications}
                onMarkBusinessNotificationRead={markBusinessNotificationRead}
                onMarkAllBusinessNotificationsRead={markAllBusinessNotificationsRead}
                verifiedAuthorIds={Array.from(verifiedUidSet)}
                pushPermission={store.pushPermission}
                onEnablePush={store.enablePushNotifications}
                onMarkRead={(id) => {
                  const targetNotif = activityNotifications.find((n) => n.id === id);
                  if (targetNotif?.isAnnouncement) {
                    const annId = targetNotif.announcementId || extractAnnouncementIdFromNotificationId(id);
                    if (annId) {
                      persistReadAnnouncements([annId]);
                    }
                  } else {
                    store.markNotificationRead(id);
                  }
                }}
                onMarkAllRead={() => {
                  const activeAnnIds = activityNotifications
                    .map((item) => item.announcementId)
                    .filter((id): id is string => Boolean(id));
                  if (activeAnnIds.length > 0) {
                    persistReadAnnouncements(activeAnnIds);
                  }
                  store.markAllNotificationsRead();
                }}
                onDeleteNotification={(id) => {
                  const targetNotif = activityNotifications.find((n) => n.id === id);
                  if (targetNotif?.isAnnouncement) {
                    const annId = targetNotif.announcementId || extractAnnouncementIdFromNotificationId(id);
                    if (annId) {
                      persistDeletedAnnouncements([annId]);
                    }
                  } else {
                    return store.deleteNotification(id);
                  }
                }}
                onClearAllNotifications={async () => {
                  const activeAnnIds = activityNotifications
                    .map((item) => item.announcementId)
                    .filter((id): id is string => Boolean(id));
                  if (activeAnnIds.length > 0) {
                    persistDeletedAnnouncements(activeAnnIds);
                  }
                  await store.clearAllNotifications();
                }}
              />
            </Suspense>
          )}

          {activeTab === 'business-workspace' && !accountCapabilities.business.viewBusinessWorkspace && (
            <section
              data-testid="business-workspace-blocked"
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 mx-auto flex items-center justify-center">
                <Building2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Business Workspace Requires a Business Profile
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Personal accounts have access to personal feed, stories, messaging, and Marketplace shopping, while business tools require an active Business Profile.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => selectWorkspaceTab('feed')}
                  className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Return to Feed
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBusinessModalMode('create');
                    setEditingBusinessProfile(null);
                    setBusinessModalOpen(true);
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Create Business Profile
                </button>
              </div>
            </section>
          )}

          {(activeTab === 'profile' ||
            (activeTab === 'business-workspace' &&
              accountCapabilities.business.viewBusinessWorkspace)) && (
            platformMode === 'business' && activeBusinessProfile ? (
              <Suspense fallback={<RouteSkeleton variant="profile" />}>
                <BusinessProfilePage
                  slug={activeBusinessProfile.slug}
                  currentProfile={store.profile}
                  isAuthorized={store.isAuthorized}
                  memberships={memberships}
                  canManageBusinessIds={canManageBusinessIds}
                  posts={store.posts}
                  storyGroups={store.storyGroups}
                  commentsByPost={store.commentsByPost}
                  likedPostIds={store.likedPostIds}
                  bookmarkedPostIds={store.bookmarkedPostIds}
                  shareThreads={store.threads}
                  categories={store.categories}
                  theme={store.theme}
                  onOpenPersonalProfile={() => {
                    switchToNormal();
                    selectWorkspaceTab('profile');
                  }}
                  onOpenConnections={() => openConnections('friends', null)}
                  onOpenSettings={() => selectWorkspaceTab('settings')}
                  onSubmitVerificationRequest={(bp, reason, links, documentUrls) =>
                    store.submitVerificationRequest(reason, links, {
                      targetType: 'business',
                      businessProfile: bp,
                      documentUrls,
                    })
                  }
                  onResubmitVerificationRequest={(requestId, reason, links, documentUrls) =>
                    store.resubmitVerificationRequest(requestId, {
                      reason,
                      links,
                      documentUrls,
                    })
                  }
                  onBack={() => selectWorkspaceTab('feed')}
                  onRequireAuth={() => navigateToPath('/auth')}
                  onEditBusiness={(bp) => {
                    setBusinessModalMode('edit');
                    setEditingBusinessProfile(bp);
                    setBusinessModalOpen(true);
                  }}
                  onCreateBusinessPost={() => {
                    setComposerOpen(true);
                  }}
                  onOpenStory={(group) => setActiveStoryAuthorId(group.authorId)}
                  onAddBusinessStory={(bp) => {
                    setStoryBusinessTarget(bp);
                    setAddStoryOpen(true);
                  }}
                  onMessageBusiness={(bp) => handleMessageBusiness(bp)}
                  onOpenProduct={openProductDetailRoute}
                  onToggleLike={store.toggleLike}
                  onToggleBookmark={store.toggleBookmark}
                  onAddComment={store.addComment}
                  onOpenComments={(post) => openPostCommentsRoute(post.id)}
                  onUpdatePost={store.updatePost}
                  onDeletePost={store.deletePost}
                  onDeleteComment={store.deleteComment}
                  onShareToStory={store.sharePostToStory}
                  onShareToChat={handleSharePostToChat}
                  onReportPost={async (post, category, reason) => {
                    await store.submitContentReport({
                      targetType: 'post',
                      targetId: post.id,
                      targetAuthorUid: post.authorId,
                      targetSummary: post.caption || post.mediaTitle || `Post by @${post.authorHandle}`,
                      category,
                      reason,
                    });
                  }}
                  onMentionClick={handleOpenMention}
                  onSelectHashtag={handleHashtagClick}
                />
              </Suspense>
            ) : (
              <Suspense fallback={<RouteSkeleton variant="profile" />}>
                <ProfileView
                  profile={store.profile}
                  posts={store.posts}
                  canManageBusinessIds={canManageBusinessIds}
                  categories={store.categories}
                  followersCount={store.connections.followers.length}
                  followingCount={store.connections.following.length}
                  friendsCount={store.connections.friends.length}
                  likedPostIds={store.likedPostIds}
                  bookmarkedPostIds={store.bookmarkedPostIds}
                  commentsByPost={store.commentsByPost}
                  shareThreads={store.threads}
                  onToggleLike={store.toggleLike}
                  onToggleBookmark={store.toggleBookmark}
                  onAddComment={store.addComment}
                  onOpenComments={(post) => openPostCommentsRoute(post.id)}
                  onUpdatePost={store.updatePost}
                  onDeletePost={store.deletePost}
                  onDeleteComment={store.deleteComment}
                  onShareToStory={store.sharePostToStory}
                  onShareToChat={handleSharePostToChat}
                  onOpenSettings={() => selectWorkspaceTab('settings')}
                  onOpenConnections={(tab) => openConnections(tab, null)}
                  onAuthorClick={(post) => {
                    if (post.authorType === 'business' && post.authorHandle) {
                      openBusinessProfileRoute(post.authorHandle);
                      return;
                    }
                    handleOpenPublicProfile(post.authorId, post, 'profile');
                  }}
                  onMentionClick={handleOpenMention}
                  onSelectHashtag={handleHashtagClick}
                  storiesEnabled={store.featureFlags.storiesEnabled}
                  onReportPost={async (post, category, reason) => {
                    await store.submitContentReport({
                      targetType: 'post',
                      targetId: post.id,
                      targetAuthorUid: post.authorId,
                      targetSummary: post.caption || post.mediaTitle || `Post by @${post.authorHandle}`,
                      category,
                      reason,
                    });
                  }}
                />
              </Suspense>
            )
          )}

          {activeTab === 'connections' && (() => {
            const liveConnectionsOwner = resolveLiveProfile(
              connectionsOwner,
              store.profile,
              store.allKnownChatUsers
            );
            const viewingOther =
              liveConnectionsOwner &&
              liveConnectionsOwner.uid !== store.profile.uid;
            const activeConnections = viewingOther
              ? getConnectionsForUser(liveConnectionsOwner)
              : store.connections;
            return (
              <Suspense fallback={<RouteSkeleton variant="profile" />}>
                <ConnectionsView
                  initialTab={connectionsTab}
                  targetUser={viewingOther ? liveConnectionsOwner : null}
                  currentUserId={store.profile.uid}
                  followers={activeConnections.followers}
                  following={activeConnections.following}
                  friends={activeConnections.friends}
                  followerIds={store.followerUserIds}
                  followedUserIds={store.followedUserIds}
                  onBack={() => {
                    if (viewingOther) {
                      setSelectedPublicProfile(liveConnectionsOwner);
                      setActiveTab('public-profile');
                    } else {
                      selectWorkspaceTab('profile');
                    }
                  }}
                  onToggleFollow={store.toggleFollowUser}
                  onMessage={handleOpenDm}
                  onOpenPublicProfile={(person) => {
                    if (person.uid === store.profile.uid) {
                      selectWorkspaceTab('profile');
                      return;
                    }
                    handleOpenPublicProfile(person.uid, undefined, 'connections');
                  }}
                />
              </Suspense>
            );
          })()}

          {activeTab === 'settings' && (
            <Suspense fallback={<RouteSkeleton variant="generic" />}>
              <ProfileSettingsView
                profile={store.profile}
                privateSettings={store.privateSettings}
                accountEmail={store.firebaseUser?.email || null}
                theme={store.theme}
                pushPermission={store.pushPermission}
                categories={store.categories}
                onSetTheme={store.setThemeExplicit}
                onEnablePush={store.enablePushNotifications}
                onLogout={handleLogout}
                onOpenLegal={openLegalDocument}
                onDeleteAccount={async () => {
                  await store.deleteAccount();
                  setPreviewOnboarding(false);
                  setAuthMode('signin');
                  setActiveTab('feed');
                  setFeedSearchQuery('');
                  setActiveChatId(null);
                  setSelectedPublicProfile(null);
                  setConnectionsOwner(null);
                  setRemoteOtherConnections(null);
                  navigateToPath('/auth', true);
                }}
                onUpdateProfile={store.updateProfile}
                onUpdatePrivateSettings={store.updatePrivateSettings}
                onBack={() => selectWorkspaceTab('profile')}
                userVerificationRequest={store.currentUserVerificationRequest}
                onSubmitVerificationRequest={(reason, links, documentUrls) =>
                  store.submitVerificationRequest(reason, links, {
                    targetType: 'personal',
                    documentUrls,
                  })
                }
                onResubmitVerificationRequest={(requestId, reason, links, documentUrls) =>
                  store.resubmitVerificationRequest(requestId, {
                    reason,
                    links,
                    documentUrls,
                  })
                }
              />
            </Suspense>
          )}
        </NormalPlatformLayout>
    );
  };

  return (
    <>
      {renderAuthenticatedWorkspaceShell()}
      {composerOpen && (
        <Suspense fallback={null}>
          <CreatePostModal
            open={composerOpen}
            profile={store.profile}
            activeBusinessProfile={
              isBusinessMode && accountCapabilities.business.publishBusinessPost
                ? activeBusinessProfile
                : null
            }
            canPublishAsBusiness={
              isBusinessMode && accountCapabilities.business.publishBusinessPost
            }
            communityUsers={isBusinessMode ? [] : store.communityUsers}
            savedHashtags={store.savedHashtags}
            categories={store.categories}
            voiceNotesEnabled={store.featureFlags.voiceNotesEnabled}
            onSaveHashtag={store.saveHashtag}
            onClose={() => setComposerOpen(false)}
            onCreatePost={async (caption, category, imageUrl, extra) => {
              await store.createPost(caption, category, imageUrl, extra);
              if (activeTab === 'profile' || activeTab === 'business-profile') {
                selectWorkspaceTab(activeTab);
              } else {
                selectWorkspaceTab('feed');
              }
            }}
          />
        </Suspense>
      )}

      {businessModalOpen && (
        <Suspense fallback={null}>
          <BusinessProfileModal
            open={businessModalOpen}
            mode={businessModalMode}
            initialProfile={editingBusinessProfile}
            personalProfile={store.profile}
            onClose={() => {
              setBusinessModalOpen(false);
              setEditingBusinessProfile(null);
            }}
            onSaved={(savedProfile) => {
              switchToBusiness(savedProfile.id);
              setBusinessModalOpen(false);
              setEditingBusinessProfile(null);
            }}
          />
        </Suspense>
      )}

      {Boolean(activeStoryAuthorId) && (
        <Suspense fallback={null}>
          <StoryViewerModal
            groups={store.storyGroups}
            activeAuthorId={activeStoryAuthorId}
            currentUid={store.profile.uid}
            canManageBusinessIds={canManageBusinessIds}
            storyAds={storyAds}
            hiddenAdIds={hiddenStoryAdIds}
            onHideAd={(ad) => {
              const nextHidden = persistHiddenAdId(ad.campaignId);
              setHiddenStoryAdIds(new Set(nextHidden));
              setStoryAds((prev) =>
                prev.filter((item) => item.campaignId !== ad.campaignId)
              );
            }}
            onClose={() => setActiveStoryAuthorId(null)}
            onSelectAuthor={(authorId) => setActiveStoryAuthorId(authorId)}
            onMarkViewed={store.markStoryViewed}
            onOpenAuthorProfile={(group) => {
              if (group.authorType === 'business' && group.authorHandle) {
                openBusinessProfileRoute(group.authorHandle);
              } else {
                handleOpenPublicProfile(group.authorId);
              }
            }}
            onReplyToStory={handleReplyToStory}
            onDeleteStory={store.deleteStory}
          />
        </Suspense>
      )}

      {addStoryOpen && (
        <Suspense fallback={null}>
          <AddStoryModal
            open={addStoryOpen}
            activeBusinessProfile={
              accountCapabilities.business.publishBusinessStory
                ? storyBusinessTarget ||
                  (isBusinessMode ? activeBusinessProfile : null)
                : null
            }
            canPublishAsBusiness={accountCapabilities.business.publishBusinessStory}
            onClose={() => {
              setAddStoryOpen(false);
              setStoryBusinessTarget(null);
            }}
            onCreateStory={async (caption, imageUrl, chosenBusinessProfile) => {
              const targetBiz = accountCapabilities.business.publishBusinessStory
                ? chosenBusinessProfile ?? null
                : null;
              await store.addStory(caption, imageUrl, {
                businessAuthor: targetBiz
                  ? {
                      id: targetBiz.id,
                      slug: targetBiz.slug,
                      displayName: targetBiz.displayName,
                      logoUrl: targetBiz.logoUrl,
                      verified: targetBiz.verified,
                    }
                  : null,
              });
              setStoryBusinessTarget(null);
            }}
          />
        </Suspense>
      )}

      {brandModalOpen && (
        <Suspense fallback={null}>
          <BrandLogoModal
            open={brandModalOpen}
            onClose={() => setBrandModalOpen(false)}
            onGoToFeed={() =>
              selectWorkspaceTab(isBusinessMode ? 'business-workspace' : 'feed')
            }
          />
        </Suspense>
      )}

      {appealModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Submit moderation appeal"
          data-testid="moderation-appeal-modal"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold">Submit Moderation Appeal</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Request a review of your account restriction
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAppealModalOpen(false)}
                aria-label="Close appeal modal"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleAppealSubmit} className="p-5 space-y-4">
              <textarea
                rows={4}
                value={appealReason}
                onChange={(e) => setAppealReason(e.target.value)}
                maxLength={600}
                placeholder="Explain why this restriction should be lifted..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
              />
              {appealError && (
                <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                  {appealError}
                </p>
              )}
              {appealSuccessNotice && (
                <p role="status" className="text-xs text-emerald-700 dark:text-emerald-300">
                  {appealSuccessNotice}
                </p>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAppealModalOpen(false)}
                  className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={submittingAppeal}
                  className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {submittingAppeal ? 'Submitting...' : 'Submit Appeal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {store.callSession && (
        <Suspense fallback={null}>
          <CallRoomModal
            session={store.callSession}
            profile={store.profile}
            verifiedUserIds={Array.from(verifiedUidSet)}
            isLocalAutostart={store.isLocalAutostart}
            onEndCall={store.endCall}
            onToggleMute={store.toggleCallMute}
            onToggleVideo={store.toggleCallVideo}
            onToggleScreenShare={store.toggleCallScreenShare}
            onPublishPeerSession={store.publishCallPeerSession}
            onSubscribeCallPeers={store.subscribeCallPeers}
          />
        </Suspense>
      )}

      {store.incomingCallInvite && (
        <Suspense fallback={null}>
          <IncomingCallModal
            invite={store.incomingCallInvite}
            callerVerified={verifiedUidSet.has(store.incomingCallInvite.callerId)}
            onAccept={store.acceptIncomingCall}
            onDecline={store.declineIncomingCall}
          />
        </Suspense>
      )}

      <OfflineIndicator />
      {isTransitioning && <OrbitSyncOverlay />}
    </>
  );
}
