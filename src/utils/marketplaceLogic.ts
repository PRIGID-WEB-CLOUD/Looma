import type {
  CartItem,
  MarketplaceInboxFilter,
  MarketplaceInboxRole,
  MarketplaceOrder,
  MarketplaceProduct,
  MarketplaceStore,
  OrderStatus,
  PaymentStatus,
  ProductCondition,
} from '../types/marketplace';
import type { ChatThread, UserProfile } from '../types/social';

export type CategoryIconKey =
  | 'car'
  | 'home'
  | 'women'
  | 'men'
  | 'furniture'
  | 'electronics'
  | 'watch'
  | 'bag'
  | 'ceramics'
  | 'antiques'
  | 'appliances'
  | 'arts'
  | 'autoparts'
  | 'baby'
  | 'books'
  | 'digital'
  | 'beauty'
  | 'garden'
  | 'jewelry'
  | 'music'
  | 'pet'
  | 'sports'
  | 'toys';

export interface MarketplaceCategoryEntry {
  name: string;
  iconKey: CategoryIconKey;
}

export const TOP_MARKETPLACE_CATEGORIES: MarketplaceCategoryEntry[] = [
  { name: 'Vehicles', iconKey: 'car' },
  { name: 'Rentals', iconKey: 'home' },
  { name: "Women's clothing & shoes", iconKey: 'women' },
  { name: "Men's clothing & shoes", iconKey: 'men' },
  { name: 'Furniture', iconKey: 'furniture' },
  { name: 'Electronics & computers', iconKey: 'electronics' },
  { name: 'Timepieces', iconKey: 'watch' },
  { name: 'Leather Goods', iconKey: 'bag' },
];

export const ALL_MARKETPLACE_CATEGORIES: MarketplaceCategoryEntry[] = [
  { name: 'Antiques & Collectibles', iconKey: 'antiques' },
  { name: 'Apparel', iconKey: 'men' },
  { name: 'Appliances', iconKey: 'appliances' },
  { name: 'Arts & Crafts', iconKey: 'arts' },
  { name: 'Auto parts', iconKey: 'autoparts' },
  { name: 'Baby & kids', iconKey: 'baby' },
  { name: 'Books, Movies & Music', iconKey: 'books' },
  { name: 'Digital & Studio', iconKey: 'digital' },
  { name: 'Electronics & computers', iconKey: 'electronics' },
  { name: 'Furniture', iconKey: 'furniture' },
  { name: 'Health & Beauty', iconKey: 'beauty' },
  { name: 'Home & Ceramics', iconKey: 'ceramics' },
  { name: 'Home & Garden', iconKey: 'garden' },
  { name: 'Jewelry & Accessories', iconKey: 'jewelry' },
  { name: 'Leather Goods', iconKey: 'bag' },
  { name: "Men's clothing & shoes", iconKey: 'men' },
  { name: 'Musical Instruments', iconKey: 'music' },
  { name: 'Pet Supplies', iconKey: 'pet' },
  { name: 'Rentals', iconKey: 'home' },
  { name: 'Sports & Outdoors', iconKey: 'sports' },
  { name: 'Timepieces', iconKey: 'watch' },
  { name: 'Toys & Games', iconKey: 'toys' },
  { name: 'Vehicles', iconKey: 'car' },
  { name: "Women's clothing & shoes", iconKey: 'women' },
];

export const PRODUCT_CONDITIONS: ProductCondition[] = [
  'New',
  'Used - Like New',
  'Used - Good',
  'Used - Fair',
];

export const CURRENCY_OPTIONS = ['USD', 'GHS', 'EUR', 'GBP', 'NGN'] as const;
export const RADIUS_OPTIONS_KM = [10, 25, 65, 100, 250] as const;

const SHIPPING_SCHEDULE_BY_CURRENCY: Record<
  string,
  { freeThresholdCents: number; flatFeeCents: number }
> = {
  USD: { freeThresholdCents: 25000, flatFeeCents: 1500 },
  EUR: { freeThresholdCents: 25000, flatFeeCents: 1500 },
  GBP: { freeThresholdCents: 20000, flatFeeCents: 1200 },
  CAD: { freeThresholdCents: 30000, flatFeeCents: 1800 },
  AUD: { freeThresholdCents: 35000, flatFeeCents: 2000 },
  CHF: { freeThresholdCents: 25000, flatFeeCents: 1500 },
  SGD: { freeThresholdCents: 30000, flatFeeCents: 1500 },
  GHS: { freeThresholdCents: 250000, flatFeeCents: 5000 },
  NGN: { freeThresholdCents: 15000000, flatFeeCents: 500000 },
  KES: { freeThresholdCents: 2500000, flatFeeCents: 50000 },
  ZAR: { freeThresholdCents: 400000, flatFeeCents: 15000 },
  JPY: { freeThresholdCents: 3500000, flatFeeCents: 150000 },
};

