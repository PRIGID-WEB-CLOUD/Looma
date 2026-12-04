import {
  deduplicateAds,
  sanitizeServedAd,
  type AdEventType,
  type ServedAd,
} from '../utils/adFeedLogic';

const SESSION_ID_STORAGE_KEY = 'looma_ad_session_id';
const HIDDEN_ADS_STORAGE_KEY = 'looma_hidden_ad_campaigns';

const shownCampaignIds = new Set<string>();
const shownCreativeIds = new Set<string>();
const sentEventTokens = new Set<string>();
const cachedFeedAds: ServedAd[] = [];
let cachedStoryAds: ServedAd[] | null = null;
let cachedReelAds: ServedAd[] | null = null;

let consecutiveFailures = 0;
let circuitOpenUntilMs = 0;
let inFlightFeedFetch: Promise<ServedAd[]> | null = null;
let inFlightStoryFetch: Promise<ServedAd[]> | null = null;
let inFlightReelFetch: Promise<ServedAd[]> | null = null;

export function getOrCreateAdSessionId(): string {
  if (typeof window === 'undefined') return 'sess_server';
  try {
    const existing = window.sessionStorage.getItem(SESSION_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_.:-]{4,120}$/.test(existing)) {
      return existing;
    }
    const next =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `looma_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`
        : `looma_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_ID_STORAGE_KEY, next);
    return next;
  } catch {
    return `looma_${Date.now().toString(36)}`;
  }
}

export function loadHiddenAdIds(): Set<string> {
  const hidden = new Set<string>();
  if (typeof window === 'undefined') return hidden;
  try {
    const raw = window.sessionStorage.getItem(HIDDEN_ADS_STORAGE_KEY);
    if (!raw) return hidden;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (typeof item === 'string' && item.trim()) {
          hidden.add(item.trim());
        }
      }
    }
  } catch {
    // Ignore storage parse failures
  }
  return hidden;
}

export function persistHiddenAdId(campaignId: string): Set<string> {
  const hidden = loadHiddenAdIds();
  if (campaignId.trim()) {
    hidden.add(campaignId.trim());
    shownCampaignIds.add(campaignId.trim());
  }
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(
        HIDDEN_ADS_STORAGE_KEY,
        JSON.stringify(Array.from(hidden).slice(-100))
      );
    } catch {
      // Ignore storage quota errors
    }
  }
  return hidden;
}

function getAllExcludedIds(): string[] {
  const excluded = new Set<string>(shownCampaignIds);
  for (const id of loadHiddenAdIds()) {
    excluded.add(id);
  }
  return Array.from(excluded).slice(0, 50);
}

function recordReturnedAds(ads: ServedAd[]): ServedAd[] {
  const hidden = loadHiddenAdIds();
  const unique = deduplicateAds(
    ads,
    new Set([...shownCampaignIds, ...hidden]),
    shownCreativeIds
  );
  for (const ad of unique) {
    shownCampaignIds.add(ad.campaignId);
    if (ad.creativeId) {
      shownCreativeIds.add(ad.creativeId);
    }
  }
  return unique;
}

async function fetchAdsFromProxy(params: {
  limit: number;
  category: string;
  offset: number;
  timeoutMs?: number;
}): Promise<ServedAd[]> {
  const now = Date.now();
  if (now < circuitOpenUntilMs) {
    return [];
  }

  const limit = Math.max(1, Math.min(5, Math.floor(params.limit || 1)));
  const offset = Math.max(0, Math.floor(params.offset || 0));
  const sessionId = getOrCreateAdSessionId();
  const excludeIds = getAllExcludedIds();

  const qs = new URLSearchParams({
    limit: String(limit),
    category: params.category || 'general',
    offset: String(offset),
    sessionId,
  });
  if (excludeIds.length > 0) {
    qs.set('excludeIds', excludeIds.join(','));
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs ?? 7500);

  try {
    const res = await fetch(`/api/feed/ad?${qs.toString()}`, {
      method: 'GET',
      credentials: 'same-origin',
      signal: controller.signal,
    });
    if (!res.ok) {
      consecutiveFailures += 1;
      if (consecutiveFailures >= 3) {
        circuitOpenUntilMs = Date.now() + 15_000;
      }
      return [];
    }

    const data = (await res.json()) as { filled?: boolean; ads?: unknown[] };
    consecutiveFailures = 0;
    if (!data?.filled || !Array.isArray(data.ads)) {
      return [];
    }

    const cleanAds: ServedAd[] = [];
    for (const raw of data.ads) {
      const sanitized = sanitizeServedAd(raw);
      if (sanitized) {
        cleanAds.push(sanitized);
      }
    }
    return recordReturnedAds(cleanAds);
  } catch {
    consecutiveFailures += 1;
    if (consecutiveFailures >= 3) {
      circuitOpenUntilMs = Date.now() + 15_000;
    }
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export function getCachedFeedAds(): ServedAd[] {
  const hidden = loadHiddenAdIds();
  return cachedFeedAds.filter((ad) => !hidden.has(ad.campaignId));
}

export async function ensureFeedAdsForSlotCount(
  desiredSlotCount: number,
  category: string = 'general'
): Promise<ServedAd[]> {
  const hidden = loadHiddenAdIds();
  const visibleCached = cachedFeedAds.filter((ad) => !hidden.has(ad.campaignId));
  const deficit = Math.min(5, Math.max(0, desiredSlotCount - visibleCached.length));
  if (deficit === 0) {
    return visibleCached;
  }

  if (inFlightFeedFetch) {
    return inFlightFeedFetch;
  }

  inFlightFeedFetch = (async () => {
    const fetched = await fetchAdsFromProxy({
      limit: deficit,
      category,
      offset: cachedFeedAds.length,
    });
    if (fetched.length > 0) {
      cachedFeedAds.push(...fetched);
    }
    const latestHidden = loadHiddenAdIds();
    return cachedFeedAds.filter((ad) => !latestHidden.has(ad.campaignId));
  })();

  try {
    return await inFlightFeedFetch;
  } finally {
    inFlightFeedFetch = null;
  }
}

export async function getSessionStoryAds(): Promise<ServedAd[]> {
  const hidden = loadHiddenAdIds();
  if (cachedStoryAds !== null) {
    return cachedStoryAds.filter((ad) => !hidden.has(ad.campaignId));
  }
  if (inFlightStoryFetch) {
    return inFlightStoryFetch;
  }
  inFlightStoryFetch = (async () => {
    const fetched = await fetchAdsFromProxy({
      limit: 2,
      category: 'stories',
      offset: 10,
    });
    cachedStoryAds = fetched;
    return fetched.filter((ad) => !loadHiddenAdIds().has(ad.campaignId));
  })();
  try {
    return await inFlightStoryFetch;
  } finally {
    inFlightStoryFetch = null;
  }
}

export async function getSessionReelAds(): Promise<ServedAd[]> {
  const hidden = loadHiddenAdIds();
  if (cachedReelAds !== null) {
    return cachedReelAds.filter((ad) => !hidden.has(ad.campaignId));
  }
  if (inFlightReelFetch) {
    return inFlightReelFetch;
  }
  inFlightReelFetch = (async () => {
    const fetched = await fetchAdsFromProxy({
      limit: 2,
      category: 'reels',
      offset: 20,
    });
    cachedReelAds = fetched;
    return fetched.filter((ad) => !loadHiddenAdIds().has(ad.campaignId));
  })();
  try {
    return await inFlightReelFetch;
  } finally {
    inFlightReelFetch = null;
  }
}

export async function reportAdEvent(params: {
  type: AdEventType;
  token?: string;
  requestId: string;
  watchedMs?: number;
}): Promise<void> {
  if (!params.token || !params.requestId) return;
  const dedupeKey = `${params.type}:${params.requestId}:${params.token}`;
  if (sentEventTokens.has(dedupeKey)) return;
  sentEventTokens.add(dedupeKey);

  try {
    await fetch('/api/feed/ad/event', {
      method: 'POST',
      credentials: 'same-origin',
      keepalive: params.type === 'click',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: params.type,
        token: params.token,
        requestId: params.requestId,
        sessionId: getOrCreateAdSessionId(),
        ...(params.watchedMs !== undefined ? { watchedMs: params.watchedMs } : {}),
      }),
    });
  } catch {
    // Fail silently so ad telemetry never interrupts user browsing
  }
}
