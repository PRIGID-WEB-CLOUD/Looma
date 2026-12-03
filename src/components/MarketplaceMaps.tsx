import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Compass,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Search,
  Store,
  X,
} from 'lucide-react';
import type { MarketplaceProduct, MarketplaceStore } from '../types/marketplace';
import { getActiveProfileHeaders } from '../services/activeProfileHeaders';
import {
  buildGoogleMapsPlaceUrl,
  buildStorefrontMapSummaries,
  extractAddressComponentsFromPlace,
  isGoogleMapsQuotaError,
  type ParsedGooglePlaceAddress,
  type StorefrontMapSummary,
} from '../utils/marketplaceMapsLogic';
import { VerifiedBadge } from './VerifiedBadge';

const MAPS_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];
const MAPS_DEMO_MAP_ID = 'DEMO_MAP_ID';

interface ResolvedPlaceLocation {
  lat: number;
  lng: number;
  formattedAddress: string;
  googleMapsUri?: string;
}

// Ephemeral in-session memory cache (never persisted to localStorage/DB to comply with Google Maps Platform ToS).
const sessionGeocodeMemoryCache = new Map<string, ResolvedPlaceLocation | null>();

let cachedRuntimeMapsKey: string | null = null;
let inflightMapsConfigPromise: Promise<string> | null = null;

async function fetchRuntimeMapsApiKey(): Promise<string> {
  const envKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';
  if (envKey) {
    cachedRuntimeMapsKey = envKey;
    return envKey;
  }
  if (cachedRuntimeMapsKey !== null) {
    return cachedRuntimeMapsKey;
  }
  if (!inflightMapsConfigPromise) {
    inflightMapsConfigPromise = fetch('/api/maps/config', {
      cache: 'no-store',
      headers: {
        ...getActiveProfileHeaders(),
      },
    })
      .then(async (res) => {
        if (!res.ok) return '';
        const data = (await res.json().catch(() => ({}))) as { apiKey?: unknown };
        return typeof data.apiKey === 'string' ? data.apiKey.trim() : '';
      })
      .catch(() => '')
      .then((key) => {
        cachedRuntimeMapsKey = key;
        return key;
      });
  }
  return inflightMapsConfigPromise;
}

interface LoomaMapsContextValue {
  hasApiKey: boolean;
  loadingKey: boolean;
  regionCode: string;
}

const LoomaMapsContext = createContext<LoomaMapsContextValue>({
  hasApiKey: false,
  loadingKey: false,
  regionCode: 'US',
});

function MapsQuotaWatcher() {
  const status = useApiLoadingStatus();
  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  }, [status]);
  return null;
}

export function LoomaMapsProvider({
  regionCode = 'US',
  children,
}: {
  regionCode?: string;
  children: ReactNode;
}) {
  const initialEnvKey =
    (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() ||
    cachedRuntimeMapsKey ||
    '';
  const [apiKey, setApiKey] = useState<string>(initialEnvKey);
  const [loadingKey, setLoadingKey] = useState<boolean>(!initialEnvKey);

  useEffect(() => {
    if (apiKey) {
      setLoadingKey(false);
      return;
    }
    let active = true;
    void fetchRuntimeMapsApiKey().then((resolved) => {
      if (!active) return;
      setApiKey(resolved);
      setLoadingKey(false);
    });
    return () => {
      active = false;
    };
  }, [apiKey]);

  const normalizedRegion = (regionCode && regionCode !== 'ALL' ? regionCode : 'US').toUpperCase();
  const contextValue = useMemo<LoomaMapsContextValue>(
    () => ({
      hasApiKey: Boolean(apiKey),
      loadingKey,
      regionCode: normalizedRegion,
    }),
    [apiKey, loadingKey, normalizedRegion]
  );

  if (!apiKey) {
    return (
      <LoomaMapsContext.Provider value={contextValue}>{children}</LoomaMapsContext.Provider>
    );
  }

  return (
    <LoomaMapsContext.Provider value={contextValue}>
      <APIProvider
        apiKey={apiKey}
        libraries={['places', 'marker']}
        language="en"
        region={normalizedRegion}
      >
        <MapsQuotaWatcher />
        {children}
      </APIProvider>
    </LoomaMapsContext.Provider>
  );
}

interface PlaceSuggestionItem {
  id: string;
  mainText: string;
  secondaryText: string;
  fullText: string;
  rawPrediction: google.maps.places.PlacePrediction;
}

export interface PlacesAddressAutocompleteInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onPlaceSelected?: (parsed: ParsedGooglePlaceAddress) => void;
  placeholder?: string;
  required?: boolean;
  autoComplete?: string;
  mode?: 'address' | 'city';
  regionCode?: string;
  className?: string;
  ariaLabel?: string;
  testId?: string;
}