export function calculateMarketplaceShippingCents(
  subtotalCents: number,
  currency: string = 'USD',
  _countryCode?: string
): number {
  if (!Number.isFinite(subtotalCents) || subtotalCents <= 0) {
    return 0;
  }
  const code = (currency || 'USD').trim().toUpperCase() || 'USD';
  const schedule = SHIPPING_SCHEDULE_BY_CURRENCY[code] || SHIPPING_SCHEDULE_BY_CURRENCY.USD;
  return subtotalCents < schedule.freeThresholdCents ? schedule.flatFeeCents : 0;
}

export function resolveListingImages(
  product: Pick<MarketplaceProduct, 'imageUrl' | 'galleryUrls'>
): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];
  const push = (raw?: string) => {
    const clean = (raw || '').trim();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    urls.push(clean);
  };
  push(product.imageUrl);
  if (Array.isArray(product.galleryUrls)) {
    for (const u of product.galleryUrls) {
      push(u);
    }
  }
  return urls;
}

export function formatListingTimestamp(
  createdAtMs: number,
  nowMs: number = Date.now()
): string {
  if (!Number.isFinite(createdAtMs) || createdAtMs <= 0) {
    return 'Listed recently';
  }
  const diffMs = Math.max(0, nowMs - createdAtMs);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 5) return 'Listed just now';
  if (mins < 60) return `Listed ${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Listed ${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `Listed ${days}d ago`;
  return 'Listed over a week ago';
}

export interface ResolvedMarketplaceSeller {
  uid: string;
  displayName: string;
  handle: string;
  avatarUrl: string;
  bannerUrl: string;
  bio: string;
  location: string;
  joinedYear: number;
  followersCount: number;
  isVerified: boolean;
  store: MarketplaceStore | null;
}

export function resolveSellerSummary(params: {
  sellerUid: string;
  store?: MarketplaceStore | null;
  knownUsers: UserProfile[];
  currentUser: UserProfile;
}): ResolvedMarketplaceSeller {
  const { sellerUid, store = null, knownUsers, currentUser } = params;
  const matchedUser =
    currentUser.uid === sellerUid
      ? currentUser
      : knownUsers.find((u) => u.uid === sellerUid) || null;

  const createdMs = matchedUser?.createdAtMs || store?.createdAtMs || Date.now();
  const joinedYear = new Date(createdMs).getFullYear() || new Date().getFullYear();

  return {
    uid: sellerUid || store?.ownerUid || '',
    displayName:
      matchedUser?.displayName || store?.name || 'Marketplace Seller',
    handle: matchedUser?.handle || store?.ownerHandle || 'seller',
    avatarUrl: matchedUser?.avatarUrl || store?.logoUrl || '',
    bannerUrl: store?.bannerUrl || '',
    bio: matchedUser?.bio || store?.tagline || 'Independent seller on Looma Marketplace.',
    location: matchedUser?.location || 'Looma Community',
    joinedYear,
    followersCount: matchedUser?.followersCount || 0,
    isVerified: Boolean(matchedUser?.isVerified || store?.verified),
    store,
  };
}

export function filterMarketplaceProducts(
  products: MarketplaceProduct[],
  options: {
    storeId?: string;
    category?: string;
    query?: string;
    locationQuery?: string;
    localOnly?: boolean;
    country?: string;
    storesById?: Record<string, Pick<MarketplaceStore, 'country' | 'countryCode' | 'location'>>;
  }
): MarketplaceProduct[] {
  const storeId = options.storeId || 'all';
  const category = options.category || 'All';
  const q = (options.query || '').trim().toLowerCase();
  const loc = (options.locationQuery || '').trim().toLowerCase();
  const country = (options.country || '').trim().toLowerCase();

  const filtered = products.filter((prod) => {
    if (storeId !== 'all' && prod.storeId !== storeId) return false;
    if (category !== 'All' && prod.category !== category) return false;

    const storeMeta = options.storesById?.[prod.storeId];
    const prodCountry = (prod.country || storeMeta?.country || '').trim().toLowerCase();
    const prodCountryCode = (prod.countryCode || storeMeta?.countryCode || '').trim().toLowerCase();
    const prodLoc = (prod.location || storeMeta?.location || '').trim().toLowerCase();

    if (country && country !== 'all') {
      const matchesCountry =
        (prodCountry && prodCountry === country) ||
        (prodCountryCode && prodCountryCode === country) ||
        (prodLoc && prodLoc.includes(country));
      if (!matchesCountry) {
        return false;
      }
    }

    if (options.localOnly && loc) {
      if (prodLoc && !prodLoc.includes(loc) && !loc.includes(prodLoc)) {
        return false;
      }
    }
    if (q) {
      const hay = `${prod.title} ${prod.description} ${prod.storeName} ${prod.category} ${prodLoc} ${prodCountry} ${prod.tag || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return filtered;
}

