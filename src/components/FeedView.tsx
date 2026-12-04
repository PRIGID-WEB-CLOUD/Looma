import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import type { BusinessProfile, PlatformMode } from '../types/business';
import type {
  ChatThread,
  FeedFilter,
  FeedSortOrder,
  Post,
  PostCategory,
  PostComment,
  StoryGroup,
  UserProfile,
} from '../types/social';
import {
  filterAndSortFeed,
  filterMediaPosts,
  mergeCategoryNames,
  normalizeHashtag,
  POST_CATEGORIES,
} from '../utils/socialLogic';
import { planVideoPreloadTargets } from '../utils/performanceLogic';
import { syncVideoPreloadHints } from '../utils/routePrefetch';
import {
  computeRequiredFeedAdSlots,
  DEFAULT_FEED_AD_CADENCE,
  interleaveAdsIntoFeed,
  type ServedAd,
} from '../utils/adFeedLogic';
import {
  ensureFeedAdsForSlotCount,
  getCachedFeedAds,
  getSessionReelAds,
  loadHiddenAdIds,
  persistHiddenAdId,
} from '../services/ads';
import { Avatar } from './Avatar';
import { MediaViewerModal } from './MediaViewerModal';
import { PostCard } from './PostCard';
import { FeedPostSkeleton } from './SkeletonScreens';
import { SponsoredFeedCard, type AdReportReason } from './SponsoredFeedCard';
import { StoriesStrip } from './StoriesStrip';

interface FeedViewProps {
  profile: UserProfile;
  platformMode?: PlatformMode;
  activeBusinessProfile?: BusinessProfile | null;
  posts: Post[];
  canManageBusinessIds?: string[];
  storyGroups: StoryGroup[];
  commentsByPost: Record<string, PostComment[]>;
  likedPostIds: string[];
  bookmarkedPostIds: string[];
  followedUserIds?: string[];
  shareThreads?: ChatThread[];
  categories?: string[];
  searchQuery?: string;
  onSearchQueryChange?: (query: string) => void;
  onOpenComposer: () => void;
  onOpenStory: (group: StoryGroup) => void;
  onOpenAddStory: () => void;
  onToggleLike: (post: Post) => void;
  onToggleBookmark: (postId: string) => void;
  onAddComment: (post: Post, text: string) => Promise<void>;
  onOpenComments?: (post: Post) => void;
  onUpdatePost?: (
    post: Post,
    updates: { caption: string; category: PostCategory }
  ) => Promise<void>;
  onDeletePost?: (post: Post) => Promise<void>;
  onDeleteComment?: (post: Post, commentId: string) => Promise<void>;
  onShareToStory?: (post: Post) => Promise<unknown> | void;
  onShareToChat?: (thread: ChatThread, post: Post) => Promise<void>;
  onReportPost?: (post: Post, category: 'spam' | 'harassment' | 'misinformation' | 'nudity' | 'copyright' | 'other', reason: string) => Promise<void>;
  storiesEnabled?: boolean;
  onAuthorClick: (post: Post) => void;
  onMentionClick?: (handle: string) => void;
  onSelectHashtag?: (tag: string) => void;
}

const PAGE_SIZE = 4;