function PlacesAutocompleteConnected({
  id,
  value,
  onChange,
  onPlaceSelected,
  placeholder,
  required,
  autoComplete,
  mode = 'address',
  regionCode,
  className,
  ariaLabel,
  testId,
}: PlacesAddressAutocompleteInputProps) {
  const placesLib = useMapsLibrary('places');
  const { regionCode: ctxRegion } = useContext(LoomaMapsContext);
  const [suggestions, setSuggestions] = useState<PlaceSuggestionItem[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const skipNextFetchRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const effectiveRegion =
    regionCode && regionCode !== 'ALL' ? regionCode.toLowerCase() : ctxRegion.toLowerCase();

  useEffect(() => {
    if (!placesLib || skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }
    const trimmed = value.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        setSearching(true);
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        const request: google.maps.places.AutocompleteRequest = {
          input: trimmed,
          sessionToken: sessionTokenRef.current,
          language: 'en',
          region: effectiveRegion,
        };
        if (mode === 'city') {
          request.includedPrimaryTypes = ['(cities)'];
        } else if (regionCode && regionCode !== 'ALL' && regionCode.length === 2) {
          request.includedRegionCodes = [regionCode.toLowerCase()];
        }

        const response = await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions(request);
        if (!active) return;

        const nextItems: PlaceSuggestionItem[] = [];
        for (const entry of response?.suggestions || []) {
          const pred = entry.placePrediction;
          if (!pred) continue;
          const fullText = pred.text?.text || '';
          const mainText = pred.mainText?.text || fullText;
          const secondaryText = pred.secondaryText?.text || '';
          if (!fullText) continue;
          nextItems.push({
            id: pred.placeId || fullText,
            mainText,
            secondaryText,
            fullText,
            rawPrediction: pred,
          });
        }
        setSuggestions(nextItems.slice(0, 5));
        setActiveIndex(-1);
        setOpen(nextItems.length > 0);
      } catch (err) {
        if (!active) return;
        if (isGoogleMapsQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setSuggestions([]);
        setOpen(false);
      } finally {
        if (active) setSearching(false);
      }
    }, 320);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [value, placesLib, mode, regionCode, effectiveRegion]);

  const handleSelectSuggestion = async (item: PlaceSuggestionItem) => {
    skipNextFetchRef.current = true;
    setOpen(false);
    setSuggestions([]);
    setActiveIndex(-1);

    if (!placesLib) {
      onChange(item.fullText);
      return;
    }

    try {
      const place = item.rawPrediction.toPlace();
      await place.fetchFields({
        fields: ['addressComponents', 'formattedAddress', 'location', 'displayName'],
      });
      const parsed = extractAddressComponentsFromPlace({
        formattedAddress: place.formattedAddress,
        displayName: place.displayName,
        location: place.location,
        addressComponents: place.addressComponents,
      });

      sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
      onChange(
        mode === 'city'
          ? parsed.city || item.mainText || item.fullText
          : parsed.streetAddress || item.mainText || item.fullText
      );
      onPlaceSelected?.(parsed);
    } catch (err) {
      if (isGoogleMapsQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      onChange(item.mainText || item.fullText);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          id={id}
          data-testid={testId}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-label={ariaLabel}
          required={required}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (!open || suggestions.length === 0) return;
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActiveIndex((prev) => (prev + 1) % suggestions.length);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
            } else if (e.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
              e.preventDefault();
              void handleSelectSuggestion(suggestions[activeIndex]);
            } else if (e.key === 'Escape') {
              setOpen(false);
            }
          }}
          placeholder={placeholder}
          className={`${className || ''} pr-9`}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
          {searching ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <MapPin className="w-4 h-4" aria-hidden="true" />
          )}
        </span>
      </div>

      {open && suggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute z-40 left-0 right-0 mt-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg overflow-hidden divide-y divide-slate-100 dark:divide-slate-800"
        >
          {suggestions.map((item, idx) => (
            <li key={item.id}>
              <button
                type="button"
                role="option"
                aria-selected={idx === activeIndex}
                onMouseDown={(e) => {
                  // Select before input blur closes popover
                  e.preventDefault();
                  void handleSelectSuggestion(item);
                }}
                className={`w-full px-3.5 py-2.5 text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                  idx === activeIndex
                    ? 'bg-blue-50 dark:bg-blue-950/50'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                }`}
              >
                <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-white truncate">
                    {item.mainText}
                  </p>
                  {item.secondaryText && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {item.secondaryText}
                    </p>
                  )}
                </div>
              </button>
            </li>
          ))}
          <li className="px-3 py-1.5 bg-slate-50 dark:bg-slate-950 text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-end">
            Powered by Google
          </li>
        </ul>
      )}
    </div>
  );
}