export function mergeMarketplaceStores(
  upstreamStores: MarketplaceStore[],
  firestoreStores: MarketplaceStore[]
): MarketplaceStore[] {
  const merged = new Map<string, MarketplaceStore>();
  for (const store of firestoreStores) {
    merged.set(store.id, store);
  }
  for (const upstream of upstreamStores) {
    const existing = merged.get(upstream.id);
    if (existing) {
      merged.set(upstream.id, {
        ...existing,
        ...upstream,
        ownerUid: upstream.ownerUid || existing.ownerUid,
        businessProfileId: upstream.businessProfileId || existing.businessProfileId,
        country: upstream.country || existing.country,
        countryCode: upstream.countryCode || existing.countryCode,
        location: upstream.location || existing.location,
        logoUrl: upstream.logoUrl || existing.logoUrl,
        bannerUrl: upstream.bannerUrl || existing.bannerUrl,
        verified: upstream.verified || existing.verified,
        featured: upstream.featured || existing.featured,
      });
    } else {
      merged.set(upstream.id, upstream);
    }
  }
  return Array.from(merged.values()).sort(
    (a, b) => Number(b.featured) - Number(a.featured) || b.updatedAtMs - a.updatedAtMs
  );
}

export function mergeMarketplaceProducts(
  upstreamProducts: MarketplaceProduct[],
  firestoreProducts: MarketplaceProduct[]
): MarketplaceProduct[] {
  const merged = new Map<string, MarketplaceProduct>();
  for (const prod of firestoreProducts) {
    merged.set(prod.id, prod);
  }
  for (const upstream of upstreamProducts) {
    const existing = merged.get(upstream.id);
    if (existing) {
      merged.set(upstream.id, {
        ...existing,
        ...upstream,
        ownerUid: upstream.ownerUid || existing.ownerUid,
        businessProfileId: upstream.businessProfileId || existing.businessProfileId,
        country: upstream.country || existing.country,
        countryCode: upstream.countryCode || existing.countryCode,
        location: upstream.location || existing.location,
        galleryUrls:
          upstream.galleryUrls && upstream.galleryUrls.length > 0
            ? upstream.galleryUrls
            : existing.galleryUrls,
        featured: upstream.featured || existing.featured,
      });
    } else {
      merged.set(upstream.id, upstream);
    }
  }
  return Array.from(merged.values()).sort(
    (a, b) => Number(b.featured) - Number(a.featured) || b.updatedAtMs - a.updatedAtMs
  );
}

