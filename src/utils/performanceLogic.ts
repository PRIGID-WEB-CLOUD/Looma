import type { Post } from '../types/social';

export interface NetworkConnectionLike {
  saveData?: boolean;
  effectiveType?: string;
}

/**
 * Guard prefetching and aggressive media preloading so users on Save-Data
 * or constrained 2G links are never penalized.
 */
export function shouldPrefetchOnConnection(
  connection?: NetworkConnectionLike | null
): boolean {
  if (!connection) return true;
  if (connection.saveData === true) return false;
  const eff = (connection.effectiveType || '').toLowerCase();
  if (eff === 'slow-2g' || eff === '2g') return false;
  return true;
}

export interface PaginationSliceResult<T> {
  items: T[];
  total: number;
  visibleCount: number;
  hasMore: boolean;
  remaining: number;
}

export function computePaginationSlice<T>(
  allItems: readonly T[],
  visibleCount: number,
  minPageSize: number = 1
): PaginationSliceResult<T> {
  const safeCount = Math.max(Math.max(1, minPageSize), Math.floor(visibleCount || minPageSize));
  const clamped = Math.min(allItems.length, safeCount);
  return {
    items: allItems.slice(0, clamped),
    total: allItems.length,
    visibleCount: clamped,
    hasMore: clamped < allItems.length,
    remaining: Math.max(0, allItems.length - clamped),
  };
}

export type VideoPreloadTier = 'auto' | 'metadata' | 'none';

export interface VideoPreloadPlan {
  /** Direct video URLs to warm via <link rel="preload" as="video"> */
  preloadUrls: string[];
  /** Per-postId preload attribute recommendation */
  tierByPostId: Record<string, VideoPreloadTier>;
}

/**
 * Plans which feed videos should preload aggressively ('auto'), moderately ('metadata'),
 * or remain dormant ('none') based on scroll position and network constraints.
 */
export function planVideoPreloadTargets(
  posts: readonly Pick<Post, 'id' | 'videoUrl'>[],
  activeIndex: number,
  options?: {
    lookahead?: number;
    connection?: NetworkConnectionLike | null;
  }
): VideoPreloadPlan {
  const canPreload = shouldPrefetchOnConnection(options?.connection);
  const lookahead = Math.max(1, options?.lookahead ?? 2);
  const clampedActive = Math.max(0, Math.min(posts.length - 1, Math.floor(activeIndex || 0)));

  const tierByPostId: Record<string, VideoPreloadTier> = {};
  const preloadUrls: string[] = [];
  const seenUrls = new Set<string>();

  for (let i = 0; i < posts.length; i += 1) {
    const post = posts[i];
    const url = (post.videoUrl || '').trim();
    if (!url) continue;

    const distance = i - clampedActive;
    if (!canPreload) {
      tierByPostId[post.id] = distance === 0 ? 'metadata' : 'none';
      continue;
    }

    if (distance >= 0 && distance <= 1) {
      tierByPostId[post.id] = 'auto';
      if (!seenUrls.has(url)) {
        seenUrls.add(url);
        preloadUrls.push(url);
      }
    } else if (distance > 1 && distance <= lookahead) {
      tierByPostId[post.id] = 'metadata';
      if (!seenUrls.has(url)) {
        seenUrls.add(url);
        preloadUrls.push(url);
      }
    } else if (distance === -1) {
      tierByPostId[post.id] = 'metadata';
    } else {
      tierByPostId[post.id] = 'none';
    }
  }

  return { preloadUrls, tierByPostId };
}

/**
 * Pure optimistic updater for post likes count (used on both remote and local posts
 * with exact rollback on failure).
 */
export function applyOptimisticLikeCount(
  posts: readonly Post[],
  postId: string,
  nextLiked: boolean
): Post[] {
  const delta = nextLiked ? 1 : -1;
  return posts.map((p) =>
    p.id === postId
      ? { ...p, likesCount: Math.max(0, (p.likesCount || 0) + delta) }
      : p
  );
}

/**
 * Pure optimistic updater for post comment count (used when adding/removing a comment
 * with exact rollback on failure).
 */
export function applyOptimisticCommentCount(
  posts: readonly Post[],
  postId: string,
  delta: number
): Post[] {
  return posts.map((p) =>
    p.id === postId
      ? { ...p, commentsCount: Math.max(0, (p.commentsCount || 0) + delta) }
      : p
  );
}
