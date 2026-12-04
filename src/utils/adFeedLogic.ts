export type AdEventType = 'view' | 'click' | 'conversion' | 'video_complete';

export type AdMediaType = 'image' | 'video';

export interface ServedAdTracking {
  impressionToken: string;
  clickToken: string;
  videoToken?: string;
  conversionToken?: string;
}

export interface ServedAd {
  campaignId: string;
  creativeId?: string;
  advertiserName: string;
  title: string;
  description: string;
  mediaUrl?: string;
  mediaType?: AdMediaType;
  destinationUrl: string;
  ctaText: string;
  sponsoredLabel: string;
  requestId: string;
  placementId?: string;
  tracking?: ServedAdTracking;
}

export interface LoomaAdEventTokenPayload {
  [key: string]: unknown;
  kind: 'looma-ad-event';
  eventType: AdEventType;
  jti: string;
  requestId: string;
  campaignId: string;
  upstreamToken: string;
  exp: number;
}

export const DEFAULT_FEED_AD_CADENCE = 3;
export const DEFAULT_STORY_AD_CADENCE = 2;
export const DEFAULT_REEL_AD_CADENCE = 2;
export const AD_VIEWABILITY_THRESHOLD = 0.5;
export const AD_VIEWABILITY_DWELL_MS = 1500;
export const AD_TOKEN_TTL_SECONDS = 600;

const LOOMA_PLACEMENTS = [
  'plc_looma_feed_native',
  'plc_looma_feed_infeed',
  'plc_looma_discover_banner',
] as const;

const VIDEO_EXTENSION_RE = /\.(mp4|webm|mov|m4v|m3u8|ogv)(?:$|\?)/i;

/**
 * Validates that an external ad URL uses strict https:// with a valid hostname
 * and no embedded credentials, control chars, or unsafe protocols.
 */
export function isStrictHttpsUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  if (!/^https:\/\//i.test(trimmed)) return false;
  if (/[\s\u0000-\u001f\u007f]/.test(trimmed)) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:') return false;
  if (!parsed.hostname || parsed.hostname.length > 253) return false;
  if (parsed.username || parsed.password) return false;
  return true;
}

/**
 * Extracts and validates the 2-letter ISO country code strictly from Cloudflare's
 * `request.cf.country` metadata, ignoring any client-supplied country parameter.
 */
export function extractCloudflareCountry(cfCountry: unknown): string {
  if (typeof cfCountry !== 'string') return 'US';
  const normalized = cfCountry.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) return 'US';
  if (normalized === 'XX' || normalized === 'T1') return 'US';
  return normalized;
}

export function inferDeviceCategory(
  hint: string | undefined | null,
  userAgent: string | undefined | null
): 'mobile' | 'tablet' | 'desktop' {
  const cleanHint = (hint || '').trim().toLowerCase();
  if (cleanHint === 'mobile' || cleanHint === 'tablet' || cleanHint === 'desktop') {
    return cleanHint;
  }
  const ua = (userAgent || '').toLowerCase();
  if (/(ipad|tablet|playbook|silk)|(android(?!.*mobi))/i.test(ua)) {
    return 'tablet';
  }
  if (/(mobi|iphone|ipod|android.*mobile|blackberry|opera mini|iemobile)/i.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}

export function inferAdMediaType(
  mediaUrl: string | undefined,
  declaredFormat?: string
): AdMediaType | undefined {
  if (!mediaUrl) return undefined;
  const fmt = (declaredFormat || '').trim().toLowerCase();
  if (fmt === 'video' || VIDEO_EXTENSION_RE.test(mediaUrl)) {
    return 'video';
  }
  return 'image';
}

/**
 * Resolves an upstream media URL, allowing root-relative paths (e.g. "/api/media/...")
 * ONLY when a valid https:// mediaBaseUrl is provided, and strictly rejecting http://,
 * protocol-relative //, or script/data schemes.
 */
export function resolveUpstreamMediaUrl(
  rawUrl: unknown,
  mediaBaseUrl?: string
): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    if (!isStrictHttpsUrl(mediaBaseUrl)) return null;
    try {
      const resolved = new URL(trimmed, mediaBaseUrl.trim()).toString();
      return isStrictHttpsUrl(resolved) ? resolved : null;
    } catch {
      return null;
    }
  }
  return isStrictHttpsUrl(trimmed) ? trimmed : null;
}