export function mergeMarketplaceOrders(
  upstreamOrders: MarketplaceOrder[],
  firestoreOrders: MarketplaceOrder[]
): MarketplaceOrder[] {
  const merged = new Map<string, MarketplaceOrder>();
  const refToKey = new Map<string, string>();

  const makeOrderKey = (order: MarketplaceOrder, index: number): string => {
    const cleanId = (order.id || '').trim();
    if (cleanId) return cleanId;
    const cleanRef = (order.paymentReference || '').trim();
    if (cleanRef) return `ref:${order.storeId}:${cleanRef}`;
    return `anon:${order.storeId}:${order.createdAtMs}:${index}`;
  };

  const makeRefKey = (order: MarketplaceOrder): string | null => {
    const cleanRef = (order.paymentReference || '').trim();
    if (!cleanRef) return null;
    return `${(order.storeId || '').trim()}::${cleanRef}`;
  };

  for (let i = 0; i < firestoreOrders.length; i++) {
    const order = firestoreOrders[i];
    const key = makeOrderKey(order, i);
    const refKey = makeRefKey(order);
    const matchedKey = refKey ? refToKey.get(refKey) : undefined;
    const targetKey = matchedKey || key;
    if (!merged.has(targetKey)) {
      merged.set(targetKey, order);
      if (refKey) refToKey.set(refKey, targetKey);
    }
  }

  for (let i = 0; i < upstreamOrders.length; i++) {
    const upstream = upstreamOrders[i];
    const key = makeOrderKey(upstream, i);
    const refKey = makeRefKey(upstream);
    const matchedKey = refKey ? refToKey.get(refKey) : undefined;
    const targetKey = merged.has(key) ? key : matchedKey || key;
    const existing = merged.get(targetKey);
    if (existing) {
      merged.set(targetKey, {
        ...existing,
        ...upstream,
        id: upstream.id || existing.id,
        storeBusinessProfileId:
          upstream.storeBusinessProfileId || existing.storeBusinessProfileId,
      });
    } else {
      merged.set(targetKey, upstream);
    }
    if (refKey) {
      refToKey.set(refKey, targetKey);
    }
  }

  return Array.from(merged.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export function buildSingleProductBuyNowBag(
  product: MarketplaceProduct,
  quantity: number = 1
): CartItem[] {
  if (product.stock <= 0) return [];
  const safeQty = Math.max(1, Math.min(Math.round(quantity) || 1, Math.max(1, product.stock)));
  return [
    {
      productId: product.id,
      storeId: product.storeId,
      storeName: product.storeName,
      title: product.title,
      priceCents: product.priceCents,
      currency: product.currency,
      imageUrl: product.imageUrl,
      quantity: safeQty,
      maxStock: product.stock,
    },
  ];
}

export function getMarketplaceBagStorageKey(uid?: string | null): string {
  const cleanUid = (uid || '').trim() || 'guest';
  return `looma_marketplace_bag_v2_${cleanUid}`;
}

export function readMarketplaceBag(uid?: string | null): CartItem[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(getMarketplaceBagStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function writeMarketplaceBag(
  uid: string | null | undefined,
  items: CartItem[]
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      getMarketplaceBagStorageKey(uid),
      JSON.stringify(items)
    );
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function addProductToMarketplaceBag(
  prev: CartItem[],
  product: Pick<
    MarketplaceProduct,
    'id' | 'storeId' | 'storeName' | 'title' | 'priceCents' | 'currency' | 'imageUrl' | 'stock'
  >,
  quantity: number = 1,
  options: { variantId?: string; variantLabel?: string } = {}
): { items: CartItem[]; switchedStore: boolean } {
  if (product.stock <= 0) {
    return { items: prev, switchedStore: false };
  }
  const safeQty = Math.max(1, Math.min(Math.floor(quantity) || 1, Math.max(1, product.stock)));
  const itemTitle = options.variantLabel
    ? `${product.title} (${options.variantLabel})`
    : product.title;
  const nextEntry: CartItem = {
    productId: product.id,
    ...(options.variantId ? { variantId: options.variantId } : {}),
    ...(options.variantLabel ? { variantLabel: options.variantLabel } : {}),
    storeId: product.storeId,
    storeName: product.storeName,
    title: itemTitle,
    priceCents: product.priceCents,
    currency: product.currency,
    imageUrl: product.imageUrl,
    quantity: safeQty,
    maxStock: product.stock,
  };

  if (prev.length > 0 && prev[0].storeId !== product.storeId) {
    return { items: [nextEntry], switchedStore: true };
  }

  const existing = prev.find(
    (item) =>
      item.productId === product.id &&
      (item.variantId || '') === (options.variantId || '')
  );
  if (existing) {
    return {
      items: prev.map((item) =>
        item.productId === product.id &&
        (item.variantId || '') === (options.variantId || '')
          ? {
              ...item,
              quantity: Math.min(item.quantity + safeQty, Math.max(1, product.stock)),
            }
          : item
      ),
      switchedStore: false,
    };
  }

  return { items: [...prev, nextEntry], switchedStore: false };
}

export function getProductBagQuantity(
  items: readonly Pick<CartItem, 'productId' | 'quantity'>[],
  productId: string
): number {
  if (!productId) return 0;
  let total = 0;
  for (const item of items) {
    if (item.productId === productId && Number.isFinite(item.quantity) && item.quantity > 0) {
      total += item.quantity;
    }
  }
  return total;
}

export function getBagQuantityMap(
  items: readonly Pick<CartItem, 'productId' | 'quantity'>[]
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    if (!item.productId || !Number.isFinite(item.quantity) || item.quantity <= 0) continue;
    counts[item.productId] = (counts[item.productId] || 0) + item.quantity;
  }
  return counts;
}

export function createCheckoutAttemptKey(prefix: string = 'chk'): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'chk';
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `${cleanPrefix}_${globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 24)}`;
  }
  return `${cleanPrefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

export function upsertRecentSearch(
  prev: string[],
  rawTerm: string,
  maxItems: number = 8
): string[] {
  const term = rawTerm.trim();
  if (!term) return prev;
  const lower = term.toLowerCase();
  const next = [term, ...prev.filter((item) => item.toLowerCase() !== lower)];
  return next.slice(0, Math.max(1, maxItems));
}

export function removeRecentSearch(prev: string[], term: string): string[] {
  const lower = term.trim().toLowerCase();
  return prev.filter((item) => item.toLowerCase() !== lower);
}

export function toggleStringListItem(prev: string[], value: string): string[] {
  const clean = value.trim();
  if (!clean) return prev;
  if (prev.includes(clean)) {
    return prev.filter((item) => item !== clean);
  }
  return [clean, ...prev];
}

export interface SuggestedStorefront {
  store: MarketplaceStore;
  activeCount: number;
}

export function getSuggestedStorefronts(
  stores: MarketplaceStore[],
  products: MarketplaceProduct[],
  excludeStoreId?: string,
  limit: number = 4
): SuggestedStorefront[] {
  const counts = new Map<string, number>();
  for (const prod of products) {
    if (prod.status === 'ACTIVE') {
      counts.set(prod.storeId, (counts.get(prod.storeId) || 0) + 1);
    }
  }
  return stores
    .filter((s) => s.id !== excludeStoreId && s.publishStatus === 'PUBLISHED')
    .map((store) => ({
      store,
      activeCount: counts.get(store.id) || 0,
    }))
    .sort((a, b) => Number(b.store.featured) - Number(a.store.featured) || b.activeCount - a.activeCount)
    .slice(0, Math.max(1, limit));
}

export interface MarketplaceInboxFilterOption {
  id: MarketplaceInboxFilter;
  label: string;
}

export const MARKETPLACE_INBOX_FILTERS: MarketplaceInboxFilterOption[] = [
  { id: 'all', label: 'All' },
  { id: 'pending_payment', label: 'Pending payment' },
  { id: 'paid', label: 'Paid' },
  { id: 'to_be_shipped', label: 'To be shipped' },
];

export interface TrackedMarketplaceThreadHint {
  threadId?: string;
  partnerUid: string;
  role: MarketplaceInboxRole;
  listingId?: string;
  listingTitle?: string;
  priceFormatted?: string;
  updatedAtMs: number;
}

export interface MarketplaceInboxEntry {
  key: string;
  role: MarketplaceInboxRole;
  partnerUid: string;
  partnerName: string;
  partnerAvatar: string;
  partnerVerified: boolean;
  thread: ChatThread | null;
  order: MarketplaceOrder | null;
  listingTitle: string;
  subtitle: string;
  paymentStatus: PaymentStatus | null;
  orderStatus: OrderStatus | null;
  updatedAtMs: number;
}

function resolveThreadPartnerUid(thread: ChatThread, currentUid: string): string {
  if (thread.partnerUid && thread.partnerUid !== currentUid) {
    return thread.partnerUid;
  }
  return thread.memberIds.find((id) => id !== currentUid) || '';
}

function extractListingBracketInfo(text: string): string | null {
  const match = text.match(/\[([^\[\]]+)\]/);
  return match ? match[1].trim() : null;
}

function matchesInboxStatusFilter(
  entry: Pick<MarketplaceInboxEntry, 'paymentStatus' | 'orderStatus'>,
  filter: MarketplaceInboxFilter
): boolean {
  if (filter === 'all') return true;
  if (!entry.orderStatus || !entry.paymentStatus) {
    // Plain inquiry chats only show under 'all'
    return false;
  }
  if (filter === 'pending_payment') {
    return entry.paymentStatus === 'pending' && entry.orderStatus !== 'CANCELLED';
  }
  if (filter === 'paid') {
    return entry.paymentStatus === 'paid';
  }
  if (filter === 'to_be_shipped') {
    return (
      entry.orderStatus === 'PENDING' || entry.orderStatus === 'CONFIRMED'
    );
  }
  return true;
}

export function resolveMarketplaceInboxEntries(params: {
  currentUid: string;
  role: MarketplaceInboxRole;
  filter: MarketplaceInboxFilter;
  buyerOrders: MarketplaceOrder[];
  sellerOrders: MarketplaceOrder[];
  threads: ChatThread[];
  products: MarketplaceProduct[];
  stores: MarketplaceStore[];
  knownUsers: UserProfile[];
  threadHints?: TrackedMarketplaceThreadHint[];
  ownedBusinessIds?: string[];
}): MarketplaceInboxEntry[] {
  const {
    currentUid,
    role,
    filter,
    buyerOrders,
    sellerOrders,
    threads,
    products,
    stores,
    knownUsers,
    threadHints = [],
    ownedBusinessIds = [],
  } = params;

  const entries: MarketplaceInboxEntry[] = [];
  const usedThreadIds = new Set<string>();
  const ownedBpIds = new Set(
    ownedBusinessIds.map((id) => id.trim()).filter(Boolean)
  );

  const ownedStoreIds = new Set(
    stores
      .filter(
        (s) =>
          s.ownerUid === currentUid ||
          (s.businessProfileId ? ownedBpIds.has(s.businessProfileId) : false)
      )
      .map((s) => s.id)
  );
  const ownedProductTitles = products
    .filter(
      (p) =>
        p.ownerUid === currentUid ||
        ownedStoreIds.has(p.storeId) ||
        (p.businessProfileId ? ownedBpIds.has(p.businessProfileId) : false)
    )
    .map((p) => p.title.trim().toLowerCase())
    .filter((t) => t.length >= 3);

  const otherSellerUids = new Set(
    products
      .filter((p) => p.ownerUid && p.ownerUid !== currentUid)
      .map((p) => p.ownerUid)
  );
  for (const s of stores) {
    if (s.ownerUid && s.ownerUid !== currentUid) {
      otherSellerUids.add(s.ownerUid);
    }
  }

  const findDirectThreadWith = (partnerUid: string): ChatThread | null => {
    if (!partnerUid) return null;
    return (
      threads.find(
        (t) =>
          !t.isGroup &&
          resolveThreadPartnerUid(t, currentUid) === partnerUid
      ) || null
    );
  };

  const findUserMeta = (uid: string) =>
    knownUsers.find((u) => u.uid === uid) || null;

  // 1. Order-backed entries (both Buyer and Seller views)
  const scopedOrders =
    role === 'buying'
      ? buyerOrders
      : sellerOrders.filter(
          (o) =>
            o.storeOwnerUid === currentUid ||
            ownedStoreIds.has(o.storeId) ||
            (o.storeBusinessProfileId ? ownedBpIds.has(o.storeBusinessProfileId) : false)
        );

  for (const order of scopedOrders) {
    const partnerUid =
      role === 'buying' ? order.storeOwnerUid || '' : order.buyerUid;
    const store = stores.find((s) => s.id === order.storeId) || null;
    const userMeta = findUserMeta(partnerUid);
    const matchedThread = findDirectThreadWith(partnerUid);
    if (matchedThread) {
      usedThreadIds.add(matchedThread.id);
    }

    const firstItemTitle = order.items[0]?.title || 'Marketplace order';
    const itemCount = order.items.reduce((sum, i) => sum + Math.max(1, i.quantity), 0);
    const listingTitle =
      itemCount > 1
        ? `${firstItemTitle} + ${itemCount - 1} more`
        : firstItemTitle;

    const partnerName =
      role === 'buying'
        ? store?.name || order.storeName || userMeta?.displayName || 'Marketplace Seller'
        : order.buyerName || userMeta?.displayName || 'Buyer';

    const partnerAvatar =
      role === 'buying'
        ? order.items[0]?.imageUrl || store?.logoUrl || userMeta?.avatarUrl || ''
        : userMeta?.avatarUrl || order.items[0]?.imageUrl || '';

    entries.push({
      key: `order_${order.id}`,
      role,
      partnerUid,
      partnerName,
      partnerAvatar,
      partnerVerified:
        role === 'buying'
          ? Boolean(store?.verified || userMeta?.isVerified)
          : Boolean(userMeta?.isVerified),
      thread: matchedThread,
      order,
      listingTitle,
      subtitle:
        matchedThread?.lastMessageText ||
        `Order #${order.id.slice(-6).toUpperCase()}`,
      paymentStatus: order.paymentStatus,
      orderStatus: order.status,
      updatedAtMs: Math.max(order.updatedAtMs, matchedThread?.updatedAtMs || 0),
    });
  }

  // 2. Marketplace inquiry threads without a matching order yet
  for (const thread of threads) {
    if (thread.isGroup || usedThreadIds.has(thread.id)) continue;
    const partnerUid = resolveThreadPartnerUid(thread, currentUid);
    if (!partnerUid || partnerUid === currentUid) continue;

    const text = (thread.lastMessageText || '').trim();
    const bracketInfo = extractListingBracketInfo(text);
    const hint = threadHints.find(
      (h) =>
        (h.threadId && h.threadId === thread.id) ||
        (h.partnerUid === partnerUid && h.role === role)
    );

    const hasMarketplacePhrase =
      Boolean(bracketInfo) || /is this still available/i.test(text);
    const mentionsOwnedListing = ownedProductTitles.some((title) =>
      text.toLowerCase().includes(title)
    );

    let belongsToRole = false;
    if (role === 'buying') {
      if (hint && hint.role === 'buying') {
        belongsToRole = true;
      } else if (
        thread.lastMessageSenderId === currentUid &&
        hasMarketplacePhrase &&
        otherSellerUids.has(partnerUid)
      ) {
        belongsToRole = true;
      }
    } else {
      if (hint && hint.role === 'selling') {
        belongsToRole = true;
      } else if (
        (ownedStoreIds.size > 0 || ownedProductTitles.length > 0) &&
        ((thread.lastMessageSenderId !== currentUid && hasMarketplacePhrase) ||
          mentionsOwnedListing)
      ) {
        belongsToRole = true;
      }
    }

    if (!belongsToRole) continue;

    const userMeta = findUserMeta(partnerUid);
    const partnerStore =
      role === 'buying'
        ? stores.find((s) => s.ownerUid === partnerUid) || null
        : null;

    entries.push({
      key: `thread_${thread.id}`,
      role,
      partnerUid,
      partnerName:
        userMeta?.displayName ||
        thread.title ||
        partnerStore?.name ||
        'Marketplace Member',
      partnerAvatar:
        userMeta?.avatarUrl ||
        thread.partnerAvatar ||
        partnerStore?.logoUrl ||
        '',
      partnerVerified: Boolean(userMeta?.isVerified || partnerStore?.verified),
      thread,
      order: null,
      listingTitle:
        hint?.listingTitle || bracketInfo || 'Marketplace inquiry',
      subtitle: text || 'Tap to view conversation',
      paymentStatus: null,
      orderStatus: null,
      updatedAtMs: Math.max(thread.updatedAtMs, hint?.updatedAtMs || 0),
    });
  }

  return entries
    .filter((entry) => matchesInboxStatusFilter(entry, filter))
    .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
}

