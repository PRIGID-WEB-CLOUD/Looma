import type { TabId } from '../types/social';
import { shouldPrefetchOnConnection, type NetworkConnectionLike } from './performanceLogic';
import { fetchUpstreamMarketplaceCatalog } from '../services/commerce';

export type PrefetchTarget =
  | 'marketplace'
  | 'product-detail'
  | 'messages'
  | 'notifications'
  | 'profile'
  | 'public-profile'
  | 'business-profile'
  | 'connections'
  | 'settings'
  | 'search'
  | 'post-comments'
  | 'legal'
  | 'create-post'
  | 'story-viewer'
  | 'call-room';

const prefetchedTargets = new Set<string>();
const prefetchedImageUrls = new Set<string>();
const MAX_PRELOADED_VIDEO_LINKS = 3;

function getNavigatorConnection(): NetworkConnectionLike | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & { connection?: NetworkConnectionLike };
  return nav.connection || null;
}

const chunkLoaders: Record<PrefetchTarget, () => Promise<unknown>> = {
  marketplace: () => import('../components/MarketplaceView'),
  'product-detail': () => import('../components/ProductDetailPage'),
  messages: () => import('../components/ChatView'),
  notifications: () => import('../components/NotificationsView'),
  profile: () => import('../components/ProfileView'),
  'public-profile': () => import('../components/PublicProfileView'),
  'business-profile': () => import('../components/BusinessProfilePage'),
  connections: () => import('../components/ConnectionsView'),
  settings: () => import('../components/ProfileSettingsView'),
  search: () => import('../components/SearchView'),
  'post-comments': () => import('../components/CommentThreadView'),
  legal: () => import('../components/LegalDocumentView'),
  'create-post': () => import('../components/CreatePostModal'),
  'story-viewer': () => import('../components/StoryViewerModal'),
  'call-room': () => import('../components/CallRoomModal'),
};

export function prefetchRouteTarget(target: PrefetchTarget): void {
  if (typeof window === 'undefined') return;
  if (!shouldPrefetchOnConnection(getNavigatorConnection())) return;
  if (prefetchedTargets.has(target)) return;

  prefetchedTargets.add(target);
  const loader = chunkLoaders[target];
  if (loader) {
    void loader().catch(() => {
      prefetchedTargets.delete(target);
    });
  }

  // Warm the marketplace catalog cache alongside the JS chunk
  if (target === 'marketplace' || target === 'product-detail') {
    void fetchUpstreamMarketplaceCatalog().catch(() => {});
  }
}

export function prefetchTab(tab: TabId): void {
  switch (tab) {
    case 'marketplace':
      prefetchRouteTarget('marketplace');
      break;
    case 'product-detail':
      prefetchRouteTarget('product-detail');
      break;
    case 'messages':
      prefetchRouteTarget('messages');
      break;
    case 'notifications':
      prefetchRouteTarget('notifications');
      break;
    case 'profile':
    case 'business-workspace':
      prefetchRouteTarget('profile');
      prefetchRouteTarget('business-profile');
      break;
    case 'public-profile':
      prefetchRouteTarget('public-profile');
      break;
    case 'business-profile':
      prefetchRouteTarget('business-profile');
      break;
    case 'connections':
      prefetchRouteTarget('connections');
      break;
    case 'settings':
      prefetchRouteTarget('settings');
      break;
    case 'search':
      prefetchRouteTarget('search');
      break;
    case 'post-comments':
      prefetchRouteTarget('post-comments');
      break;
    default:
      break;
  }
}

/**
 * Quietly warms the most likely next routes during browser idle time
 * after the current view has painted.
 */
export function scheduleIdlePrefetch(targets: PrefetchTarget[]): () => void {
  if (typeof window === 'undefined') return () => {};
  if (!shouldPrefetchOnConnection(getNavigatorConnection())) return () => {};

  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };

  let cancelled = false;
  const run = () => {
    if (cancelled) return;
    for (const target of targets) {
      prefetchRouteTarget(target);
    }
  };

  if (typeof win.requestIdleCallback === 'function') {
    const idleId = win.requestIdleCallback(run, { timeout: 2500 });
    return () => {
      cancelled = true;
      win.cancelIdleCallback?.(idleId);
    };
  }

  const timerId = window.setTimeout(run, 1500);
  return () => {
    cancelled = true;
    window.clearTimeout(timerId);
  };
}

/**
 * Preloads a single high-priority image URL into the browser cache on hover/intent.
 */
export function prefetchImageAsset(url?: string | null): void {
  if (typeof window === 'undefined' || !url) return;
  const clean = url.trim();
  if (!clean || prefetchedImageUrls.has(clean)) return;
  if (!shouldPrefetchOnConnection(getNavigatorConnection())) return;
  if (prefetchedImageUrls.size > 120) {
    prefetchedImageUrls.clear();
  }
  prefetchedImageUrls.add(clean);
  const img = new Image();
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';
  img.src = clean;
}

/**
 * Keeps a bounded set of <link rel="preload" as="video"> hints in <head>
 * for the upcoming feed videos.
 */
export function syncVideoPreloadHints(urls: readonly string[]): void {
  if (typeof document === 'undefined') return;
  if (!shouldPrefetchOnConnection(getNavigatorConnection())) {
    document
      .querySelectorAll('link[data-looma-video-preload="true"]')
      .forEach((el) => el.remove());
    return;
  }

  const desired = Array.from(new Set(urls.filter(Boolean))).slice(
    0,
    MAX_PRELOADED_VIDEO_LINKS
  );
  const existingNodes = Array.from(
    document.querySelectorAll<HTMLLinkElement>('link[data-looma-video-preload="true"]')
  );

  const existingByHref = new Map<string, HTMLLinkElement>();
  for (const node of existingNodes) {
    const href = node.getAttribute('href') || '';
    if (!desired.includes(href)) {
      node.remove();
    } else {
      existingByHref.set(href, node);
    }
  }

  for (const url of desired) {
    if (existingByHref.has(url)) continue;
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'video';
    link.href = url;
    link.setAttribute('data-looma-video-preload', 'true');
    document.head.appendChild(link);
  }
}