export function FeedView({
  profile,
  platformMode = 'normal',
  activeBusinessProfile = null,
  posts,
  canManageBusinessIds = [],
  storyGroups,
  commentsByPost,
  likedPostIds,
  bookmarkedPostIds,
  followedUserIds = [],
  shareThreads = [],
  categories = [],
  searchQuery: externalSearchQuery,
  onSearchQueryChange,
  onOpenComposer,
  onOpenStory,
  onOpenAddStory,
  onToggleLike,
  onToggleBookmark,
  onAddComment,
  onOpenComments,
  onUpdatePost,
  onDeletePost,
  onDeleteComment,
  onShareToStory,
  onShareToChat,
  onReportPost,
  storiesEnabled = true,
  onAuthorClick,
  onMentionClick,
  onSelectHashtag,
}: FeedViewProps) {
  const [internalQuery, setInternalQuery] = useState('');
  const searchQuery = externalSearchQuery !== undefined ? externalSearchQuery : internalQuery;
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const setSearchQuery = (q: string) => {
    if (onSearchQueryChange) onSearchQueryChange(q);
    else setInternalQuery(q);
  };
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('All');
  const [sortOrder, setSortOrder] = useState<FeedSortOrder>('latest');
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeFeedIndex, setActiveFeedIndex] = useState(0);
  const [activeMediaPostId, setActiveMediaPostId] = useState<string | null>(null);
  const [feedAds, setFeedAds] = useState<ServedAd[]>(() => getCachedFeedAds());
  const [reelAds, setReelAds] = useState<ServedAd[]>([]);
  const [hiddenAdIds, setHiddenAdIds] = useState<Set<string>>(() => loadHiddenAdIds());
  const fetchedAdSlotTargetRef = useRef(0);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const snapStreamRef = useRef<HTMLDivElement | null>(null);
  const loadingMoreRef = useRef(false);
  const loadMoreTimerRef = useRef<number | null>(null);

  const { items, filteredTotal, hasMore } = useMemo(
    () =>
      filterAndSortFeed({
        posts,
        pageSize: PAGE_SIZE,
        visibleCount,
        filter: feedFilter,
        sortOrder,
        searchQuery: deferredSearchQuery,
        followedUserIds,
        currentUserId: profile.uid,
      }),
    [
      posts,
      visibleCount,
      feedFilter,
      sortOrder,
      deferredSearchQuery,
      followedUserIds,
      profile.uid,
    ]
  );

  const mediaEntries = useMemo(() => filterMediaPosts(posts), [posts]);

  const videoPreloadPlan = useMemo(() => {
    const conn =
      typeof navigator !== 'undefined'
        ? (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } })
            .connection || null
        : null;
    return planVideoPreloadTargets(items, activeFeedIndex, {
      lookahead: 2,
      connection: conn,
    });
  }, [items, activeFeedIndex]);

  const requiredFeedAdSlots = computeRequiredFeedAdSlots(
    items.length,
    DEFAULT_FEED_AD_CADENCE
  );

  // Fetch ads once per newly unlocked page of posts (not on unrelated post-count changes)
  useEffect(() => {
    if (requiredFeedAdSlots <= fetchedAdSlotTargetRef.current) return;
    fetchedAdSlotTargetRef.current = requiredFeedAdSlots;
    let cancelled = false;
    void ensureFeedAdsForSlotCount(requiredFeedAdSlots, 'general').then((ads) => {
      if (!cancelled) {
        setFeedAds(ads);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [requiredFeedAdSlots]);

  // Fetch session Reel/Media ads once when MediaViewerModal opens
  useEffect(() => {
    if (!activeMediaPostId || reelAds.length > 0) return;
    let cancelled = false;
    void getSessionReelAds().then((ads) => {
      if (!cancelled && ads.length > 0) {
        setReelAds(ads);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeMediaPostId, reelAds.length]);

  const timelineEntries = useMemo(
    () =>
      interleaveAdsIntoFeed(
        items,
        feedAds,
        DEFAULT_FEED_AD_CADENCE,
        hiddenAdIds
      ),
    [items, feedAds, hiddenAdIds]
  );

  const handleHideAd = (ad: ServedAd) => {
    const nextHidden = persistHiddenAdId(ad.campaignId);
    setHiddenAdIds(new Set(nextHidden));
    setFeedAds((prev) => prev.filter((item) => item.campaignId !== ad.campaignId));
    setReelAds((prev) => prev.filter((item) => item.campaignId !== ad.campaignId));
  };

  const handleReportAd = async (
    _ad: ServedAd,
    _reason: AdReportReason,
    _details: string
  ) => {
    // Report handled client-side + campaign hidden immediately in handleHideAd
  };

  useEffect(() => {
    syncVideoPreloadHints(videoPreloadPlan.preloadUrls);
    return () => {
      syncVideoPreloadHints([]);
    };
  }, [videoPreloadPlan.preloadUrls]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    setActiveFeedIndex(0);
    loadingMoreRef.current = false;
    setLoadingMore(false);
    if (loadMoreTimerRef.current !== null) {
      window.clearTimeout(loadMoreTimerRef.current);
      loadMoreTimerRef.current = null;
    }
  }, [deferredSearchQuery, feedFilter, sortOrder]);

  useEffect(() => {
    return () => {
      if (loadMoreTimerRef.current !== null) {
        window.clearTimeout(loadMoreTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!hasMore) return;

    const triggerLoadMore = () => {
      if (loadingMoreRef.current) return;
      loadingMoreRef.current = true;
      setLoadingMore(true);
      if (loadMoreTimerRef.current !== null) {
        window.clearTimeout(loadMoreTimerRef.current);
      }
      loadMoreTimerRef.current = window.setTimeout(() => {
        setVisibleCount((prev) => Math.min(filteredTotal, prev + PAGE_SIZE));
        loadingMoreRef.current = false;
        setLoadingMore(false);
        loadMoreTimerRef.current = null;
      }, 100);
    };

    const checkSentinelPosition = () => {
      const node = sentinelRef.current;
      if (!node || loadingMoreRef.current) return;
      const rect = node.getBoundingClientRect();
      const viewportHeight =
        window.innerHeight || document.documentElement.clientHeight || 800;
      if (rect.top <= viewportHeight + 360) {
        triggerLoadMore();
      }
    };

    checkSentinelPosition();

    const node = sentinelRef.current;
    let observer: IntersectionObserver | null = null;
    if (node && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            triggerLoadMore();
          }
        },
        { root: null, rootMargin: '360px 0px', threshold: 0 }
      );
      observer.observe(node);
    }

    window.addEventListener('scroll', checkSentinelPosition, { passive: true });
    window.addEventListener('resize', checkSentinelPosition, { passive: true });

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('scroll', checkSentinelPosition);
      window.removeEventListener('resize', checkSentinelPosition);
    };
  }, [hasMore, items.length, filteredTotal]);

  // Track active post index in viewport for smart lookahead video preloading
  useEffect(() => {
    const container = snapStreamRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') return;
    const cards = Array.from(container.querySelectorAll<HTMLElement>('[data-feed-index]'));
    if (cards.length === 0) return;

    const cardObserver = new IntersectionObserver(
      (entries) => {
        let bestIdx: number | null = null;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > bestRatio) {
            const idx = Number((entry.target as HTMLElement).dataset.feedIndex);
            if (Number.isFinite(idx)) {
              bestRatio = entry.intersectionRatio;
              bestIdx = idx;
            }
          }
        }
        if (bestIdx !== null) {
          setActiveFeedIndex(bestIdx);
        }
      },
      { root: null, threshold: [0.35, 0.65] }
    );

    for (const card of cards) {
      cardObserver.observe(card);
    }
    return () => cardObserver.disconnect();
  }, [items.length]);

  useEffect(() => {
    const container = snapStreamRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') return;
    const videos = Array.from(
      container.querySelectorAll<HTMLVideoElement>('video:not([data-sponsored-video="true"])')
    );
    if (videos.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const video = entry.target as HTMLVideoElement;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            video.muted = true;
            void video.play().catch(() => {});
          } else if (!video.paused) {
            video.pause();
          }
        }
      },
      { root: null, threshold: [0.25, 0.65] }
    );

    for (const v of videos) {
      observer.observe(v);
    }
    return () => observer.disconnect();
  }, [items]);

  const categoryList = useMemo(
    () => mergeCategoryNames(categories, []),
    [categories]
  );

  const filterOptions: { id: FeedFilter; label: string }[] = [
    { id: 'All', label: 'All' },
    { id: 'Following', label: 'Following' },
  ];

  const hasActiveFilterOrSearch =
    feedFilter !== 'All' || Boolean(searchQuery.trim());

  const activeHashtag = searchQuery.trim().startsWith('#')
    ? normalizeHashtag(searchQuery)
    : '';

  const applyHashtagFilter = (tag: string) => {
    const clean = normalizeHashtag(tag);
    setFeedFilter('All');
    setSearchQuery(clean ? `#${clean}` : '');
    onSelectHashtag?.(clean || tag);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activeComposerAvatar =
    platformMode === 'business' && activeBusinessProfile
      ? activeBusinessProfile.logoUrl
      : profile.avatarUrl;
  const activeComposerName =
    platformMode === 'business' && activeBusinessProfile
      ? activeBusinessProfile.displayName
      : profile.displayName;

  return (
    <section aria-label="Community Post Feed" className="space-y-4">
      {/* Homefeed Header Stories (Personal & Business identities) */}
      {storiesEnabled && (
        <StoriesStrip
          profile={profile}
          activeBusinessProfile={
            platformMode === 'business' ? activeBusinessProfile : null
          }
          storyGroups={storyGroups}
          onOpenStory={onOpenStory}
          onOpenAddStory={onOpenAddStory}
        />
      )}

      {/* Quick Post Prompt */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3">
        <Avatar
          src={activeComposerAvatar}
          name={activeComposerName}
          size="md"
          shape={
            platformMode === 'business' && activeBusinessProfile
              ? 'business'
              : 'circle'
          }
        />
        <button
          type="button"
          onClick={onOpenComposer}
          className="flex-1 min-w-0 min-h-[44px] px-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-left text-sm text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer truncate"
        >
          {platformMode === 'business' && activeBusinessProfile
            ? `Share a brand update, product launch, or note as ${activeBusinessProfile.displayName}...`
            : `Share a note or photo, ${profile.displayName.split(' ')[0]}...`}
        </button>
        <button
          type="button"
          onClick={onOpenComposer}
          aria-label="Upload photo post"
          className="min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <ImagePlus className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Feed Filter Controls */}
      <div className="space-y-2.5">
        <div
          data-testid="feed-filter-toolbar"
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <div
            role="tablist"
            aria-label="Feed streams"
            className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1 sm:pb-0"
          >
            {filterOptions.map((option) => {
              const selected = feedFilter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setFeedFilter(option.id)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Sort feed posts"
            className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shrink-0"
          >
            <button
              type="button"
              aria-pressed={sortOrder === 'latest'}
              onClick={() => setSortOrder('latest')}
              className={`min-h-[30px] px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                sortOrder === 'latest'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Latest
            </button>
            <button
              type="button"
              aria-pressed={sortOrder === 'top'}
              onClick={() => setSortOrder('top')}
              className={`min-h-[30px] px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                sortOrder === 'top'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Most Liked
            </button>
          </div>
        </div>

        {activeHashtag && (
          <div
            data-testid="active-hashtag-filter"
            className="rounded-xl border border-blue-200 dark:border-blue-900/70 bg-blue-50/80 dark:bg-blue-950/30 px-3.5 py-2 flex items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-bold text-blue-700 dark:text-blue-300 truncate">
                #{activeHashtag}
              </span>
              <span className="text-slate-600 dark:text-slate-400 tabular-nums shrink-0">
                {filteredTotal} {filteredTotal === 1 ? 'post' : 'posts'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-blue-700 dark:text-blue-300 font-semibold hover:underline cursor-pointer shrink-0"
            >
              Clear filter
            </button>
          </div>
        )}
      </div>

      {/* One-post-per-screen Vertical Snap Feed Container */}
      {items.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <p className="text-sm font-semibold">
            {posts.length === 0
              ? 'No posts yet'
              : feedFilter === 'Following'
                ? 'No posts from people you follow yet'
                : 'No matching posts'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {posts.length === 0
              ? 'Be the first to share a note, photo, video, or link with the community.'
              : feedFilter === 'Following'
                ? 'Follow creators in Community Members or switch back to All posts.'
                : 'Try clearing your search or switching back to All posts.'}
          </p>
          {posts.length === 0 ? (
            <button
              type="button"
              onClick={onOpenComposer}
              className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
            >
              Create First Post
            </button>
          ) : hasActiveFilterOrSearch ? (
            <button
              type="button"
              onClick={() => {
                setFeedFilter('All');
                setSearchQuery('');
              }}
              className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer"
            >
              Show All Posts
            </button>
          ) : null}
        </div>
      ) : (
        <div
          ref={snapStreamRef}
          data-testid="snap-feed-container"
          className="space-y-4 sm:space-y-5"
        >
          {timelineEntries.map((entry) =>
            entry.kind === 'ad' ? (
              <div key={`ad-${entry.ad.requestId}-${entry.slotIndex}`}>
                <SponsoredFeedCard
                  ad={entry.ad}
                  onHideAd={handleHideAd}
                  onReportAd={handleReportAd}
                />
              </div>
            ) : (
              <div key={entry.post.id} data-feed-index={entry.postIndex}>
                <PostCard
                  post={entry.post}
                  isPriorityImage={entry.postIndex === 0}
                  videoPreloadTier={
                    videoPreloadPlan.tierByPostId[entry.post.id] || 'metadata'
                  }
                  currentUserId={profile.uid}
                  canManageBusinessIds={canManageBusinessIds}
                  canManagePost={
                    entry.post.authorId === profile.uid ||
                    (entry.post.authorType === 'business' &&
                      Boolean(entry.post.businessProfileId) &&
                      canManageBusinessIds.includes(entry.post.businessProfileId!))
                  }
                  categories={categoryList}
                  isLiked={likedPostIds.includes(entry.post.id)}
                  isBookmarked={bookmarkedPostIds.includes(entry.post.id)}
                  comments={commentsByPost[entry.post.id] || []}
                  shareThreads={shareThreads}
                  onToggleLike={onToggleLike}
                  onToggleBookmark={onToggleBookmark}
                  onAddComment={onAddComment}
                  onOpenComments={onOpenComments}
                  onUpdatePost={onUpdatePost}
                  onDeletePost={onDeletePost}
                  onDeleteComment={onDeleteComment}
                  onShareToStory={storiesEnabled ? onShareToStory : undefined}
                  onShareToChat={onShareToChat}
                  onReportPost={onReportPost}
                  onAuthorClick={onAuthorClick}
                  onSelectHashtag={applyHashtagFilter}
                  onMentionClick={onMentionClick}
                  onOpenMedia={(clickedPost) =>
                    setActiveMediaPostId(clickedPost.id)
                  }
                />
              </div>
            )
          )}

          {loadingMore && <FeedPostSkeleton />}

          {/* Infinite Scroll Sentinel */}
          {hasMore && (
            <div
              ref={sentinelRef}
              data-testid="feed-infinite-sentinel"
              className="py-5 text-center"
            >
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="min-h-[42px] px-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer tabular-nums"
              >
                {loadingMore
                  ? 'Loading more posts...'
                  : `Load more (${items.length} of ${filteredTotal})`}
              </button>
            </div>
          )}
        </div>
      )}

      <MediaViewerModal
        open={Boolean(activeMediaPostId)}
        entries={mediaEntries}
        activePostId={activeMediaPostId}
        currentUserId={profile.uid}
        canManageBusinessIds={canManageBusinessIds}
        likedPostIds={likedPostIds}
        bookmarkedPostIds={bookmarkedPostIds}
        reelAds={reelAds}
        hiddenAdIds={hiddenAdIds}
        onHideAd={handleHideAd}
        onClose={() => setActiveMediaPostId(null)}
        onSelectPostId={(postId) => setActiveMediaPostId(postId)}
        onToggleLike={onToggleLike}
        onToggleBookmark={onToggleBookmark}
        onShareToStory={storiesEnabled ? onShareToStory : undefined}
        onAuthorClick={onAuthorClick}
        onSelectHashtag={applyHashtagFilter}
        onMentionClick={onMentionClick}
      />
    </section>
  );
}