export interface MarketplaceAppliedCoupon {
  code: string;
  type: 'PERCENTAGE' | 'FIXED';
  value: number;
  discountCents: number;
  description?: string | null;
}

export function computeMarketplaceCouponDiscountCents(
  subtotalCents: number,
  coupon: (Pick<MarketplaceAppliedCoupon, 'type' | 'value'> & { discountCents?: number }) | null | undefined
): number {
  const safeSubtotal = Math.max(0, Math.round(subtotalCents));
  if (!coupon || safeSubtotal <= 0) return 0;

  if (typeof coupon.discountCents === 'number' && Number.isFinite(coupon.discountCents)) {
    return Math.min(safeSubtotal, Math.max(0, Math.round(coupon.discountCents)));
  }

  if (coupon.type === 'PERCENTAGE') {
    const pct = Math.max(0, Math.min(100, Number(coupon.value) || 0));
    const majorSubtotal = safeSubtotal / 100;
    const majorDiscount = Math.min(majorSubtotal, Math.floor((majorSubtotal * pct) / 100));
    return Math.min(safeSubtotal, Math.round(majorDiscount * 100));
  }

  const fixedCents = Math.max(0, Math.round((Number(coupon.value) || 0) * 100));
  return Math.min(safeSubtotal, fixedCents);
}