/**
 * Sanitizes and validates a raw upstream ad payload. Rejects any ad whose
 * destinationUrl or provided mediaUrl fails strict https:// validation.
 */
export function sanitizeServedAd(
  raw: unknown,
  options?: { mediaBaseUrl?: string }
): ServedAd | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;

  const adObj =
    rec.ad && typeof rec.ad === 'object'
      ? (rec.ad as Record<string, unknown>)
      : rec;
  const trackingObj =
    rec.tracking && typeof rec.tracking === 'object'
      ? (rec.tracking as Record<string, unknown>)
      : adObj.tracking && typeof adObj.tracking === 'object'
        ? (adObj.tracking as Record<string, unknown>)
        : undefined;

  const destinationUrlRaw = adObj.destinationUrl;
  if (!isStrictHttpsUrl(destinationUrlRaw)) {
    return null;
  }

  const rawMedia = adObj.mediaUrl;
  let mediaUrl: string | undefined;
  if (typeof rawMedia === 'string' && rawMedia.trim().length > 0) {
    const resolvedMedia = resolveUpstreamMediaUrl(rawMedia, options?.mediaBaseUrl);
    if (!resolvedMedia) {
      return null;
    }
    mediaUrl = resolvedMedia;
  } else if (rawMedia !== undefined && rawMedia !== null && rawMedia !== '') {
    return null;
  }

  const campaignId =
    typeof adObj.campaignId === 'string' && adObj.campaignId.trim()
      ? adObj.campaignId.trim()
      : '';
  const title =
    typeof adObj.title === 'string' && adObj.title.trim() ? adObj.title.trim() : '';
  const requestId =
    typeof rec.requestId === 'string' && rec.requestId.trim()
      ? rec.requestId.trim()
      : typeof adObj.requestId === 'string' && adObj.requestId.trim()
        ? adObj.requestId.trim()
        : '';

  if (!campaignId || !title || !requestId) {
    return null;
  }

  const creativeId =
    typeof adObj.creativeId === 'string' && adObj.creativeId.trim()
      ? adObj.creativeId.trim()
      : undefined;

  const advertiserName =
    (typeof adObj.advertiserName === 'string' && adObj.advertiserName.trim()) ||
    (typeof adObj.brandName === 'string' && adObj.brandName.trim()) ||
    (typeof adObj.campaignName === 'string' && adObj.campaignName.trim()) ||
    title;

  const description =
    typeof adObj.description === 'string' ? adObj.description.trim() : '';

  const ctaText =
    typeof adObj.ctaText === 'string' && adObj.ctaText.trim()
      ? adObj.ctaText.trim()
      : 'Learn more';

  const mediaType = inferAdMediaType(
    mediaUrl,
    typeof adObj.mediaType === 'string'
      ? adObj.mediaType
      : typeof adObj.format === 'string'
        ? adObj.format
        : undefined
  );

  const placementId =
    typeof rec.placementId === 'string' && rec.placementId.trim()
      ? rec.placementId.trim()
      : typeof adObj.placementId === 'string' && adObj.placementId.trim()
        ? adObj.placementId.trim()
        : undefined;

  const tracking: ServedAdTracking | undefined =
    trackingObj &&
    typeof trackingObj.impressionToken === 'string' &&
    typeof trackingObj.clickToken === 'string'
      ? {
          impressionToken: trackingObj.impressionToken,
          clickToken: trackingObj.clickToken,
          ...(typeof trackingObj.videoToken === 'string' && trackingObj.videoToken
            ? { videoToken: trackingObj.videoToken }
            : {}),
          ...(typeof trackingObj.conversionToken === 'string' && trackingObj.conversionToken
            ? { conversionToken: trackingObj.conversionToken }
            : {}),
        }
      : undefined;

  return {
    campaignId,
    ...(creativeId ? { creativeId } : {}),
    advertiserName,
    title,
    description,
    ...(mediaUrl ? { mediaUrl, mediaType } : {}),
    destinationUrl: destinationUrlRaw.trim(),
    ctaText,
    sponsoredLabel: 'Sponsored',
    requestId,
    ...(placementId ? { placementId } : {}),
    ...(tracking ? { tracking } : {}),
  };
}

