export type SkeletonRouteVariant =
  | 'feed'
  | 'marketplace'
  | 'product-detail'
  | 'messages'
  | 'profile'
  | 'notifications'
  | 'search'
  | 'generic';

const PULSE = 'animate-pulse motion-reduce:animate-none';

export function FeedPostSkeleton() {
  return (
    <div
      data-testid="feed-post-skeleton"
      aria-hidden="true"
      className={`rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 ${PULSE}`}
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3.5 w-36 rounded-md bg-slate-200 dark:bg-slate-800" />
          <div className="h-3 w-48 rounded-md bg-slate-100 dark:bg-slate-800/70" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-3.5 w-full rounded-md bg-slate-100 dark:bg-slate-800/80" />
        <div className="h-3.5 w-4/5 rounded-md bg-slate-100 dark:bg-slate-800/80" />
      </div>
      <div className="aspect-[16/10] w-full rounded-xl bg-slate-100 dark:bg-slate-800/70" />
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-8 w-16 rounded-lg bg-slate-100 dark:bg-slate-800" />
          <div className="h-8 w-16 rounded-lg bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-16 rounded-lg bg-slate-100 dark:bg-slate-800" />
          <div className="h-8 w-9 rounded-lg bg-slate-100 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  );
}

export function FeedSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading feed"
      data-testid="skeleton-feed"
      className="space-y-4"
    >
      {/* Stories strip skeleton */}
      <div
        className={`rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5 overflow-hidden ${PULSE}`}
      >
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="flex flex-col items-center gap-1.5 shrink-0">
            <div className="w-14 h-14 rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="h-2.5 w-11 rounded bg-slate-100 dark:bg-slate-800/70" />
          </div>
        ))}
      </div>
      <FeedPostSkeleton />
      <FeedPostSkeleton />
    </div>
  );
}

export function ProductGridSkeletonRow({ count = 4 }: { count?: number }) {
  return (
    <div
      data-testid="product-grid-skeleton-row"
      aria-hidden="true"
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6"
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`space-y-3 ${PULSE}`}>
          <div className="aspect-[4/5] rounded-xl bg-slate-200/80 dark:bg-slate-800" />
          <div className="space-y-1.5">
            <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-slate-800/80" />
            <div className="h-4 w-3/4 rounded bg-slate-200/80 dark:bg-slate-800" />
            <div className="h-4 w-1/3 rounded bg-slate-200/80 dark:bg-slate-800" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MarketplaceSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading marketplace"
      data-testid="skeleton-marketplace"
      className="max-w-7xl mx-auto px-4 md:px-6 py-6 space-y-6"
    >
      <div
        className={`h-64 sm:h-72 rounded-2xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 ${PULSE}`}
      />
      <div className={`flex items-center gap-2 overflow-hidden ${PULSE}`}>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div
            key={n}
            className="h-9 w-24 rounded-xl bg-slate-200/80 dark:bg-slate-800 shrink-0"
          />
        ))}
      </div>
      <ProductGridSkeletonRow count={8} />
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading product"
      data-testid="skeleton-product-detail"
      className={`max-w-6xl mx-auto px-4 md:px-6 py-6 grid grid-cols-1 lg:grid-cols-2 gap-8 ${PULSE}`}
    >
      <div className="aspect-[4/5] rounded-2xl bg-slate-200/80 dark:bg-slate-800" />
      <div className="space-y-4 py-2">
        <div className="h-4 w-32 rounded bg-slate-200/80 dark:bg-slate-800" />
        <div className="h-8 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-7 w-28 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="space-y-2 pt-4">
          <div className="h-3.5 w-full rounded bg-slate-100 dark:bg-slate-800/80" />
          <div className="h-3.5 w-5/6 rounded bg-slate-100 dark:bg-slate-800/80" />
          <div className="h-3.5 w-2/3 rounded bg-slate-100 dark:bg-slate-800/80" />
        </div>
        <div className="pt-6 flex gap-3">
          <div className="h-12 flex-1 rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-12 flex-1 rounded-xl bg-slate-200/80 dark:bg-slate-800/70" />
        </div>
      </div>
    </div>
  );
}

export function ChatSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading messages"
      data-testid="skeleton-messages"
      className={`flex-1 min-h-[70vh] flex bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 ${PULSE}`}
    >
      <div className="w-full md:w-80 border-r border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="h-10 rounded-xl bg-slate-100 dark:bg-slate-900" />
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="flex items-center gap-3 py-2">
            <div className="w-11 h-11 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-28 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-44 rounded bg-slate-100 dark:bg-slate-800/70" />
            </div>
          </div>
        ))}
      </div>
      <div className="hidden md:flex flex-1 flex-col justify-between p-6">
        <div className="space-y-4">
          <div className="h-10 w-64 rounded-2xl bg-slate-100 dark:bg-slate-900" />
          <div className="h-12 w-72 rounded-2xl bg-blue-100/60 dark:bg-blue-950/40 ml-auto" />
          <div className="h-10 w-56 rounded-2xl bg-slate-100 dark:bg-slate-900" />
        </div>
        <div className="h-12 rounded-xl bg-slate-100 dark:bg-slate-900" />
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading profile"
      data-testid="skeleton-profile"
      className={`space-y-4 ${PULSE}`}
    >
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="h-36 bg-slate-200/80 dark:bg-slate-800" />
        <div className="p-5 space-y-3">
          <div className="w-20 h-20 -mt-14 rounded-full border-4 border-white dark:border-slate-900 bg-slate-300 dark:bg-slate-700" />
          <div className="h-5 w-44 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3.5 w-64 rounded bg-slate-100 dark:bg-slate-800/70" />
        </div>
      </div>
      <FeedPostSkeleton />
    </div>
  );
}

export function RightRailSkeleton() {
  return (
    <div
      aria-hidden="true"
      className={`rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 ${PULSE}`}
    >
      <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-2.5 w-16 rounded bg-slate-100 dark:bg-slate-800/70" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function GenericViewSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading view"
      data-testid="skeleton-generic"
      className={`rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 ${PULSE}`}
    >
      <div className="h-5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="space-y-2.5">
        <div className="h-3.5 w-full rounded bg-slate-100 dark:bg-slate-800/80" />
        <div className="h-3.5 w-5/6 rounded bg-slate-100 dark:bg-slate-800/80" />
        <div className="h-3.5 w-3/4 rounded bg-slate-100 dark:bg-slate-800/80" />
      </div>
    </div>
  );
}

export function RouteSkeleton({
  variant = 'generic',
}: {
  variant?: SkeletonRouteVariant;
}) {
  switch (variant) {
    case 'feed':
      return <FeedSkeleton />;
    case 'marketplace':
      return <MarketplaceSkeleton />;
    case 'product-detail':
      return <ProductDetailSkeleton />;
    case 'messages':
      return <ChatSkeleton />;
    case 'profile':
      return <ProfileSkeleton />;
    default:
      return <GenericViewSkeleton />;
  }
}