export function computeMarketplaceCheckoutTotalCents(
  subtotalCents: number,
  shippingCents: number,
  discountCents: number = 0
): number {
  const safeSubtotal = Math.max(0, Math.round(subtotalCents));
  const safeShipping = Math.max(0, Math.round(shippingCents));
  const safeDiscount = Math.min(safeSubtotal, Math.max(0, Math.round(discountCents)));
  return Math.max(0, safeSubtotal + safeShipping - safeDiscount);
}

export function selectHeroShowcaseProducts(
  products: MarketplaceProduct[],
  options: { maxItems?: number; excludeIds?: string[] } = {}
): MarketplaceProduct[] {
  const maxItems = Math.max(1, Math.min(12, options.maxItems ?? 6));
  const excluded = new Set(options.excludeIds || []);
  const candidates = products.filter(
    (p) =>
      p.status === 'ACTIVE' &&
      !excluded.has(p.id) &&
      typeof p.imageUrl === 'string' &&
      p.imageUrl.trim().length > 0
  );

  const ranked = [...candidates].sort((a, b) => {
    const aInStock = a.stock > 0 ? 1 : 0;
    const bInStock = b.stock > 0 ? 1 : 0;
    if (aInStock !== bInStock) return bInStock - aInStock;

    const aFeat = a.featured ? 1 : 0;
    const bFeat = b.featured ? 1 : 0;
    if (aFeat !== bFeat) return bFeat - aFeat;

    return (b.updatedAtMs || 0) - (a.updatedAtMs || 0);
  });

  const seenUrls = new Set<string>();
  const result: MarketplaceProduct[] = [];
  for (const prod of ranked) {
    const key = prod.imageUrl.trim();
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);
    result.push(prod);
    if (result.length >= maxItems) break;
  }
  return result;
}