export function PlacesAddressAutocompleteInput(props: PlacesAddressAutocompleteInputProps) {
  const { hasApiKey } = useContext(LoomaMapsContext);
  if (!hasApiKey) {
    return (
      <input
        id={props.id}
        data-testid={props.testId}
        type="text"
        required={props.required}
        autoComplete={props.autoComplete}
        aria-label={props.ariaLabel}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
        className={props.className}
      />
    );
  }
  return <PlacesAutocompleteConnected {...props} />;
}

interface StorefrontMarkerNode {
  summary: StorefrontMapSummary;
  location: ResolvedPlaceLocation;
  zIndex: number;
}

function StorefrontAdvancedMarker({
  node,
  selected,
  onSelect,
}: {
  node: StorefrontMarkerNode;
  selected: boolean;
  onSelect: (node: StorefrontMarkerNode, marker: google.maps.marker.AdvancedMarkerElement) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat: node.location.lat, lng: node.location.lng }}
      zIndex={selected ? 1000 : node.zIndex}
      title={`${node.summary.store.name} (${node.summary.searchQuery})`}
      onClick={() => {
        if (marker) {
          onSelect(node, marker);
        }
      }}
    >
      <Pin
        background={selected ? '#2563eb' : '#0f172a'}
        borderColor={selected ? '#1d4ed8' : '#334155'}
        glyphColor="#ffffff"
        glyphText={String(Math.min(99, Math.max(1, node.summary.activeCount)))}
        scale={selected ? 1.18 : 1}
      />
    </AdvancedMarker>
  );
}

function MapViewportController({
  markers,
  selectedLocation,
  focusCoord,
}: {
  markers: StorefrontMarkerNode[];
  selectedLocation: ResolvedPlaceLocation | null;
  focusCoord: { lat: number; lng: number } | null;
}) {
  const map = useMap();
  const coreLib = useMapsLibrary('core');

  useEffect(() => {
    if (!map || !focusCoord) return;
    map.panTo(focusCoord);
    const curZoom = map.getZoom() ?? 2;
    if (curZoom < 10) map.setZoom(11);
  }, [map, focusCoord]);

  useEffect(() => {
    if (!map || !selectedLocation) return;
    map.panTo({ lat: selectedLocation.lat, lng: selectedLocation.lng });
    const curZoom = map.getZoom() ?? 2;
    if (curZoom < 10) map.setZoom(11);
  }, [map, selectedLocation]);

  useEffect(() => {
    if (!map || !coreLib || markers.length === 0 || focusCoord || selectedLocation) return;
    if (markers.length === 1) {
      map.panTo({ lat: markers[0].location.lat, lng: markers[0].location.lng });
      map.setZoom(10);
      return;
    }
    const bounds = new coreLib.LatLngBounds();
    for (const m of markers) {
      bounds.extend({ lat: m.location.lat, lng: m.location.lng });
    }
    map.fitBounds(bounds, 48);
  }, [map, coreLib, markers, focusCoord, selectedLocation]);

  return null;
}

