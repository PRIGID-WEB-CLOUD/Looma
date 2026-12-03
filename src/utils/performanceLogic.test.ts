import test from 'node:test';
import assert from 'node:assert/strict';
import { ClientCache, type StorageAdapter } from './clientCache';
import {
  applyOptimisticCommentCount,
  applyOptimisticLikeCount,
  computePaginationSlice,
  planVideoPreloadTargets,
  shouldPrefetchOnConnection,
} from './performanceLogic';
import type { Post } from '../types/social';

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function makePost(overrides: Partial<Post>): Post {
  return {
    id: overrides.id || 'p1',
    authorId: 'u1',
    authorName: 'Alex',
    authorHandle: 'alex',
    authorAvatar: '',
    caption: 'Hello',
    imageUrl: '',
    category: 'Design',
    likesCount: 5,
    commentsCount: 2,
    createdAtMs: 1000,
    updatedAtMs: 1000,
    ...overrides,
  };
}

test('ClientCache serves fresh entries, deduplicates concurrent fetches, and revalidates stale entries', async () => {
  const storage = createMemoryStorage();
  const cache = new ClientCache({ namespace: 'test', maxEntries: 10, storage });

  let calls = 0;
  const fetcher = async () => {
    calls += 1;
    return { count: calls };
  };

  // Concurrent requests share a single in-flight fetch
  const [a, b] = await Promise.all([
    cache.getOrFetch('catalog', fetcher, { ttlMs: 1000, staleWhileRevalidateMs: 5000, now: 1000, persist: true }),
    cache.getOrFetch('catalog', fetcher, { ttlMs: 1000, staleWhileRevalidateMs: 5000, now: 1000, persist: true }),
  ]);
  assert.equal(calls, 1);
  assert.deepEqual(a, { count: 1 });
  assert.deepEqual(b, { count: 1 });

  // Fresh read within TTL returns cached without calling fetcher
  const fresh = await cache.getOrFetch('catalog', fetcher, { ttlMs: 1000, staleWhileRevalidateMs: 5000, now: 1500, persist: true });
  assert.equal(calls, 1);
  assert.deepEqual(fresh, { count: 1 });

  // Stale read serves cached immediately and triggers background refresh
  const stale = await cache.getOrFetch('catalog', fetcher, { ttlMs: 1000, staleWhileRevalidateMs: 5000, now: 2500, persist: true });
  assert.deepEqual(stale, { count: 1 });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls, 2);

  // Subsequent read gets the refreshed value
  const refreshed = cache.get<{ count: number }>('catalog', { allowStale: true, now: 2500 });
  assert.deepEqual(refreshed, { count: 2 });

  // Prefix invalidation removes matching entries
  cache.set('catalog:store_a', { ok: true }, { ttlMs: 10_000 });
  cache.set('other:key', { ok: true }, { ttlMs: 10_000 });
  cache.invalidatePrefix('catalog');
  assert.equal(cache.get('catalog'), undefined);
  assert.equal(cache.get('catalog:store_a'), undefined);
  assert.deepEqual(cache.get('other:key'), { ok: true });
});

test('ClientCache enforces LRU maxEntries bound', () => {
  const cache = new ClientCache({ maxEntries: 10, storage: null });
  for (let i = 0; i < 14; i += 1) {
    cache.set(`k${i}`, i, { ttlMs: 60_000 });
  }
  assert.equal(cache.size(), 10);
  assert.equal(cache.get('k0'), undefined);
  assert.equal(cache.get('k13'), 13);
});

test('shouldPrefetchOnConnection respects saveData and slow 2G connections', () => {
  assert.equal(shouldPrefetchOnConnection(null), true);
  assert.equal(shouldPrefetchOnConnection({ effectiveType: '4g', saveData: false }), true);
  assert.equal(shouldPrefetchOnConnection({ effectiveType: '4g', saveData: true }), false);
  assert.equal(shouldPrefetchOnConnection({ effectiveType: '2g', saveData: false }), false);
  assert.equal(shouldPrefetchOnConnection({ effectiveType: 'slow-2g' }), false);
});

test('computePaginationSlice slices accurately and reports hasMore and remaining', () => {
  const items = Array.from({ length: 25 }, (_, i) => i + 1);
  const page1 = computePaginationSlice(items, 12, 12);
  assert.equal(page1.items.length, 12);
  assert.equal(page1.hasMore, true);
  assert.equal(page1.remaining, 13);

  const page3 = computePaginationSlice(items, 36, 12);
  assert.equal(page3.items.length, 25);
  assert.equal(page3.hasMore, false);
  assert.equal(page3.remaining, 0);
});

test('planVideoPreloadTargets prioritizes active + next videos and respects saveData', () => {
  const posts = [
    { id: 'p0', videoUrl: 'https://cdn.example/v0.mp4' },
    { id: 'p1', videoUrl: 'https://cdn.example/v1.mp4' },
    { id: 'p2', videoUrl: 'https://cdn.example/v2.mp4' },
    { id: 'p3', videoUrl: 'https://cdn.example/v3.mp4' },
    { id: 'p4', videoUrl: 'https://cdn.example/v4.mp4' },
  ];

  const fastPlan = planVideoPreloadTargets(posts, 1, {
    lookahead: 2,
    connection: { effectiveType: '4g', saveData: false },
  });
  assert.equal(fastPlan.tierByPostId.p0, 'metadata');
  assert.equal(fastPlan.tierByPostId.p1, 'auto');
  assert.equal(fastPlan.tierByPostId.p2, 'auto');
  assert.equal(fastPlan.tierByPostId.p3, 'metadata');
  assert.equal(fastPlan.tierByPostId.p4, 'none');
  assert.deepEqual(fastPlan.preloadUrls, [
    'https://cdn.example/v1.mp4',
    'https://cdn.example/v2.mp4',
    'https://cdn.example/v3.mp4',
  ]);

  const saveDataPlan = planVideoPreloadTargets(posts, 1, {
    lookahead: 2,
    connection: { saveData: true },
  });
  assert.equal(saveDataPlan.preloadUrls.length, 0);
  assert.equal(saveDataPlan.tierByPostId.p1, 'metadata');
  assert.equal(saveDataPlan.tierByPostId.p2, 'none');
});

test('applyOptimisticLikeCount and applyOptimisticCommentCount update and roll back cleanly', () => {
  const initial = [makePost({ id: 'p1', likesCount: 5, commentsCount: 2 })];
  const liked = applyOptimisticLikeCount(initial, 'p1', true);
  assert.equal(liked[0].likesCount, 6);
  const rolledBack = applyOptimisticLikeCount(liked, 'p1', false);
  assert.equal(rolledBack[0].likesCount, 5);

  const commented = applyOptimisticCommentCount(initial, 'p1', 1);
  assert.equal(commented[0].commentsCount, 3);
  const floorZero = applyOptimisticCommentCount(initial, 'p1', -10);
  assert.equal(floorZero[0].commentsCount, 0);
});