export function isPaidOnlineOrderRequiringRefund(
  order: Pick<MarketplaceOrder, 'status' | 'paymentStatus' | 'paymentMethod' | 'paymentProvider'>
): boolean {
  const isCancellableStage = order.status === 'PENDING' || order.status === 'CONFIRMED';
  const isPaidOnline =
    order.paymentStatus === 'paid' &&
    (order.paymentMethod === 'card' || Boolean(order.paymentProvider));
  return isCancellableStage && isPaidOnline;
}

export function canBuyerCancelOrder(
  order: Pick<MarketplaceOrder, 'status'> &
    Partial<Pick<MarketplaceOrder, 'paymentStatus' | 'paymentMethod' | 'paymentProvider'>>
): boolean {
  if (order.status !== 'PENDING' && order.status !== 'CONFIRMED') return false;
  if (
    order.paymentStatus === 'paid' &&
    (order.paymentMethod === 'card' || Boolean(order.paymentProvider))
  ) {
    return false;
  }
  return true;
}

export function canBuyerDeleteOrder(
  order: Pick<MarketplaceOrder, 'status'> &
    Partial<Pick<MarketplaceOrder, 'paymentStatus'>>
): boolean {
  return (
    order.status === 'CANCELLED' ||
    order.status === 'REFUNDED' ||
    order.status === 'DELIVERED' ||
    order.paymentStatus === 'refunded'
  );
}