export interface MarketplaceMapExplorerProps {
  stores: MarketplaceStore[];
  products: MarketplaceProduct[];
  marketLocation: string;
  selectedCountry: string;
  onSelectStorefront: (store: MarketplaceStore) => void;
  onOpenBusinessProfile?: (slug: string) => void;
  onClose?: () => void;
}

function MarketplaceMapExplorerInner({
  stores,
  products,
  marketLocation,
  selectedCountry,
  onSelectStorefront,
  onOpenBusinessProfile,
  onClose,
}: MarketplaceMapExplorerProps) {
  const placesLib = useMapsLibrary('places');
  const { regionCode } = useContext(LoomaMapsContext);

  const summaries = useMemo(
    () => buildStorefrontMapSummaries(stores, products),
    [stores, products]
  );

  const [resolvedMap, setResolvedMap] = useState<Record<string, ResolvedPlaceLocation | null>>({});
  const [resolving, setResolving] = useState(false);
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);
  const [selectedMarkerEl, setSelectedMarkerEl] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [userCoord, setUserCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [areaSearch, setAreaSearch] = useState(marketLocation !== 'Local' ? marketLocation : '');
  const [locatingMe, setLocatingMe] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  const resolvePlaceText = useCallback(
    async (query: string, cacheKey: string): Promise<ResolvedPlaceLocation | null> => {
      if (sessionGeocodeMemoryCache.has(cacheKey)) {
        return sessionGeocodeMemoryCache.get(cacheKey) || null;
      }
      if (!placesLib) return null;
      try {
        const res = await placesLib.Place.searchByText({
          textQuery: query,
          fields: ['id', 'displayName', 'formattedAddress', 'location', 'googleMapsURI'],
          maxResultCount: 1,
          language: 'en',
          region: (selectedCountry !== 'ALL' ? selectedCountry : regionCode).toLowerCase(),
        });
        const first = res?.places?.[0];
        if (!first?.location) {
          sessionGeocodeMemoryCache.set(cacheKey, null);
          return null;
        }
        const resolved: ResolvedPlaceLocation = {
          lat: first.location.lat(),
          lng: first.location.lng(),
          formattedAddress: first.formattedAddress || query,
          googleMapsUri: first.googleMapsURI || undefined,
        };
        sessionGeocodeMemoryCache.set(cacheKey, resolved);
        return resolved;
      } catch (err) {
        if (isGoogleMapsQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        return null;
      }
    },
    [placesLib, selectedCountry, regionCode]
  );

  useEffect(() => {
    if (!placesLib || summaries.length === 0) return;
    let active = true;

    const uniqueQueries = new Map<string, string>();
    for (const s of summaries) {
      if (!uniqueQueries.has(s.cacheKey)) {
        uniqueQueries.set(s.cacheKey, s.searchQuery);
      }
      if (uniqueQueries.size >= 8) break;
    }

    const immediate: Record<string, ResolvedPlaceLocation | null> = {};
    const pending: Array<[string, string]> = [];
    for (const [k, q] of uniqueQueries.entries()) {
      if (sessionGeocodeMemoryCache.has(k)) {
        immediate[k] = sessionGeocodeMemoryCache.get(k) || null;
      } else {
        pending.push([k, q]);
      }
    }
    if (Object.keys(immediate).length > 0) {
      setResolvedMap((prev) => ({ ...prev, ...immediate }));
    }
    if (pending.length === 0) return;

    setResolving(true);
    void Promise.all(
      pending.map(async ([k, q]) => [k, await resolvePlaceText(q, k)] as const)
    )
      .then((results) => {
        if (!active) return;
        const patch: Record<string, ResolvedPlaceLocation | null> = {};
        for (const [k, val] of results) {
          patch[k] = val;
        }
        setResolvedMap((prev) => ({ ...prev, ...patch }));
      })
      .finally(() => {
        if (active) setResolving(false);
      });

    return () => {
      active = false;
    };
  }, [placesLib, summaries, resolvePlaceText]);

  const markerNodes = useMemo<StorefrontMarkerNode[]>(() => {
    const withCoords: Array<{ summary: StorefrontMapSummary; location: ResolvedPlaceLocation }> = [];
    for (const s of summaries) {
      const loc = resolvedMap[s.cacheKey];
      if (!loc) continue;
      withCoords.push({ summary: s, location: loc });
    }
    return withCoords
      .sort((a, b) => b.location.lat - a.location.lat)
      .map((item, idx) => ({
        ...item,
        zIndex: idx + 1,
      }));
  }, [summaries, resolvedMap]);

  const selectedNode = useMemo(
    () => markerNodes.find((n) => n.summary.store.id === selectedStoreId) || null,
    [markerNodes, selectedStoreId]
  );

  const handleUseMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoMessage('Browser geolocation is unavailable.');
      return;
    }
    setLocatingMe(true);
    setGeoMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoord({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocatingMe(false);
      },
      () => {
        setGeoMessage('Location permission denied or unavailable.');
        setLocatingMe(false);
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const handleSearchArea = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = areaSearch.trim();
    if (!q) return;
    setResolving(true);
    setGeoMessage(null);
    const found = await resolvePlaceText(q, `area:${q.toLowerCase()}`);
    setResolving(false);
    if (found) {
      setUserCoord({ lat: found.lat, lng: found.lng });
      setInfoOpen(false);
    } else {
      setGeoMessage(`Could not find "${q}" on Google Maps.`);
    }
  };

  return (
    <section
      data-testid="marketplace-map-explorer"
      aria-label="Interactive Marketplace Storefront Map"
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs"
    >
      {/* Map Header Controls */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
              Storefront Locator Map
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
              {markerNodes.length > 0
                ? `${markerNodes.length} ${markerNodes.length === 1 ? 'storefront' : 'storefronts'} pinned`
                : resolving
                  ? 'Locating active storefronts...'
                  : 'Browse verified storefront hubs'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={(e) => void handleSearchArea(e)} className="flex items-center gap-1.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="text"
                value={areaSearch}
                onChange={(e) => setAreaSearch(e.target.value)}
                placeholder="Jump to city..."
                aria-label="Jump to city on map"
                className="min-h-[36px] w-40 sm:w-48 pl-8 pr-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={resolving || !areaSearch.trim()}
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              Go
            </button>
          </form>

          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={locatingMe}
            className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>{locatingMe ? 'Locating...' : 'Near me'}</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close map view"
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Grid view</span>
            </button>
          )}
        </div>
      </div>

      {geoMessage && (
        <div className="px-4 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200/70 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300">
          {geoMessage}
        </div>
      )}

      {/* Map + Storefront Directory Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-8 relative h-[380px] sm:h-[440px] w-full bg-slate-100 dark:bg-slate-950">
          <GoogleMap
            mapId={MAPS_DEMO_MAP_ID}
            defaultCenter={{ lat: 0, lng: 0 }}
            defaultZoom={2}
            gestureHandling="greedy"
            internalUsageAttributionIds={MAPS_ATTRIBUTION_IDS}
            className="w-full h-full"
          >
            <MapViewportController
              markers={markerNodes}
              selectedLocation={selectedNode?.location || null}
              focusCoord={userCoord}
            />

            {userCoord && (
              <AdvancedMarker position={userCoord} title="Selected area">
                <Pin background="#059669" borderColor="#047857" glyphColor="#ffffff" scale={0.95} />
              </AdvancedMarker>
            )}

            {markerNodes.map((node) => (
              <StorefrontAdvancedMarker
                key={node.summary.store.id}
                node={node}
                selected={node.summary.store.id === selectedStoreId}
                onSelect={(clickedNode, markerEl) => {
                  setSelectedStoreId(clickedNode.summary.store.id);
                  setSelectedMarkerEl(markerEl);
                  setInfoOpen(true);
                }}
              />
            ))}

            {infoOpen && selectedNode && selectedMarkerEl && (
              <InfoWindow
                anchor={selectedMarkerEl}
                pixelOffset={[0, -4]}
                onCloseClick={() => setInfoOpen(false)}
              >
                <div className="min-w-[200px] max-w-[250px] p-1 space-y-2 text-slate-900">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold leading-tight truncate">
                        {selectedNode.summary.store.name}
                      </p>
                      <p className="text-xs text-slate-600 truncate">
                        {selectedNode.location.formattedAddress || selectedNode.summary.searchQuery}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 tabular-nums">
                    {selectedNode.summary.activeCount}{' '}
                    {selectedNode.summary.activeCount === 1 ? 'active listing' : 'active listings'}
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectStorefront(selectedNode.summary.store)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                    >
                      Shop storefront
                    </button>
                    <a
                      href={buildGoogleMapsPlaceUrl({
                        googleMapsUri: selectedNode.location.googleMapsUri,
                        query: selectedNode.location.formattedAddress || selectedNode.summary.searchQuery,
                        lat: selectedNode.location.lat,
                        lng: selectedNode.location.lng,
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 inline-flex items-center gap-1"
                    >
                      <span>Maps</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        </div>

        {/* Storefront Directory List */}
        <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 max-h-[300px] lg:max-h-[440px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {summaries.length === 0 ? (
            <div className="p-6 text-center space-y-2">
              <Store className="w-7 h-7 mx-auto text-slate-400" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                No storefront locations listed yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Storefronts that publish a city or region appear on the map automatically.
              </p>
            </div>
          ) : (
            summaries.map((item) => {
              const resolved = resolvedMap[item.cacheKey];
              const isSelected = selectedStoreId === item.store.id;
              return (
                <div
                  key={item.store.id}
                  className={`p-3.5 flex items-start justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-blue-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStoreId(item.store.id);
                      setInfoOpen(false);
                      if (resolved) {
                        setUserCoord({ lat: resolved.lat, lng: resolved.lng });
                      }
                    }}
                    className="flex items-start gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                  >
                    {item.store.logoUrl ? (
                      <img
                        src={item.store.logoUrl}
                        alt={item.store.name}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                        <Store className="w-4 h-4 text-slate-500" aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {item.store.name}
                        </span>
                        {item.store.verified && <VerifiedBadge size={13} />}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {resolved?.formattedAddress || item.searchQuery}
                      </p>
                      <p className="text-[11px] font-medium text-blue-600 dark:text-blue-400 tabular-nums mt-0.5">
                        {item.activeCount} {item.activeCount === 1 ? 'listing' : 'listings'}
                      </p>
                    </div>
                  </button>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectStorefront(item.store)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[11px] font-semibold cursor-pointer"
                    >
                      Filter
                    </button>
                    {onOpenBusinessProfile && item.store.slug && (
                      <button
                        type="button"
                        onClick={() => onOpenBusinessProfile(item.store.slug)}
                        className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:underline cursor-pointer"
                      >
                        Profile
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}

export function MarketplaceMapExplorer(props: MarketplaceMapExplorerProps) {
  const { hasApiKey, loadingKey } = useContext(LoomaMapsContext);
  if (loadingKey) {
    return (
      <div
        data-testid="marketplace-map-loading"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 h-[360px] flex items-center justify-center text-sm text-slate-500 dark:text-slate-400 gap-2"
      >
        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
        <span>Loading Google Maps...</span>
      </div>
    );
  }
  if (!hasApiKey) {
    return (
      <div
        data-testid="marketplace-map-unavailable"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-2"
      >
        <MapPin className="w-7 h-7 mx-auto text-slate-400" aria-hidden="true" />
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Google Maps is unavailable right now
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Storefronts can still be filtered by location and country using the location picker.
        </p>
      </div>
    );
  }
  return <MarketplaceMapExplorerInner {...props} />;
}

function ProductLocationMapInner({
  storeName,
  locationText,
}: {
  storeName: string;
  locationText: string;
}) {
  const placesLib = useMapsLibrary('places');
  const map = useMap();
  const [resolved, setResolved] = useState<ResolvedPlaceLocation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!placesLib || !locationText.trim()) {
      setLoading(false);
      return;
    }
    const cacheKey = locationText.trim().toLowerCase();
    if (sessionGeocodeMemoryCache.has(cacheKey)) {
      setResolved(sessionGeocodeMemoryCache.get(cacheKey) || null);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    void placesLib.Place.searchByText({
      textQuery: locationText.trim(),
      fields: ['id', 'displayName', 'formattedAddress', 'location', 'googleMapsURI'],
      maxResultCount: 1,
      language: 'en',
    })
      .then((res) => {
        if (!active) return;
        const first = res?.places?.[0];
        if (first?.location) {
          const entry: ResolvedPlaceLocation = {
            lat: first.location.lat(),
            lng: first.location.lng(),
            formattedAddress: first.formattedAddress || locationText.trim(),
            googleMapsUri: first.googleMapsURI || undefined,
          };
          sessionGeocodeMemoryCache.set(cacheKey, entry);
          setResolved(entry);
        } else {
          sessionGeocodeMemoryCache.set(cacheKey, null);
        }
      })
      .catch((err: unknown) => {
        if (isGoogleMapsQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [placesLib, locationText]);

  useEffect(() => {
    if (map && resolved) {
      map.panTo({ lat: resolved.lat, lng: resolved.lng });
      map.setZoom(11);
    }
  }, [map, resolved]);

  return (
    <div className="space-y-2">
      <div className="relative h-[220px] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
        {loading && !resolved ? (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-500 gap-2">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Loading map area...</span>
          </div>
        ) : (
          <GoogleMap
            mapId={MAPS_DEMO_MAP_ID}
            defaultCenter={resolved ? { lat: resolved.lat, lng: resolved.lng } : { lat: 0, lng: 0 }}
            defaultZoom={resolved ? 11 : 2}
            gestureHandling="cooperative"
            internalUsageAttributionIds={MAPS_ATTRIBUTION_IDS}
            className="w-full h-full"
          >
            {resolved && (
              <AdvancedMarker
                position={{ lat: resolved.lat, lng: resolved.lng }}
                title={`${storeName} — ${resolved.formattedAddress}`}
              >
                <Pin background="#2563eb" borderColor="#1d4ed8" glyphColor="#ffffff" />
              </AdvancedMarker>
            )}
          </GoogleMap>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="truncate">{resolved?.formattedAddress || locationText}</span>
        <a
          href={buildGoogleMapsPlaceUrl({
            googleMapsUri: resolved?.googleMapsUri,
            query: resolved?.formattedAddress || locationText,
            lat: resolved?.lat,
            lng: resolved?.lng,
          })}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
        >
          <span>Open in Google Maps</span>
          <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

export function ProductStoreLocationMap({
  storeName,
  locationText,
}: {
  storeName: string;
  locationText: string;
}) {
  const { hasApiKey } = useContext(LoomaMapsContext);
  if (!locationText.trim()) return null;
  if (!hasApiKey) {
    return (
      <a
        href={buildGoogleMapsPlaceUrl({ query: locationText })}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
      >
        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
        <span>View {locationText} on Google Maps</span>
        <ExternalLink className="w-3 h-3" aria-hidden="true" />
      </a>
    );
  }
  return <ProductLocationMapInner storeName={storeName} locationText={locationText} />;
}