export function buildLoomaPlacementSlots(limit: number, offset: number = 0): Array<{
  slotIndex: number;
  placementId: string;
}> {
  const safeLimit = Math.max(1, Math.min(5, Math.floor(limit || 1)));
  const safeOffset = Math.max(0, Math.floor(offset || 0));
  const slots: Array<{ slotIndex: number; placementId: string }> = [];
  for (let i = 0; i < safeLimit; i += 1) {
    const slotIndex = safeOffset + i;
    slots.push({
      slotIndex,
      placementId: LOOMA_PLACEMENTS[slotIndex % LOOMA_PLACEMENTS.length],
    });
  }
  return slots;
}

export function deduplicateAds(
  ads: ServedAd[],
  excludedCampaignIds: ReadonlySet<string> = new Set(),
  excludedCreativeIds: ReadonlySet<string> = new Set()
): ServedAd[] {
  const seenCampaigns = new Set<string>(excludedCampaignIds);
  const seenCreatives = new Set<string>(excludedCreativeIds);
  const out: ServedAd[] = [];

  for (const ad of ads) {
    const clean = sanitizeServedAd(ad);
    if (!clean) continue;
    if (seenCampaigns.has(clean.campaignId)) continue;
    if (clean.creativeId && seenCreatives.has(clean.creativeId)) continue;
    seenCampaigns.add(clean.campaignId);
    if (clean.creativeId) seenCreatives.add(clean.creativeId);
    out.push(clean);
  }
  return out;
}

export function parseExcludeIdsParam(raw: string | undefined | null): Set<string> {
  const out = new Set<string>();
  if (!raw || typeof raw !== 'string') return out;
  for (const part of raw.split(',')) {
    const clean = part.trim();
    if (clean && clean.length <= 120 && /^[a-zA-Z0-9_.:-]+$/.test(clean)) {
      out.add(clean);
      if (out.size >= 50) break;
    }
  }
  return out;
}

export type FeedTimelineEntry<T> =
  | { kind: 'post'; post: T; postIndex: number }
  | { kind: 'ad'; ad: ServedAd; slotIndex: number };

/**
 * Interleaves unique sponsored ads after every `cadence` organic posts.
 * Never repeats a campaign or renders an ad if fewer than `cadence` posts exist.
 */
export function interleaveAdsIntoFeed<T>(
  posts: T[],
  ads: ServedAd[],
  cadence: number = DEFAULT_FEED_AD_CADENCE,
  hiddenCampaignIds: ReadonlySet<string> = new Set()
): FeedTimelineEntry<T>[] {
  const safeCadence = Math.max(2, Math.floor(cadence || DEFAULT_FEED_AD_CADENCE));
  const uniqueAds = deduplicateAds(ads, hiddenCampaignIds);
  const entries: FeedTimelineEntry<T>[] = [];
  let nextAdCursor = 0;

  for (let i = 0; i < posts.length; i += 1) {
    entries.push({ kind: 'post', post: posts[i], postIndex: i });
    if ((i + 1) % safeCadence === 0 && nextAdCursor < uniqueAds.length) {
      entries.push({
        kind: 'ad',
        ad: uniqueAds[nextAdCursor],
        slotIndex: nextAdCursor,
      });
      nextAdCursor += 1;
    }
  }

  return entries;
}

/**
 * Computes which zero-based page indices should trigger ad slot loads without
 * re-fetching existing pages when unrelated post counts change.
 */
