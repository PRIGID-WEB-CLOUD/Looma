import type { MarketplaceProduct, MarketplaceStore } from '../types/marketplace';
import { resolveCountryOption } from './countries';

export interface ParsedGooglePlaceAddress {
  streetAddress: string;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;
  countryName: string;
  formattedAddress: string;
  lat?: number;
  lng?: number;
}

export interface PlaceAddressComponentLike {
  longText?: string | null;
  shortText?: string | null;
  types?: string[];
}

export interface PlaceLikeForExtraction {
  formattedAddress?: string | null;
  displayName?: string | null;
  location?: { lat: (() => number) | number; lng: (() => number) | number } | null;
  addressComponents?: PlaceAddressComponentLike[] | null;
}

export function extractAddressComponentsFromPlace(
  place: PlaceLikeForExtraction
): ParsedGooglePlaceAddress {
  const components = Array.isArray(place.addressComponents) ? place.addressComponents : [];
  const findComp = (targetTypes: string[]) =>
    components.find((c) => Array.isArray(c.types) && targetTypes.some((t) => c.types!.includes(t)));

  const streetNumber = (findComp(['street_number'])?.longText || '').trim();
  const route = (findComp(['route'])?.longText || '').trim();
  const subpremise = (findComp(['subpremise'])?.longText || '').trim();

  const cityComp = findComp([
    'locality',
    'postal_town',
    'administrative_area_level_2',
    'sublocality_level_1',
    'sublocality',
  ]);
  const stateComp = findComp(['administrative_area_level_1']);
  const postalComp = findComp(['postal_code']);
  const countryComp = findComp(['country']);

  const rawCountryCode = (countryComp?.shortText || '').trim().toUpperCase();
  const rawCountryName = (countryComp?.longText || '').trim();
  const matchedOption =
    resolveCountryOption(rawCountryCode) || resolveCountryOption(rawCountryName);

  const streetLine = [streetNumber, route].filter(Boolean).join(' ').trim();
  const fullStreet = [streetLine, subpremise ? `Unit ${subpremise}` : '']
    .filter(Boolean)
    .join(', ')
    .trim();

  const formattedAddress = (place.formattedAddress || '').trim();
  const city = (cityComp?.longText || '').trim();
  const state = (stateComp?.longText || '').trim();
  const postalCode = (postalComp?.longText || '').trim();

  let lat: number | undefined;
  let lng: number | undefined;
  if (place.location) {
    const rawLat =
      typeof place.location.lat === 'function' ? place.location.lat() : place.location.lat;
    const rawLng =
      typeof place.location.lng === 'function' ? place.location.lng() : place.location.lng;
    if (Number.isFinite(rawLat) && Number.isFinite(rawLng)) {
      lat = rawLat;
      lng = rawLng;
    }
  }

  return {
    streetAddress: fullStreet || formattedAddress.split(',')[0]?.trim() || (place.displayName || '').trim(),
    city: city || state || '',
    state,
    postalCode,
    countryCode: matchedOption?.code || rawCountryCode,
    countryName: matchedOption?.name || rawCountryName,
    formattedAddress,
    ...(lat !== undefined && lng !== undefined ? { lat, lng } : {}),
  };
}

export function isGoogleMapsQuotaError(error: unknown): boolean {
  if (!error) return false;
  if (typeof error === 'object' && error !== null) {
    const errObj = error as { status?: unknown; code?: unknown; message?: unknown };
    if (errObj.status === 429 || errObj.code === 429) return true;
    const codeStr = String(errObj.code || '').toUpperCase();
    const statusStr = String(errObj.status || '').toUpperCase();
    if (
      codeStr.includes('RESOURCE_EXHAUSTED') ||
      codeStr.includes('OVER_QUERY_LIMIT') ||
      statusStr.includes('RESOURCE_EXHAUSTED') ||
      statusStr.includes('OVER_QUERY_LIMIT')
    ) {
      return true;
    }
  }
  const msg = String(
    typeof error === 'object' && error !== null && 'message' in error
      ? (error as { message?: unknown }).message
      : error
  ).toUpperCase();
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('OVERQUOTAMAPERROR') ||
    msg.includes('QUOTA_EXCEEDED') ||
    msg.includes('HTTP 429') ||
    msg.includes('429 TOO MANY')
  );
}