const RAW_DB_ERROR_PATTERN =
  /failed query:|delete\s+from\b|insert\s+into\b|select\s+.+\s+from\b|update\s+["`\w]+\s+set\b|params:|buyer_firebase_uid|foreign key constraint|violates\s+[\w\s]+constraint|sqlstate|postgres|drizzle/i;

export function sanitizeBuyerOrderErrorMessage(
  rawMessage: unknown,
  fallback: string = "Couldn't delete this order"
): string {
  if (typeof rawMessage !== 'string') return fallback;
  const trimmed = rawMessage.trim();
  if (!trimmed) return fallback;
  if (RAW_DB_ERROR_PATTERN.test(trimmed)) return fallback;
  return trimmed;
}

export function applyBuyerOrderCancelled(
  orders: MarketplaceOrder[],
  orderId: string,
  nowMs: number = Date.now()
): MarketplaceOrder[] {
  const cleanId = orderId.trim();
  if (!cleanId) return orders;
  return orders.map((order) =>
    order.id === cleanId
      ? {
          ...order,
          status: 'CANCELLED',
          updatedAtMs: Math.max(order.updatedAtMs || 0, nowMs),
        }
      : order
  );
}

export function removeMarketplaceOrderById(
  orders: MarketplaceOrder[],
  orderId: string
): MarketplaceOrder[] {
  const cleanId = orderId.trim();
  if (!cleanId) return orders;
  return orders.filter((order) => order.id !== cleanId);
}

export function filterVisibleBuyerOrders(
  orders: MarketplaceOrder[],
  options: {
    cancelledOrderIds?: Iterable<string>;
    deletedOrderIds?: Iterable<string>;
  }
): MarketplaceOrder[] {
  const deletedSet = new Set(options.deletedOrderIds || []);
  const cancelledSet = new Set(options.cancelledOrderIds || []);
  return orders
    .filter((order) => !deletedSet.has(order.id))
    .map((order) =>
      cancelledSet.has(order.id) && canBuyerCancelOrder(order)
        ? { ...order, status: 'CANCELLED' as const }
        : order
    );
}

export function getLocalPreviewOrdersStorageKey(uid: string): string {
  const cleanUid = (uid || '').trim() || 'guest';
  return `looma_marketplace_local_orders_v1_${cleanUid}`;
}

export function readLocalPreviewOrders(uid: string): MarketplaceOrder[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(getLocalPreviewOrdersStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as MarketplaceOrder[]) : [];
  } catch {
    return [];
  }
}

export function writeLocalPreviewOrders(uid: string, orders: MarketplaceOrder[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      getLocalPreviewOrdersStorageKey(uid),
      JSON.stringify(orders.slice(0, 50))
    );
  } catch {
    // ignore storage errors
  }
}

export function saveLocalPreviewOrder(uid: string, order: MarketplaceOrder): MarketplaceOrder[] {
  const existing = readLocalPreviewOrders(uid);
  const next = mergeMarketplaceOrders([order], existing);
  writeLocalPreviewOrders(uid, next);
  return next;
}