export function computeRequiredFeedAdSlots(
  visibleItemCount: number,
  cadence: number = DEFAULT_FEED_AD_CADENCE
): number {
  const safeCadence = Math.max(2, Math.floor(cadence || DEFAULT_FEED_AD_CADENCE));
  if (visibleItemCount < safeCadence) return 0;
  return Math.floor(visibleItemCount / safeCadence);
}

/**
 * Determines which Story group transition should display a Sponsored Story slide
 * (e.g., after group index 0 when >= 2 groups exist, then every 2 groups).
 */
export function pickStoryAdAfterGroupIndex(
  groupIndex: number,
  totalGroups: number,
  ads: ServedAd[],
  hiddenCampaignIds: ReadonlySet<string> = new Set()
): ServedAd | null {
  if (totalGroups < 2 || groupIndex < 0 || groupIndex >= totalGroups - 1) {
    return null;
  }
  const slotPosition = groupIndex % DEFAULT_STORY_AD_CADENCE === 0
    ? Math.floor(groupIndex / DEFAULT_STORY_AD_CADENCE)
    : -1;
  if (slotPosition < 0) return null;
  const unique = deduplicateAds(ads, hiddenCampaignIds);
  return unique[slotPosition] || null;
}

/**
 * Determines whether a Sponsored Reel/Media slide follows the given media index.
 */
export function pickReelAdAfterIndex(
  mediaIndex: number,
  totalMedia: number,
  ads: ServedAd[],
  hiddenCampaignIds: ReadonlySet<string> = new Set()
): ServedAd | null {
  if (totalMedia < 2 || mediaIndex < 0 || mediaIndex >= totalMedia - 1) {
    return null;
  }
  const isInsertionPoint =
    totalMedia === 2
      ? mediaIndex === 0
      : (mediaIndex + 1) % DEFAULT_REEL_AD_CADENCE === 0;
  if (!isInsertionPoint) return null;
  const slotPosition =
    totalMedia === 2
      ? 0
      : Math.floor((mediaIndex + 1) / DEFAULT_REEL_AD_CADENCE) - 1;
  const unique = deduplicateAds(ads, hiddenCampaignIds);
  return unique[slotPosition] || null;
}

/**
 * Atomic in-memory single-use replay guard for signed Looma ad event tokens.
 * Rejects duplicate consumption of the same jti or (eventType, requestId).
 */
export class AdEventReplayGuard {
  private readonly consumed = new Map<string, number>();

  constructor(private readonly maxEntries: number = 10_000) {}

  private prune(nowMs: number): void {
    for (const [k, expiresAt] of this.consumed.entries()) {
      if (expiresAt <= nowMs) {
        this.consumed.delete(k);
      }
    }
    while (this.consumed.size > this.maxEntries) {
      const oldest = this.consumed.keys().next().value;
      if (!oldest) break;
      this.consumed.delete(oldest);
    }
  }

  tryConsume(
    eventType: AdEventType,
    jti: string,
    requestId: string,
    expiresAtMs: number,
    nowMs: number = Date.now()
  ): { accepted: true } | { accepted: false; reason: 'duplicate_event' } {
    if (this.consumed.size > this.maxEntries * 0.9) {
      this.prune(nowMs);
    }

    const jtiKey = `jti:${jti}`;
    const reqKey = `req:${eventType}:${requestId}`;

    const existingJtiExp = this.consumed.get(jtiKey);
    if (existingJtiExp !== undefined && existingJtiExp > nowMs) {
      return { accepted: false, reason: 'duplicate_event' };
    }

    const existingReqExp = this.consumed.get(reqKey);
    if (existingReqExp !== undefined && existingReqExp > nowMs) {
      return { accepted: false, reason: 'duplicate_event' };
    }

    const ttlMs = Math.max(expiresAtMs, nowMs + 60_000);
    this.consumed.set(jtiKey, ttlMs);
    this.consumed.set(reqKey, ttlMs);
    return { accepted: true };
  }
}