const NON_GEOGRAPHIC_LOCATION_LABELS = new Set([
  'global atelier',
  'global',
  'worldwide',
  'online',
  'digital',
  'remote',
  'anywhere',
]);

export function buildStorefrontMapSearchQuery(
  store: Pick<MarketplaceStore, 'location' | 'country' | 'countryCode'>
): { query: string; cacheKey: string } | null {
  const rawLoc = (store.location || '').trim();
  const loc = NON_GEOGRAPHIC_LOCATION_LABELS.has(rawLoc.toLowerCase()) ? '' : rawLoc;
  const countryOption =
    resolveCountryOption(store.countryCode) || resolveCountryOption(store.country);
  const countryName = (countryOption?.name || store.country || '').trim();

  if (!loc && !countryName) return null;
  const parts: string[] = [];
  if (loc) parts.push(loc);
  if (countryName && (!loc || !loc.toLowerCase().includes(countryName.toLowerCase()))) {
    parts.push(countryName);
  }
  const query = parts.join(', ').trim();
  if (!query) return null;
  return {
    query,
    cacheKey: query.toLowerCase(),
  };
}

export function buildGoogleMapsPlaceUrl(params: {
  googleMapsUri?: string;
  query?: string;
  lat?: number;
  lng?: number;
}): string {
  const direct = (params.googleMapsUri || '').trim();
  if (direct.startsWith('https://')) {
    return direct;
  }
  const queryText = (params.query || '').trim();
  if (Number.isFinite(params.lat) && Number.isFinite(params.lng)) {
    const coord = `${params.lat},${params.lng}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coord)}`;
  }
  if (queryText) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryText)}`;
  }
  return 'https://www.google.com/maps';
}

export interface StorefrontMapSummary {
  store: MarketplaceStore;
  activeCount: number;
  sampleImageUrl: string;
  searchQuery: string;
  cacheKey: string;
}

export function buildStorefrontMapSummaries(
  stores: MarketplaceStore[],
  products: MarketplaceProduct[]
): StorefrontMapSummary[] {
  const activeCounts = new Map<string, number>();
  const sampleImageByStore = new Map<string, string>();
  const fallbackLocationByStore = new Map<string, Pick<MarketplaceProduct, 'location' | 'country' | 'countryCode'>>();

  for (const prod of products) {
    if (prod.status !== 'ACTIVE') continue;
    activeCounts.set(prod.storeId, (activeCounts.get(prod.storeId) || 0) + 1);
    if (!sampleImageByStore.has(prod.storeId) && prod.imageUrl) {
      sampleImageByStore.set(prod.storeId, prod.imageUrl);
    }
    if (!fallbackLocationByStore.has(prod.storeId) && (prod.location || prod.country || prod.countryCode)) {
      fallbackLocationByStore.set(prod.storeId, {
        location: prod.location,
        country: prod.country,
        countryCode: prod.countryCode,
      });
    }
  }

  const summaries: StorefrontMapSummary[] = [];
  for (const store of stores) {
    if (store.publishStatus !== 'PUBLISHED') continue;
    const prodLoc = fallbackLocationByStore.get(store.id);
    const resolved = buildStorefrontMapSearchQuery({
      location: store.location || prodLoc?.location,
      country: store.country || prodLoc?.country,
      countryCode: store.countryCode || prodLoc?.countryCode,
    });
    if (!resolved) continue;
    summaries.push({
      store,
      activeCount: activeCounts.get(store.id) || 0,
      sampleImageUrl: sampleImageByStore.get(store.id) || store.bannerUrl || store.logoUrl || '',
      searchQuery: resolved.query,
      cacheKey: resolved.cacheKey,
    });
  }
  return summaries;
}
