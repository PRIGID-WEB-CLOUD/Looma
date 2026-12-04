import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { getActiveProfileHeaders } from './activeProfileHeaders';
import { MARKETPLACE_STUDIO_ASSETS, makeCommerceId, slugifyStoreHandle } from './marketplaceCatalogAssets';
import { loomaClientCache } from '../utils/clientCache';
import { sanitizeBuyerOrderErrorMessage } from '../utils/marketplaceLogic';
import type {
  CartItem,
  CheckoutPaymentConfig,
  CommerceProxyStatus,
  MarketplaceOrder,
  MarketplaceProduct,
  MarketplaceStore,
  OrderStatus,
  PaymentMethod,
  PaymentProviderId,
  PaymentStatus,
  ProductCondition,
  ProductStatus,
  ProductVariant,
  StorePublishStatus,
  UpstreamAdminStats,
} from '../types/marketplace';
import type { BusinessProfile } from '../types/business';

function timestampToMs(val: unknown, fallback: number = Date.now()): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim()) {
    const parsed = Date.parse(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return fallback;
}

async function buildAuthHeaders(extra?: Record<string, string>): Promise<HeadersInit> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...getActiveProfileHeaders(),
    ...(extra || {}),
  };
  try {
    const user = auth.currentUser;
    if (user) {
      const token = await user.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }
  } catch {
    // Proceed unauthenticated for public GET routes
  }
  return headers;
}

export async function fetchCommerceProxyStatus(): Promise<CommerceProxyStatus> {
  try {
    const res = await fetch('/api/commerce/status', {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) {
      return {
        configured: false,
        upstreamConfigured: false,
        ssoConfigured: false,
        adminDashboardUrl: null,
      };
    }
    return (await res.json()) as CommerceProxyStatus;
  } catch {
    return {
      configured: false,
      upstreamConfigured: false,
      ssoConfigured: false,
      adminDashboardUrl: null,
    };
  }
}

export async function fetchUpstreamAdminStats(
  storeId?: string
): Promise<{ ok: boolean; data?: UpstreamAdminStats; error?: string }> {
  try {
    const headers = await buildAuthHeaders(
      storeId ? { 'X-Store-Id': storeId } : undefined
    );
    const res = await fetch('/api/commerce/admin/stats', {
      method: 'GET',
      headers,
      cache: 'no-store',
    });
    const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return {
        ok: false,
        error:
          typeof payload.error === 'string'
            ? payload.error
            : `HTTP ${res.status}`,
      };
    }
    return {
      ok: true,
      data: payload as unknown as UpstreamAdminStats,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to reach commerce proxy.',
    };
  }
}

export function invalidateCommerceCache(prefix: string = 'commerce:'): void {
  loomaClientCache.invalidatePrefix(prefix);
}

export async function fetchUpstreamMarketplaceCatalog(
  storeIdOrSlug?: string,
  options?: { forceRefresh?: boolean }
): Promise<{
  ok: boolean;
  stores?: MarketplaceStore[];
  products?: MarketplaceProduct[];
}> {
  const cleanStore = (storeIdOrSlug || '').trim();
  const cacheKey = `commerce:catalog:${cleanStore || 'all'}`;
  return loomaClientCache.getOrFetch(
    cacheKey,
    async () => {
      try {
        const productsUrl = cleanStore
          ? `/api/marketplace/products?store=${encodeURIComponent(cleanStore)}`
          : '/api/marketplace/products';
        const headers = await buildAuthHeaders();
        const [storesRes, productsRes] = await Promise.all([
          fetch('/api/marketplace/stores', { method: 'GET', headers }),
          fetch(productsUrl, { method: 'GET', headers }),
        ]);

    if (!storesRes.ok && !productsRes.ok) {
      return { ok: false };
    }

    let mappedStores: MarketplaceStore[] | undefined;
    if (storesRes.ok) {
      const storePayload = (await storesRes.json().catch(() => null)) as
        | { stores?: Array<Record<string, unknown>> }
        | null;
      if (Array.isArray(storePayload?.stores)) {
        mappedStores = storePayload.stores
          .map((raw) => {
            const id = typeof raw.id === 'string' ? raw.id : '';
            if (!id) return null;
            return mapStoreDoc(id, {
              ...raw,
              publishStatus: raw.isPublished === false ? 'DRAFT' : 'PUBLISHED',
              externalStoreId: raw.externalStoreId || id,
              verified: Boolean(raw.verified),
            });
          })
          .filter((item): item is MarketplaceStore => Boolean(item));
      }
    }

    let mappedProducts: MarketplaceProduct[] | undefined;
    if (productsRes.ok) {
      const prodPayload = (await productsRes.json().catch(() => null)) as
        | { products?: Array<Record<string, unknown>> }
        | Array<Record<string, unknown>>
        | null;
      const rawProducts = Array.isArray(prodPayload)
        ? prodPayload
        : Array.isArray(prodPayload?.products)
          ? prodPayload.products
          : [];
      mappedProducts = rawProducts
        .map((raw) => {
          const id = typeof raw.id === 'string' ? raw.id : '';
          if (!id) return null;
          return mapProductDoc(id, {
            ...raw,
            status: typeof raw.status === 'string' ? raw.status : 'ACTIVE',
          });
        })
        .filter((item): item is MarketplaceProduct => Boolean(item));
    }

        return {
          ok: true,
          stores: mappedStores,
          products: mappedProducts,
        };
      } catch {
        return { ok: false };
      }
    },
    {
      ttlMs: 45_000,
      staleWhileRevalidateMs: 5 * 60_000,
      persist: true,
      forceRefresh: options?.forceRefresh,
    }
  );
}

export async function fetchBusinessShopProducts(input: {
  commerceStoreId?: string;
  commerceStoreSlug?: string;
  businessProfileId?: string;
  slug?: string;
  ownerUid?: string;
}): Promise<MarketplaceProduct[]> {
  const candidates = [
    input.commerceStoreId,
    input.commerceStoreSlug,
    input.businessProfileId,
    input.slug,
  ]
    .map((val) => (val || '').trim())
    .filter((val, idx, arr) => Boolean(val) && arr.indexOf(val) === idx);

  const lowerCandidates = new Set(candidates.map((c) => c.toLowerCase()));
  const ownerUid = (input.ownerUid || '').trim();
  const collectById = new Map<string, MarketplaceProduct>();

  const matchesBusinessStore = (s: {
    id?: string;
    slug?: string;
    businessProfileId?: string;
    ownerUid?: string;
  }) => {
    const sid = (s.id || '').trim().toLowerCase();
    const sslug = (s.slug || '').trim().toLowerCase();
    const sbp = (s.businessProfileId || '').trim().toLowerCase();
    return (
      (sid && lowerCandidates.has(sid)) ||
      (sslug && lowerCandidates.has(sslug)) ||
      (sbp && lowerCandidates.has(sbp))
    );
  };

  // Query all candidate store identifiers cleanly; also inspect stores list to catch slug/id renames
  const catalogRes = await fetchUpstreamMarketplaceCatalog(candidates[0]);
  if (catalogRes.ok) {
    for (const p of catalogRes.products || []) {
      if (p.status === 'ACTIVE') collectById.set(p.id, p);
    }

    if (collectById.size === 0 && Array.isArray(catalogRes.stores)) {
      const matchedStores = catalogRes.stores.filter(
        (s) =>
          matchesBusinessStore(s) ||
          (ownerUid && s.ownerUid === ownerUid && catalogRes.stores!.filter((st) => st.ownerUid === ownerUid).length === 1)
      );
      for (const st of matchedStores) {
        if (!lowerCandidates.has(st.id.toLowerCase())) {
          candidates.push(st.id);
          lowerCandidates.add(st.id.toLowerCase());
        }
        if (st.slug && !lowerCandidates.has(st.slug.toLowerCase())) {
          candidates.push(st.slug);
          lowerCandidates.add(st.slug.toLowerCase());
        }
      }
    }
  }

  for (const candidate of candidates.slice(1)) {
    const res = await fetchUpstreamMarketplaceCatalog(candidate);
    if (res.ok && Array.isArray(res.products)) {
      for (const p of res.products) {
        if (p.status === 'ACTIVE') collectById.set(p.id, p);
      }
    }
  }

  return Array.from(collectById.values());
}

export async function fetchStoreCheckoutConfig(
  storeId: string,
  options?: {
    forceRefresh?: boolean;
    storeSlug?: string;
    businessProfileId?: string;
  }
): Promise<CheckoutPaymentConfig | null> {
  const cleanStoreId = storeId.trim();
  const cleanSlug = (options?.storeSlug || '').trim().toLowerCase();
  const cleanBusinessProfileId = (options?.businessProfileId || '').trim();
  if (!cleanStoreId && !cleanSlug && !cleanBusinessProfileId) return null;

  const cacheKey = `commerce:checkout-config:${cleanStoreId || cleanBusinessProfileId || cleanSlug}`;
  if (!options?.forceRefresh) {
    const cached = loomaClientCache.get<CheckoutPaymentConfig>(cacheKey);
    if (cached) return cached;
  }

  const fetchOnce = async (params: { headerStoreId?: string; querySlug?: string }) => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 10_000) : null;
    try {
      const url = params.querySlug
        ? `/api/commerce/payments/checkout-config?store=${encodeURIComponent(params.querySlug)}`
        : '/api/commerce/payments/checkout-config';
      const headers = await buildAuthHeaders(
        params.headerStoreId ? { 'X-Store-Id': params.headerStoreId } : undefined
      );
      return await fetch(url, {
        method: 'GET',
        headers,
        cache: 'no-store',
        signal: controller?.signal,
      });
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  };

  try {
    let res: Response | null = null;
    if (cleanStoreId) {
      res = await fetchOnce({ headerStoreId: cleanStoreId });
    }
    if ((!res || res.status === 404) && cleanBusinessProfileId && cleanBusinessProfileId !== cleanStoreId) {
      res = await fetchOnce({ headerStoreId: cleanBusinessProfileId });
    }
    if ((!res || res.status === 404) && cleanSlug) {
      res = await fetchOnce({ querySlug: cleanSlug });
    }
    if (!res || !res.ok) return null;

    const raw = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!raw || typeof raw !== 'object') return null;

    const rawProviders = Array.isArray(raw.activeProviders) ? raw.activeProviders : [];
    const activeProviders = rawProviders
      .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
      .map((p): CheckoutPaymentConfig['activeProviders'][number] | null => {
        const provider = String(p.provider || '').toLowerCase();
        if (
          provider !== 'stripe' &&
          provider !== 'paystack' &&
          provider !== 'flutterwave' &&
          provider !== 'loomapay'
        ) {
          return null;
        }
        const iconUrl =
          typeof p.iconUrl === 'string' && p.iconUrl.trim()
            ? p.iconUrl.trim()
            : typeof p.icon_url === 'string' && p.icon_url.trim()
              ? p.icon_url.trim()
              : null;
        const logoUrl =
          typeof p.logoUrl === 'string' && p.logoUrl.trim()
            ? p.logoUrl.trim()
            : typeof p.logo_url === 'string' && p.logo_url.trim()
              ? p.logo_url.trim()
              : iconUrl;
        return {
          provider: provider as PaymentProviderId,
          name: typeof p.name === 'string' ? p.name : provider === 'loomapay' ? 'Looma Pay' : provider.toUpperCase(),
          publishableKey: typeof p.publishableKey === 'string' ? p.publishableKey : null,
          iconUrl,
          logoUrl,
          livemode: Boolean(p.livemode),
        };
      })
      .filter((p): p is CheckoutPaymentConfig['activeProviders'][number] => Boolean(p));

    const activeProviderRaw = String(raw.activeProvider || activeProviders[0]?.provider || '').toLowerCase();
    const activeProvider: PaymentProviderId | null =
      activeProviderRaw === 'stripe' ||
      activeProviderRaw === 'paystack' ||
      activeProviderRaw === 'flutterwave' ||
      activeProviderRaw === 'loomapay'
        ? activeProviderRaw
        : activeProviders[0]?.provider || null;

    const rawCod =
      raw.codPolicy && typeof raw.codPolicy === 'object'
        ? (raw.codPolicy as Record<string, unknown>)
        : null;
    const codPolicy = rawCod
      ? {
          enabled: rawCod.enabled !== false,
          walletEnabled: rawCod.walletEnabled !== false,
          maxOrderCents:
            typeof rawCod.maxOrderCents === 'number' && Number.isFinite(rawCod.maxOrderCents)
              ? Math.max(0, Math.round(rawCod.maxOrderCents))
              : 50000,
          maxPendingPerBuyer:
            typeof rawCod.maxPendingPerBuyer === 'number' && Number.isFinite(rawCod.maxPendingPerBuyer)
              ? Math.max(1, Math.round(rawCod.maxPendingPerBuyer))
              : 2,
          allowedCountries: Array.isArray(rawCod.allowedCountries)
            ? rawCod.allowedCountries
                .map((c) => String(c || '').trim().toUpperCase())
                .filter((c) => /^[A-Z]{2}$/.test(c))
            : [],
          expiryHours:
            typeof rawCod.expiryHours === 'number' && Number.isFinite(rawCod.expiryHours)
              ? Math.max(1, Math.round(rawCod.expiryHours))
              : 48,
          requireConfirmation: rawCod.requireConfirmation !== false,
        }
      : undefined;

    const parsedConfig: CheckoutPaymentConfig = {
      activeProvider,
      publishableKey: typeof raw.publishableKey === 'string' ? raw.publishableKey : null,
      livemode: Boolean(raw.livemode),
      activeProviders,
      currency: typeof raw.currency === 'string' ? raw.currency.toUpperCase() : 'USD',
      ...(codPolicy ? { codPolicy } : {}),
    };

    loomaClientCache.set(cacheKey, parsedConfig, {
      ttlMs: 30_000,
      staleWhileRevalidateMs: 60_000,
    });
    return parsedConfig;
  } catch {
    return null;
  }
}

export interface PublicProductDetailResult {
  product: MarketplaceProduct;
  variants: ProductVariant[];
  store: MarketplaceStore;
  businessProfile: Pick<BusinessProfile, 'id' | 'slug' | 'displayName' | 'logoUrl' | 'ownerUid' | 'verified' | 'category'> | null;
  source: 'commerce' | 'firestore';
}

function mapRawVariant(raw: Record<string, unknown>): ProductVariant {
  const price = typeof raw.price === 'number' ? raw.price : null;
  const priceCents =
    typeof raw.priceCents === 'number'
      ? raw.priceCents
      : price != null
        ? Math.round(price * 100)
        : null;
  return {
    id: typeof raw.id === 'string' ? raw.id : '',
    size: typeof raw.size === 'string' ? raw.size : '',
    color: typeof raw.color === 'string' ? raw.color : '',
    stock: typeof raw.stock === 'number' ? raw.stock : 0,
    price,
    priceCents,
    sku: typeof raw.sku === 'string' ? raw.sku : '',
  };
}

export async function fetchPublicProductDetail(
  productId: string
): Promise<PublicProductDetailResult | null> {
  const cleanId = productId.trim();
  if (!cleanId) return null;

  // 1. Query Commerce authoritative endpoint first when available
  try {
    const headers = await buildAuthHeaders();
    const res = await fetch(`/api/marketplace/products/${encodeURIComponent(cleanId)}`, {
      method: 'GET',
      headers,
      cache: 'no-store',
    });
    if (res.ok) {
      const data = (await res.json().catch(() => null)) as {
        product?: Record<string, unknown>;
        variants?: Array<Record<string, unknown>>;
        store?: Record<string, unknown>;
      } | null;

      if (data?.product && data?.store) {
        const mappedVariants = Array.isArray(data.variants)
          ? data.variants.map(mapRawVariant).filter((v) => Boolean(v.id))
          : [];
        const rawProd = data.product;
        const rawStore = data.store;
        const bpId =
          typeof rawStore.businessProfileId === 'string'
            ? rawStore.businessProfileId
            : typeof rawProd.businessProfileId === 'string'
              ? rawProd.businessProfileId
              : undefined;

        const product = mapProductDoc(cleanId, {
          ...rawProd,
          storeId: rawStore.id || rawProd.storeId,
          storeName: rawStore.name || rawProd.storeName,
          storeSlug: rawStore.slug || rawProd.storeSlug,
          businessProfileId: bpId,
          status: 'ACTIVE',
        });
        product.variants = mappedVariants;
        product.trackQuantity = Boolean(rawProd.trackQuantity);

        const store = mapStoreDoc(String(rawStore.id || product.storeId), {
          ...rawStore,
          publishStatus: 'PUBLISHED',
          businessProfileId: bpId,
        });

        let businessProfile: PublicProductDetailResult['businessProfile'] = null;
        if (bpId) {
          try {
            const bpSnap = await getDoc(doc(db, 'businessProfiles', bpId));
            if (bpSnap.exists() && bpSnap.data()?.status === 'ACTIVE') {
              const bpData = bpSnap.data();
              businessProfile = {
                id: bpSnap.id,
                slug: String(bpData.slug || store.slug),
                displayName: String(bpData.displayName || store.name),
                logoUrl: String(bpData.logoUrl || store.logoUrl || ''),
                ownerUid: String(bpData.ownerUid || ''),
                verified: Boolean(bpData.verified),
                category: String(bpData.category || store.category || 'General'),
              };
            }
          } catch {
            // Non-fatal
          }
        }

        return {
          product,
          variants: mappedVariants,
          store,
          businessProfile,
          source: 'commerce',
        };
      }
    }
  } catch {
    // Fallback to Firestore below
  }

  // 2. Fallback to Firestore marketplaceProducts + marketplaceStores
  try {
    const prodSnap = await getDoc(doc(db, 'marketplaceProducts', cleanId));
    if (!prodSnap.exists()) return null;
    const prodData = prodSnap.data() as Record<string, unknown>;
    if (prodData.status !== 'ACTIVE') return null;

    const product = mapProductDoc(prodSnap.id, prodData);
    let store: MarketplaceStore = {
      id: product.storeId,
      slug: product.storeSlug,
      name: product.storeName,
      tagline: '',
      ownerUid: product.ownerUid,
      ownerHandle: '',
      logoUrl: '',
      bannerUrl: '',
      category: product.category,
      currency: product.currency,
      publishStatus: 'PUBLISHED',
      businessProfileId: product.businessProfileId,
      verified: false,
      featured: false,
      createdAtMs: product.createdAtMs,
      updatedAtMs: product.updatedAtMs,
    };

    if (product.storeId) {
      try {
        const storeSnap = await getDoc(doc(db, 'marketplaceStores', product.storeId));
        if (storeSnap.exists()) {
          const storeData = storeSnap.data() as Record<string, unknown>;
          if (storeData.publishStatus !== 'PUBLISHED') {
            return null;
          }
          store = mapStoreDoc(storeSnap.id, storeData);
        }
      } catch {
        // Non-fatal if store lookup is blocked
      }
    }

    let businessProfile: PublicProductDetailResult['businessProfile'] = null;
    const bpId = store.businessProfileId || product.businessProfileId;
    if (bpId) {
      try {
        const bpSnap = await getDoc(doc(db, 'businessProfiles', bpId));
        if (bpSnap.exists() && bpSnap.data()?.status === 'ACTIVE') {
          const bpData = bpSnap.data();
          businessProfile = {
            id: bpSnap.id,
            slug: String(bpData.slug || store.slug),
            displayName: String(bpData.displayName || store.name),
            logoUrl: String(bpData.logoUrl || store.logoUrl || ''),
            ownerUid: String(bpData.ownerUid || store.ownerUid || ''),
            verified: Boolean(bpData.verified),
            category: String(bpData.category || store.category || 'General'),
          };
        }
      } catch {
        // Non-fatal
      }
    }

    return {
      product,
      variants: product.variants || [],
      store,
      businessProfile,
      source: 'firestore',
    };
  } catch {
    return null;
  }
}

export interface ValidatedCommerceCoupon {
  code: string;
  type: 'PERCENTAGE' | 'FIXED';
  value: number;
  discount: number;
  discountCents: number;
  description?: string | null;
}

export async function validateUpstreamCoupon(input: {
  storeId: string;
  code: string;
  items: Array<{ productId: string; variantId?: string; quantity: number }>;
}): Promise<{ ok: boolean; coupon?: ValidatedCommerceCoupon; error?: string }> {
  const cleanCode = input.code.trim().toUpperCase();
  if (!cleanCode) {
    return { ok: false, error: 'Enter a promo code to apply.' };
  }
  if (!input.items.length) {
    return { ok: false, error: 'Add items to your bag before applying a promo code.' };
  }
  try {
    const headers = await buildAuthHeaders({
      'X-Store-Id': input.storeId,
    });
    const res = await fetch('/api/commerce/coupons/validate', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        code: cleanCode,
        items: input.items.map((item) => ({
          productId: item.productId,
          ...(item.variantId ? { variantId: item.variantId } : {}),
          quantity: item.quantity,
        })),
      }),
    });
    const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return {
        ok: false,
        error:
          typeof payload.error === 'string'
            ? payload.error
            : `Unable to validate promo code (HTTP ${res.status}).`,
      };
    }
    const discount = Number(payload.discount ?? 0);
    const discountCents =
      typeof payload.discountCents === 'number' && Number.isFinite(payload.discountCents)
        ? Math.max(0, Math.round(payload.discountCents))
        : Math.max(0, Math.round(discount * 100));
    const type = payload.type === 'PERCENTAGE' ? 'PERCENTAGE' : 'FIXED';
    return {
      ok: true,
      coupon: {
        code: typeof payload.code === 'string' ? payload.code : cleanCode,
        type,
        value: Number(payload.value ?? 0),
        discount,
        discountCents,
        description: typeof payload.description === 'string' ? payload.description : null,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to validate promo code right now.',
    };
  }
}

export async function submitUpstreamProxyCheckout(input: {
  storeId: string;
  items: CartItem[];
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingCountry?: string;
  shippingCountryCode?: string;
  shippingState?: string;
  shippingPostalCode?: string;
  shippingCents?: number;
  couponCode?: string;
  note: string;
  paymentMethod: PaymentMethod;
  provider?: PaymentProviderId;
  customerEmail?: string;
  currency?: string;
  idempotencyKey?: string;
}): Promise<{
  ok: boolean;
  checkoutUrl?: string;
  orderId?: string;
  reference?: string;
  provider?: PaymentProviderId;
  iconUrl?: string;
  logoUrl?: string;
  error?: string;
}> {
  try {
    const cleanIdempotencyKey = input.idempotencyKey?.trim();
    const headers = await buildAuthHeaders({
      'X-Store-Id': input.storeId,
      ...(cleanIdempotencyKey ? { 'X-Idempotency-Key': cleanIdempotencyKey } : {}),
    });
    const currentOrigin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : '';
    if (!currentOrigin) {
      return {
        ok: false,
        error: 'Unable to determine active checkout origin URL.',
      };
    }
    const cleanName = input.shippingName.trim();
    if (!cleanName) {
      return {
        ok: false,
        error: 'Recipient full name is required.',
      };
    }
    const cleanEmail = (input.customerEmail || auth.currentUser?.email || '').trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return {
        ok: false,
        error: 'A valid email address is required for checkout and payment receipts.',
      };
    }
    const cleanPhone = input.shippingPhone.trim();

    const shippingAddressPayload: Record<string, string> = {
      name: cleanName,
      phone: cleanPhone,
      address: input.shippingAddress.trim(),
      city: input.shippingCity.trim(),
    };
    if (input.shippingState?.trim()) {
      shippingAddressPayload.state = input.shippingState.trim();
    }
    if (input.shippingPostalCode?.trim()) {
      shippingAddressPayload.postalCode = input.shippingPostalCode.trim();
    }
    if (input.shippingCountry?.trim()) {
      shippingAddressPayload.country = input.shippingCountry.trim();
    }
    if (input.shippingCountryCode?.trim()) {
      shippingAddressPayload.countryCode = input.shippingCountryCode.trim().toUpperCase();
    }

    const res = await fetch('/api/commerce/payments/initialize', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        customerName: cleanName,
        customerEmail: cleanEmail,
        ...(cleanPhone ? { customerPhone: cleanPhone } : {}),
        ...(input.provider ? { provider: input.provider } : {}),
        currency: (input.currency || input.items[0]?.currency || 'USD').toUpperCase(),
        ...(typeof input.shippingCents === 'number' && input.shippingCents >= 0
          ? { shippingCents: Math.round(input.shippingCents) }
          : {}),
        ...(input.couponCode?.trim()
          ? { couponCode: input.couponCode.trim().toUpperCase() }
          : {}),
        shippingAddress: shippingAddressPayload,
        callbackUrl: `${currentOrigin}/marketplace?checkout=verify&storeId=${encodeURIComponent(input.storeId)}`,
        cancelUrl: `${currentOrigin}/marketplace`,
        note: input.note,
        items: input.items.map((item) => ({
          productId: item.productId,
          ...(item.variantId ? { variantId: item.variantId } : {}),
          quantity: item.quantity,
        })),
      }),
    });
    const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      let errorMsg = `Checkout error (HTTP ${res.status})`;
      if (typeof payload.message === 'string' && payload.message) {
        errorMsg = payload.message;
      } else if (typeof payload.error === 'string' && payload.error) {
        errorMsg = payload.error;
      } else if (payload.error && typeof payload.error === 'object') {
        const nested = payload.error as Record<string, unknown>;
        if (typeof nested.message === 'string' && nested.message) {
          errorMsg = nested.message;
        }
      }
      return {
        ok: false,
        error: errorMsg,
      };
    }

    if (payload.status === 'error' || payload.ok === false) {
      return {
        ok: false,
        error:
          typeof payload.message === 'string' && payload.message
            ? payload.message
            : typeof payload.error === 'string' && payload.error
              ? payload.error
              : 'Payment gateway rejected initialization request.',
      };
    }

    const dataObj =
      payload.data && typeof payload.data === 'object'
        ? (payload.data as Record<string, unknown>)
        : {};
    const checkoutUrl =
      typeof dataObj.authorization_url === 'string'
        ? dataObj.authorization_url
        : typeof dataObj.authorizationUrl === 'string'
          ? dataObj.authorizationUrl
          : typeof dataObj.checkoutUrl === 'string'
            ? dataObj.checkoutUrl
            : typeof payload.authorization_url === 'string'
              ? payload.authorization_url
              : typeof payload.authorizationUrl === 'string'
                ? payload.authorizationUrl
                : typeof payload.checkoutUrl === 'string'
                  ? payload.checkoutUrl
                  : typeof payload.url === 'string'
                    ? payload.url
                    : undefined;
    const reference =
      typeof dataObj.reference === 'string'
        ? dataObj.reference
        : typeof payload.reference === 'string'
          ? payload.reference
          : undefined;
    const rawProvider =
      typeof dataObj.provider === 'string'
        ? dataObj.provider
        : typeof payload.provider === 'string'
          ? payload.provider
          : undefined;
    const provider =
      rawProvider === 'stripe' ||
      rawProvider === 'paystack' ||
      rawProvider === 'flutterwave' ||
      rawProvider === 'loomapay'
        ? rawProvider
        : undefined;

    if (!checkoutUrl) {
      return {
        ok: false,
        error:
          typeof payload.message === 'string' && payload.message
            ? payload.message
            : typeof dataObj.message === 'string' && dataObj.message
              ? dataObj.message
              : 'Payment gateway did not return a checkout URL. Try another payment method.',
        reference,
        provider,
      };
    }

    const iconUrl =
      typeof dataObj.iconUrl === 'string' && dataObj.iconUrl.trim()
        ? dataObj.iconUrl.trim()
        : typeof dataObj.icon_url === 'string' && dataObj.icon_url.trim()
          ? dataObj.icon_url.trim()
          : typeof payload.iconUrl === 'string' && payload.iconUrl.trim()
            ? payload.iconUrl.trim()
            : typeof payload.icon_url === 'string' && payload.icon_url.trim()
              ? payload.icon_url.trim()
              : undefined;
    const logoUrl =
      typeof dataObj.logoUrl === 'string' && dataObj.logoUrl.trim()
        ? dataObj.logoUrl.trim()
        : typeof dataObj.logo_url === 'string' && dataObj.logo_url.trim()
          ? dataObj.logo_url.trim()
          : typeof payload.logoUrl === 'string' && payload.logoUrl.trim()
            ? payload.logoUrl.trim()
            : typeof payload.logo_url === 'string' && payload.logo_url.trim()
              ? payload.logo_url.trim()
              : iconUrl;

    return {
      ok: true,
      checkoutUrl,
      orderId:
        typeof dataObj.orderId === 'string'
          ? dataObj.orderId
          : typeof payload.orderId === 'string'
            ? payload.orderId
            : undefined,
      reference,
      provider,
      ...(iconUrl ? { iconUrl } : {}),
      ...(logoUrl ? { logoUrl } : {}),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Checkout request failed.',
    };
  }
}

export async function verifyUpstreamProxyPayment(input: {
  storeId: string;
  reference: string;
  queryParams?: Record<string, string>;
}): Promise<{
  ok: boolean;
  order?: MarketplaceOrder;
  error?: string;
}> {
  const cleanStoreId = input.storeId.trim();
  const cleanRef = input.reference.trim();
  if (!cleanRef) {
    return { ok: false, error: 'Missing payment reference.' };
  }
  try {
    const headers = await buildAuthHeaders(
      cleanStoreId ? { 'X-Store-Id': cleanStoreId } : undefined
    );
    const params = new URLSearchParams();
    if (input.queryParams) {
      for (const [k, v] of Object.entries(input.queryParams)) {
        if (k !== 'checkout' && v) {
          params.set(k, v);
        }
      }
    }
    const qs = params.toString();
    const res = await fetch(
      `/api/commerce/payments/verify/${encodeURIComponent(cleanRef)}${qs ? `?${qs}` : ''}`,
      {
        method: 'GET',
        headers,
        cache: 'no-store',
      }
    );
    const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || payload.status === false) {
      return {
        ok: false,
        error:
          typeof payload.error === 'string'
            ? payload.error
            : `Verification failed (HTTP ${res.status})`,
      };
    }
    const rawOrder =
      payload.order && typeof payload.order === 'object'
        ? (payload.order as Record<string, unknown>)
        : null;
    if (!rawOrder) {
      return { ok: true };
    }
    return {
      ok: true,
      order: mapUpstreamOrder(rawOrder, cleanStoreId),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Payment verification failed.',
    };
  }
}

export async function fetchUpstreamBuyerOrders(
  storeFilter?: string
): Promise<MarketplaceOrder[]> {
  if (!auth.currentUser) return [];
  try {
    const headers = await buildAuthHeaders();
    const url = storeFilter?.trim()
      ? `/api/marketplace/orders/mine?store=${encodeURIComponent(storeFilter.trim())}`
      : '/api/marketplace/orders/mine';
    const res = await fetch(url, {
      method: 'GET',
      headers,
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const payload = (await res.json().catch(() => null)) as
      | { orders?: Array<Record<string, unknown>> }
      | null;
    if (!Array.isArray(payload?.orders)) return [];
    return payload.orders.map((raw) => mapUpstreamOrder(raw));
  } catch {
    return [];
  }
}

export async function fetchUpstreamSellerOrders(
  storeFilter?: string
): Promise<MarketplaceOrder[]> {
  if (!auth.currentUser) return [];
  try {
    const headers = await buildAuthHeaders();
    const url = storeFilter?.trim()
      ? `/api/marketplace/orders/selling?store=${encodeURIComponent(storeFilter.trim())}`
      : '/api/marketplace/orders/selling';
    const res = await fetch(url, {
      method: 'GET',
      headers,
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const payload = (await res.json().catch(() => null)) as
      | { orders?: Array<Record<string, unknown>> }
      | null;
    if (!Array.isArray(payload?.orders)) return [];
    return payload.orders.map((raw) => mapUpstreamOrder(raw));
  } catch {
    return [];
  }
}

export async function createUpstreamOfflineOrder(input: {
  storeId: string;
  customerName: string;
  customerEmail?: string;
  paymentMethod: 'cod' | 'wallet';
  codConfirmed?: boolean;
  shippingCents: number;
  couponCode?: string;
  note?: string;
  shippingAddress: {
    name: string;
    phone: string;
    address: string;
    city: string;
    country?: string;
    countryCode?: string;
    state?: string;
    postalCode?: string;
  };
  items: Array<{ productId: string; variantId?: string; quantity: number }>;
  idempotencyKey?: string;
}): Promise<{ ok: boolean; order?: MarketplaceOrder; error?: string }> {
  if (!auth.currentUser) {
    return { ok: false, error: 'Authentication required to place an order.' };
  }
  try {
    const cleanIdempotencyKey = input.idempotencyKey?.trim();
    const headers = await buildAuthHeaders(
      cleanIdempotencyKey ? { 'X-Idempotency-Key': cleanIdempotencyKey } : undefined
    );
    const cleanCustomerName = input.customerName.trim();
    if (!cleanCustomerName) {
      return { ok: false, error: 'Recipient full name is required.' };
    }
    const cleanCustomerEmail = (input.customerEmail || auth.currentUser?.email || '').trim().toLowerCase();
    if (!cleanCustomerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanCustomerEmail)) {
      return { ok: false, error: 'A valid email address is required to place an order.' };
    }
    const res = await fetch('/api/marketplace/orders/offline', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        storeId: input.storeId,
        customerName: cleanCustomerName,
        customerEmail: cleanCustomerEmail,
        paymentMethod: input.paymentMethod,
        ...(typeof input.codConfirmed === 'boolean' ? { codConfirmed: input.codConfirmed } : {}),
        shippingCents: Math.max(0, Math.round(input.shippingCents)),
        ...(input.couponCode?.trim()
          ? { couponCode: input.couponCode.trim().toUpperCase() }
          : {}),
        ...(cleanIdempotencyKey ? { idempotencyKey: cleanIdempotencyKey } : {}),
        note: (input.note || '').trim(),
        shippingAddress: input.shippingAddress,
        items: input.items,
      }),
    });
    const payload = (await res.json().catch(() => ({}))) as {
      order?: Record<string, unknown>;
      error?: string;
    };
    if (!res.ok || !payload.order) {
      return {
        ok: false,
        error: payload.error || `Order request failed (HTTP ${res.status})`,
      };
    }
    return {
      ok: true,
      order: mapUpstreamOrder(payload.order, input.storeId),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to submit order.',
    };
  }
}

export async function updateUpstreamOrderStatus(
  orderId: string,
  updates: { status?: OrderStatus; paymentStatus?: PaymentStatus }
): Promise<{ ok: boolean; order?: MarketplaceOrder; error?: string }> {
  if (!auth.currentUser) {
    return { ok: false, error: 'Authentication required.' };
  }
  try {
    const headers = await buildAuthHeaders();
    const res = await fetch(`/api/marketplace/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(updates),
    });
    const payload = (await res.json().catch(() => ({}))) as {
      order?: Record<string, unknown>;
      error?: string;
    };
    if (!res.ok) {
      return {
        ok: false,
        error: payload.error || `Order update failed (HTTP ${res.status})`,
      };
    }
    return {
      ok: true,
      order: payload.order ? mapUpstreamOrder(payload.order) : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to update upstream order.',
    };
  }
}

export async function cancelUpstreamMarketplaceOrder(
  orderId: string
): Promise<{
  ok: boolean;
  order?: MarketplaceOrder;
  routeUnavailable?: boolean;
  error?: string;
}> {
  if (!auth.currentUser) {
    return { ok: false, error: 'Authentication required.' };
  }
  try {
    const headers = await buildAuthHeaders();
    const res = await fetch(`/api/marketplace/orders/${encodeURIComponent(orderId)}/cancel`, {
      method: 'POST',
      headers,
    });
    const payload = (await res.json().catch(() => ({}))) as {
      order?: Record<string, unknown>;
      error?: string;
    };
    if (!res.ok) {
      return {
        ok: false,
        routeUnavailable: res.status === 404 || res.status === 405 || res.status === 501,
        error: payload.error || `Order cancellation failed (HTTP ${res.status})`,
      };
    }
    return {
      ok: true,
      order: payload.order ? mapUpstreamOrder(payload.order) : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to cancel upstream order.',
    };
  }
}

export async function deleteUpstreamMarketplaceOrder(
  orderId: string
): Promise<{
  ok: boolean;
  routeUnavailable?: boolean;
  error?: string;
  code?: string;
}> {
  if (!auth.currentUser) {
    return { ok: false, error: 'Authentication required.' };
  }
  try {
    const headers = await buildAuthHeaders();
    const res = await fetch(`/api/marketplace/orders/${encodeURIComponent(orderId)}`, {
      method: 'DELETE',
      headers,
    });
    const payload = (await res.json().catch(() => ({}))) as {
      error?: string;
      code?: string;
    };
    if (!res.ok) {
      const hasStructuredApiError = Boolean(payload.error || payload.code);
      return {
        ok: false,
        routeUnavailable:
          res.status === 405 ||
          res.status === 501 ||
          (res.status === 404 && !hasStructuredApiError),
        error: sanitizeBuyerOrderErrorMessage(
          payload.error,
          "Couldn't delete this order"
        ),
        code: typeof payload.code === 'string' ? payload.code : undefined,
      };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: sanitizeBuyerOrderErrorMessage(
        err instanceof Error ? err.message : undefined,
        "Couldn't delete this order"
      ),
    };
  }
}

function mapUpstreamOrder(
  raw: Record<string, unknown>,
  fallbackStoreId: string = ''
): MarketplaceOrder {
  const shippingAddrObj =
    raw.shippingAddress && typeof raw.shippingAddress === 'object'
      ? (raw.shippingAddress as Record<string, unknown>)
      : {};
  const storeObj =
    raw.store && typeof raw.store === 'object'
      ? (raw.store as Record<string, unknown>)
      : raw.seller && typeof raw.seller === 'object'
        ? (raw.seller as Record<string, unknown>)
        : raw.storefront && typeof raw.storefront === 'object'
          ? (raw.storefront as Record<string, unknown>)
          : {};
  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const totalCents =
    typeof raw.totalCents === 'number'
      ? raw.totalCents
      : typeof raw.total === 'number'
        ? Math.round(raw.total * 100)
        : 0;
  const subtotalCents =
    typeof raw.subtotalCents === 'number' ? raw.subtotalCents : totalCents;
  const shippingCents =
    typeof raw.shippingCents === 'number' ? raw.shippingCents : 0;

  const statusRaw = String(raw.status || 'PROCESSING').toUpperCase();
  const status: OrderStatus =
    statusRaw === 'DELIVERED'
      ? 'DELIVERED'
      : statusRaw === 'SHIPPED'
        ? 'SHIPPED'
        : statusRaw === 'CANCELLED'
          ? 'CANCELLED'
          : statusRaw === 'REFUNDED'
            ? 'REFUNDED'
            : statusRaw === 'PROCESSING' || statusRaw === 'CONFIRMED' || statusRaw === 'PAID'
              ? 'CONFIRMED'
              : 'PENDING';

  const payRaw = String(raw.paymentStatus || 'PAID').toLowerCase();
  const paymentStatus: PaymentStatus =
    payRaw === 'refunded' ? 'refunded' : payRaw === 'paid' ? 'paid' : 'pending';

  return {
    id: typeof raw.id === 'string' ? raw.id : '',
    buyerUid:
      typeof raw.buyerUid === 'string'
        ? raw.buyerUid
        : typeof raw.buyerFirebaseUid === 'string'
          ? raw.buyerFirebaseUid
          : '',
    buyerName:
      typeof raw.buyerName === 'string'
        ? raw.buyerName
        : typeof raw.customerName === 'string'
          ? raw.customerName
          : 'Customer',
    buyerEmail:
      typeof raw.buyerEmail === 'string'
        ? raw.buyerEmail
        : typeof raw.customerEmail === 'string'
          ? raw.customerEmail
          : '',
    buyerPhone:
      typeof raw.buyerPhone === 'string'
        ? raw.buyerPhone
        : typeof shippingAddrObj.phone === 'string'
          ? shippingAddrObj.phone
          : undefined,
    storeId:
      typeof raw.storeId === 'string' && raw.storeId.trim()
        ? raw.storeId.trim()
        : typeof storeObj.id === 'string' && storeObj.id.trim()
          ? storeObj.id.trim()
          : fallbackStoreId,
    storeName:
      typeof raw.storeName === 'string' && raw.storeName.trim()
        ? raw.storeName.trim()
        : typeof storeObj.name === 'string' && storeObj.name.trim()
          ? storeObj.name.trim()
          : typeof storeObj.displayName === 'string' && storeObj.displayName.trim()
            ? storeObj.displayName.trim()
            : 'Storefront',
    storeLegalName:
      typeof raw.storeLegalName === 'string' && raw.storeLegalName.trim()
        ? raw.storeLegalName.trim()
        : typeof storeObj.legalName === 'string' && storeObj.legalName.trim()
          ? storeObj.legalName.trim()
          : undefined,
    storeAddress:
      typeof raw.storeAddress === 'string' && raw.storeAddress.trim()
        ? raw.storeAddress.trim()
        : typeof storeObj.address === 'string' && storeObj.address.trim()
          ? storeObj.address.trim()
          : typeof storeObj.location === 'string' && storeObj.location.trim()
            ? storeObj.location.trim()
            : undefined,
    storeEmail:
      typeof raw.storeEmail === 'string' && raw.storeEmail.trim()
        ? raw.storeEmail.trim()
        : typeof storeObj.email === 'string' && storeObj.email.trim()
          ? storeObj.email.trim()
          : typeof storeObj.supportEmail === 'string' && storeObj.supportEmail.trim()
            ? storeObj.supportEmail.trim()
            : undefined,
    storePhone:
      typeof raw.storePhone === 'string' && raw.storePhone.trim()
        ? raw.storePhone.trim()
        : typeof storeObj.phone === 'string' && storeObj.phone.trim()
          ? storeObj.phone.trim()
          : typeof storeObj.supportPhone === 'string' && storeObj.supportPhone.trim()
            ? storeObj.supportPhone.trim()
            : undefined,
    storeTaxId:
      typeof raw.storeTaxId === 'string' && raw.storeTaxId.trim()
        ? raw.storeTaxId.trim()
        : typeof storeObj.taxId === 'string' && storeObj.taxId.trim()
          ? storeObj.taxId.trim()
          : typeof storeObj.tin === 'string' && storeObj.tin.trim()
            ? storeObj.tin.trim()
            : undefined,
    storeLogoUrl:
      typeof raw.storeLogoUrl === 'string' && raw.storeLogoUrl.trim()
        ? raw.storeLogoUrl.trim()
        : typeof storeObj.logoUrl === 'string' && storeObj.logoUrl.trim()
          ? storeObj.logoUrl.trim()
          : undefined,
    storeOwnerUid:
      typeof raw.storeOwnerUid === 'string' && raw.storeOwnerUid.trim()
        ? raw.storeOwnerUid.trim()
        : typeof storeObj.ownerUid === 'string' && storeObj.ownerUid.trim()
          ? storeObj.ownerUid.trim()
          : '',
    storeBusinessProfileId:
      typeof raw.businessProfileId === 'string' && raw.businessProfileId.trim()
        ? raw.businessProfileId.trim()
        : typeof storeObj.businessProfileId === 'string' && storeObj.businessProfileId.trim()
          ? storeObj.businessProfileId.trim()
          : undefined,
    items: rawItems.map((entry) => {
      const item = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
      const unitCents =
        typeof item.priceCents === 'number'
          ? item.priceCents
          : typeof item.price === 'number'
            ? Math.round(item.price * 100)
            : 0;
      const qty =
        typeof item.quantity === 'number'
          ? item.quantity
          : typeof item.qty === 'number'
            ? item.qty
            : 1;
      return {
        productId: typeof item.productId === 'string' ? item.productId : '',
        title:
          typeof item.title === 'string'
            ? item.title
            : typeof item.name === 'string'
              ? item.name
              : 'Item',
        priceCents: unitCents,
        quantity: qty,
        imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : '',
        sku: typeof item.sku === 'string' ? item.sku : undefined,
        planPeriod:
          typeof item.planPeriod === 'string' ? item.planPeriod : undefined,
      };
    }),
    subtotalCents,
    shippingCents,
    totalCents,
    currency: typeof raw.currency === 'string' ? raw.currency.toUpperCase() : 'USD',
    paymentMethod:
      raw.paymentMethod === 'cod' || raw.paymentMethod === 'wallet'
        ? raw.paymentMethod
        : 'card',
    paymentChannel:
      typeof raw.paymentChannel === 'string' ? raw.paymentChannel : undefined,
    paymentLast4:
      typeof raw.paymentLast4 === 'string' ? raw.paymentLast4 : undefined,
    paymentBrand:
      typeof raw.paymentBrand === 'string' ? raw.paymentBrand : undefined,
    paymentStatus,
    paymentProvider:
      typeof raw.paymentProvider === 'string' ? raw.paymentProvider : undefined,
    paymentReference:
      typeof raw.paymentReference === 'string' ? raw.paymentReference : undefined,
    providerTransactionId:
      typeof raw.providerTransactionId === 'string'
        ? raw.providerTransactionId
        : undefined,
    status,
    shippingName:
      typeof shippingAddrObj.name === 'string'
        ? shippingAddrObj.name
        : typeof raw.customerName === 'string'
          ? raw.customerName
          : '',
    shippingPhone:
      typeof shippingAddrObj.phone === 'string' ? shippingAddrObj.phone : '',
    shippingAddress:
      typeof raw.shippingAddress === 'string'
        ? raw.shippingAddress
        : typeof shippingAddrObj.address === 'string'
          ? shippingAddrObj.address
          : typeof shippingAddrObj.line1 === 'string'
            ? shippingAddrObj.line1
            : '',
    shippingCity:
      typeof shippingAddrObj.city === 'string' ? shippingAddrObj.city : '',
    shippingCountry:
      typeof shippingAddrObj.country === 'string' ? shippingAddrObj.country : undefined,
    shippingCountryCode:
      typeof shippingAddrObj.countryCode === 'string'
        ? shippingAddrObj.countryCode
        : undefined,
    shippingState:
      typeof shippingAddrObj.state === 'string' ? shippingAddrObj.state : undefined,
    shippingPostalCode:
      typeof shippingAddrObj.postalCode === 'string'
        ? shippingAddrObj.postalCode
        : undefined,
    supportEmail:
      typeof raw.supportEmail === 'string' && raw.supportEmail.trim()
        ? raw.supportEmail.trim()
        : typeof storeObj.supportEmail === 'string' && storeObj.supportEmail.trim()
          ? storeObj.supportEmail.trim()
          : typeof storeObj.email === 'string' && storeObj.email.trim()
            ? storeObj.email.trim()
            : undefined,
    supportPhone:
      typeof raw.supportPhone === 'string' && raw.supportPhone.trim()
        ? raw.supportPhone.trim()
        : typeof storeObj.supportPhone === 'string' && storeObj.supportPhone.trim()
          ? storeObj.supportPhone.trim()
          : typeof storeObj.phone === 'string' && storeObj.phone.trim()
            ? storeObj.phone.trim()
            : undefined,
    refundPolicy:
      typeof raw.refundPolicy === 'string' && raw.refundPolicy.trim()
        ? raw.refundPolicy.trim()
        : typeof storeObj.refundPolicy === 'string' && storeObj.refundPolicy.trim()
          ? storeObj.refundPolicy.trim()
          : undefined,
    timeZone: typeof raw.timeZone === 'string' ? raw.timeZone : undefined,
    note: typeof raw.note === 'string' ? raw.note : '',
    createdAtMs: timestampToMs(raw.createdAt),
    updatedAtMs: timestampToMs(raw.updatedAt || raw.createdAt),
  };
}

function mapStoreDoc(id: string, data: Record<string, unknown>): MarketplaceStore {
  return {
    id,
    slug: typeof data.slug === 'string' ? data.slug : id,
    name: typeof data.name === 'string' ? data.name : 'Storefront',
    legalName: typeof data.legalName === 'string' ? data.legalName : undefined,
    tagline: typeof data.tagline === 'string' ? data.tagline : '',
    ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : '',
    ownerHandle: typeof data.ownerHandle === 'string' ? data.ownerHandle : 'creator',
    logoUrl: typeof data.logoUrl === 'string' ? data.logoUrl : '',
    bannerUrl:
      typeof data.bannerUrl === 'string'
        ? data.bannerUrl
        : typeof data.heroImage === 'string'
          ? data.heroImage
          : '',
    category: typeof data.category === 'string' ? data.category : 'General',
    currency: typeof data.currency === 'string' ? data.currency : 'USD',
    publishStatus:
      data.publishStatus === 'PUBLISHED' || data.publishStatus === 'SUSPENDED'
        ? data.publishStatus
        : data.isPublished === true
          ? 'PUBLISHED'
          : 'DRAFT',
    externalStoreId:
      typeof data.externalStoreId === 'string' ? data.externalStoreId : undefined,
    businessProfileId:
      typeof data.businessProfileId === 'string' ? data.businessProfileId : undefined,
    country:
      typeof data.country === 'string' && data.country.trim()
        ? data.country.trim()
        : undefined,
    countryCode:
      typeof data.countryCode === 'string' && data.countryCode.trim()
        ? data.countryCode.trim().toUpperCase()
        : undefined,
    location:
      typeof data.location === 'string' && data.location.trim()
        ? data.location.trim()
        : undefined,
    address: typeof data.address === 'string' ? data.address : undefined,
    email: typeof data.email === 'string' ? data.email : undefined,
    phone: typeof data.phone === 'string' ? data.phone : undefined,
    taxId: typeof data.taxId === 'string' ? data.taxId : undefined,
    supportEmail:
      typeof data.supportEmail === 'string' ? data.supportEmail : undefined,
    supportPhone:
      typeof data.supportPhone === 'string' ? data.supportPhone : undefined,
    refundPolicy:
      typeof data.refundPolicy === 'string' ? data.refundPolicy : undefined,
    verified: Boolean(data.verified),
    featured: Boolean(data.featured),
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt || data.createdAt),
  };
}

function mapProductDoc(id: string, data: Record<string, unknown>): MarketplaceProduct {
  const rawGallery = Array.isArray(data.galleryUrls)
    ? data.galleryUrls.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, 4)
    : undefined;
  const rawCondition =
    data.condition === 'New' ||
    data.condition === 'Used - Like New' ||
    data.condition === 'Used - Good' ||
    data.condition === 'Used - Fair'
      ? data.condition
      : undefined;
  const rawVariants = Array.isArray(data.variants)
    ? data.variants
        .filter((v): v is Record<string, unknown> => Boolean(v && typeof v === 'object'))
        .map(mapRawVariant)
        .filter((v) => Boolean(v.id))
    : undefined;
  const derivedPriceCents =
    typeof data.priceCents === 'number'
      ? data.priceCents
      : typeof data.price === 'number'
        ? Math.round(data.price * 100)
        : 0;
  return {
    id,
    storeId: typeof data.storeId === 'string' ? data.storeId : '',
    storeName: typeof data.storeName === 'string' ? data.storeName : 'Storefront',
    storeSlug: typeof data.storeSlug === 'string' ? data.storeSlug : 'store',
    ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : '',
    businessProfileId:
      typeof data.businessProfileId === 'string' ? data.businessProfileId : undefined,
    title: typeof data.title === 'string' ? data.title : typeof data.name === 'string' ? data.name : 'Product',
    description: typeof data.description === 'string' ? data.description : '',
    category: typeof data.category === 'string' ? data.category : 'General',
    priceCents: derivedPriceCents,
    compareAtPriceCents:
      typeof data.compareAtPriceCents === 'number'
        ? data.compareAtPriceCents
        : undefined,
    currency: typeof data.currency === 'string' ? data.currency : 'USD',
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
    galleryUrls: rawGallery && rawGallery.length > 0 ? rawGallery : undefined,
    location: typeof data.location === 'string' && data.location.trim() ? data.location.trim() : undefined,
    country: typeof data.country === 'string' && data.country.trim() ? data.country.trim() : undefined,
    countryCode:
      typeof data.countryCode === 'string' && data.countryCode.trim()
        ? data.countryCode.trim().toUpperCase()
        : undefined,
    condition: rawCondition,
    stock: typeof data.stock === 'number' ? data.stock : 0,
    trackQuantity: typeof data.trackQuantity === 'boolean' ? data.trackQuantity : undefined,
    status:
      data.status === 'ACTIVE' || data.status === 'ARCHIVED'
        ? data.status
        : 'DRAFT',
    featured: Boolean(data.featured),
    tag: typeof data.tag === 'string' ? data.tag : undefined,
    sku: typeof data.sku === 'string' ? data.sku : undefined,
    planPeriod:
      typeof data.planPeriod === 'string' ? data.planPeriod : undefined,
    variants: rawVariants && rawVariants.length > 0 ? rawVariants : undefined,
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt || data.createdAt),
  };
}

function mapOrderDoc(id: string, data: Record<string, unknown>): MarketplaceOrder {
  const rawItems = Array.isArray(data.items) ? data.items : [];
  return {
    id,
    buyerUid: typeof data.buyerUid === 'string' ? data.buyerUid : '',
    buyerName: typeof data.buyerName === 'string' ? data.buyerName : 'Member',
    buyerEmail: typeof data.buyerEmail === 'string' ? data.buyerEmail : '',
    buyerPhone:
      typeof data.buyerPhone === 'string'
        ? data.buyerPhone
        : typeof data.shippingPhone === 'string'
          ? data.shippingPhone
          : undefined,
    storeId: typeof data.storeId === 'string' ? data.storeId : '',
    storeName: typeof data.storeName === 'string' ? data.storeName : 'Storefront',
    storeLegalName:
      typeof data.storeLegalName === 'string' ? data.storeLegalName : undefined,
    storeAddress:
      typeof data.storeAddress === 'string' ? data.storeAddress : undefined,
    storeEmail:
      typeof data.storeEmail === 'string' ? data.storeEmail : undefined,
    storePhone:
      typeof data.storePhone === 'string' ? data.storePhone : undefined,
    storeTaxId:
      typeof data.storeTaxId === 'string' ? data.storeTaxId : undefined,
    storeLogoUrl:
      typeof data.storeLogoUrl === 'string' ? data.storeLogoUrl : undefined,
    storeOwnerUid: typeof data.storeOwnerUid === 'string' ? data.storeOwnerUid : '',
    storeBusinessProfileId:
      typeof data.storeBusinessProfileId === 'string' ? data.storeBusinessProfileId : undefined,
    items: rawItems.map((entry) => {
      const item = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
      return {
        productId: typeof item.productId === 'string' ? item.productId : '',
        title: typeof item.title === 'string' ? item.title : 'Item',
        priceCents: typeof item.priceCents === 'number' ? item.priceCents : 0,
        quantity: typeof item.quantity === 'number' ? item.quantity : 1,
        imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : '',
        sku: typeof item.sku === 'string' ? item.sku : undefined,
        planPeriod:
          typeof item.planPeriod === 'string' ? item.planPeriod : undefined,
      };
    }),
    subtotalCents: typeof data.subtotalCents === 'number' ? data.subtotalCents : 0,
    shippingCents: typeof data.shippingCents === 'number' ? data.shippingCents : 0,
    totalCents: typeof data.totalCents === 'number' ? data.totalCents : 0,
    currency: typeof data.currency === 'string' ? data.currency : 'USD',
    paymentMethod:
      data.paymentMethod === 'card' || data.paymentMethod === 'wallet'
        ? data.paymentMethod
        : 'cod',
    paymentChannel:
      typeof data.paymentChannel === 'string' ? data.paymentChannel : undefined,
    paymentLast4:
      typeof data.paymentLast4 === 'string' ? data.paymentLast4 : undefined,
    paymentBrand:
      typeof data.paymentBrand === 'string' ? data.paymentBrand : undefined,
    paymentStatus:
      data.paymentStatus === 'paid' || data.paymentStatus === 'refunded'
        ? data.paymentStatus
        : 'pending',
    paymentProvider:
      typeof data.paymentProvider === 'string' ? data.paymentProvider : undefined,
    paymentReference:
      typeof data.paymentReference === 'string' ? data.paymentReference : undefined,
    providerTransactionId:
      typeof data.providerTransactionId === 'string'
        ? data.providerTransactionId
        : undefined,
    status:
      data.status === 'CONFIRMED' ||
      data.status === 'SHIPPED' ||
      data.status === 'DELIVERED' ||
      data.status === 'CANCELLED' ||
      data.status === 'REFUNDED'
        ? data.status
        : 'PENDING',
    shippingName: typeof data.shippingName === 'string' ? data.shippingName : '',
    shippingPhone: typeof data.shippingPhone === 'string' ? data.shippingPhone : '',
    shippingAddress: typeof data.shippingAddress === 'string' ? data.shippingAddress : '',
    shippingCity: typeof data.shippingCity === 'string' ? data.shippingCity : '',
    shippingCountry:
      typeof data.shippingCountry === 'string' ? data.shippingCountry : undefined,
    shippingCountryCode:
      typeof data.shippingCountryCode === 'string' ? data.shippingCountryCode : undefined,
    shippingState:
      typeof data.shippingState === 'string' ? data.shippingState : undefined,
    shippingPostalCode:
      typeof data.shippingPostalCode === 'string' ? data.shippingPostalCode : undefined,
    supportEmail:
      typeof data.supportEmail === 'string' ? data.supportEmail : undefined,
    supportPhone:
      typeof data.supportPhone === 'string' ? data.supportPhone : undefined,
    refundPolicy:
      typeof data.refundPolicy === 'string' ? data.refundPolicy : undefined,
    timeZone: typeof data.timeZone === 'string' ? data.timeZone : undefined,
    note: typeof data.note === 'string' ? data.note : '',
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt),
  };
}

export function subscribePublishedMarketplaceStores(
  onData: (stores: MarketplaceStore[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'marketplaceStores'),
    where('publishStatus', '==', 'PUBLISHED')
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapStoreDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => Number(b.featured) - Number(a.featured) || b.updatedAtMs - a.updatedAtMs);
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
      handleFirestoreError(err, OperationType.LIST, 'marketplaceStores');
    }
  );
}

export function subscribeAllMarketplaceStoresAdmin(
  onData: (stores: MarketplaceStore[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'marketplaceStores'),
    (snap) => {
      const items = snap.docs
        .map((d) => mapStoreDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
      handleFirestoreError(err, OperationType.LIST, 'marketplaceStores');
    }
  );
}

export function subscribeActiveMarketplaceProducts(
  onData: (products: MarketplaceProduct[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'marketplaceProducts'),
    where('status', '==', 'ACTIVE')
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapProductDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => Number(b.featured) - Number(a.featured) || b.updatedAtMs - a.updatedAtMs);
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
      handleFirestoreError(err, OperationType.LIST, 'marketplaceProducts');
    }
  );
}

export function subscribeStoreMarketplaceProducts(
  storeId: string,
  ownerUid: string,
  viewerUid: string,
  onData: (products: MarketplaceProduct[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const cleanStoreId = storeId.trim();
  if (!cleanStoreId) {
    onData([]);
    return () => {};
  }
  const isOwnerViewer = Boolean(viewerUid && ownerUid && viewerUid === ownerUid);
  const q = isOwnerViewer
    ? query(collection(db, 'marketplaceProducts'), where('ownerUid', '==', ownerUid))
    : query(
        collection(db, 'marketplaceProducts'),
        where('storeId', '==', cleanStoreId),
        where('status', '==', 'ACTIVE')
      );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapProductDoc(d.id, d.data() as Record<string, unknown>))
        .filter((p) => p.storeId === cleanStoreId)
        .sort((a, b) => Number(b.featured) - Number(a.featured) || b.updatedAtMs - a.updatedAtMs);
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
      handleFirestoreError(err, OperationType.LIST, 'marketplaceProducts');
    }
  );
}

export function subscribeAllMarketplaceProductsAdmin(
  onData: (products: MarketplaceProduct[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'marketplaceProducts'),
    (snap) => {
      const items = snap.docs
        .map((d) => mapProductDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
      handleFirestoreError(err, OperationType.LIST, 'marketplaceProducts');
    }
  );
}

export function subscribeBuyerMarketplaceOrders(
  buyerUid: string,
  onData: (orders: MarketplaceOrder[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'marketplaceOrders'),
    where('buyerUid', '==', buyerUid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapOrderDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
      handleFirestoreError(err, OperationType.LIST, 'marketplaceOrders');
    }
  );
}

export function subscribeSellerMarketplaceOrders(
  storeOwnerUid: string,
  onData: (orders: MarketplaceOrder[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'marketplaceOrders'),
    where('storeOwnerUid', '==', storeOwnerUid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapOrderDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
      handleFirestoreError(err, OperationType.LIST, 'marketplaceOrders');
    }
  );
}

export function subscribeAllMarketplaceOrdersAdmin(
  onData: (orders: MarketplaceOrder[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'marketplaceOrders'),
    (snap) => {
      const items = snap.docs
        .map((d) => mapOrderDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
      handleFirestoreError(err, OperationType.LIST, 'marketplaceOrders');
    }
  );
}

export async function saveMarketplaceStoreRecord(input: {
  id?: string;
  slug: string;
  name: string;
  tagline: string;
  ownerUid: string;
  ownerHandle: string;
  logoUrl: string;
  bannerUrl: string;
  category: string;
  currency: string;
  publishStatus: StorePublishStatus;
  externalStoreId?: string;
  businessProfileId?: string;
  country?: string;
  countryCode?: string;
  location?: string;
  legalName?: string;
  address?: string;
  email?: string;
  phone?: string;
  taxId?: string;
  supportEmail?: string;
  supportPhone?: string;
  refundPolicy?: string;
  verified: boolean;
  featured: boolean;
  isCreate: boolean;
}): Promise<string> {
  if (input.isCreate && !(input.businessProfileId && input.businessProfileId.trim())) {
    throw new Error(
      'Personal accounts cannot create a Marketplace store. Create or switch to a Business Profile first.'
    );
  }
  const id = (input.id || makeCommerceId('store')).trim();
  const payload: Record<string, unknown> = {
    id,
    slug: slugifyStoreHandle(input.slug || input.name),
    name: input.name.trim().slice(0, 80),
    tagline: input.tagline.trim().slice(0, 180),
    ownerUid: input.ownerUid.trim(),
    ownerHandle: input.ownerHandle.trim().replace(/^@+/, '').slice(0, 32) || 'creator',
    logoUrl: input.logoUrl.trim().slice(0, 250000),
    bannerUrl: input.bannerUrl.trim().slice(0, 250000),
    category: input.category.trim().slice(0, 40) || 'General',
    currency: (input.currency || 'USD').trim().toUpperCase().slice(0, 8),
    publishStatus: input.publishStatus,
    verified: Boolean(input.verified),
    featured: Boolean(input.featured),
    updatedAt: serverTimestamp(),
  };
  if (input.externalStoreId && input.externalStoreId.trim()) {
    payload.externalStoreId = input.externalStoreId.trim().slice(0, 128);
  }
  if (input.businessProfileId && input.businessProfileId.trim()) {
    payload.businessProfileId = input.businessProfileId.trim().slice(0, 128);
  }
  if (input.country && input.country.trim()) {
    payload.country = input.country.trim().slice(0, 80);
  }
  if (input.countryCode && input.countryCode.trim()) {
    payload.countryCode = input.countryCode.trim().toUpperCase().slice(0, 10);
  }
  if (input.location && input.location.trim()) {
    payload.location = input.location.trim().slice(0, 80);
  }
  if (input.legalName && input.legalName.trim()) {
    payload.legalName = input.legalName.trim().slice(0, 120);
  }
  if (input.address && input.address.trim()) {
    payload.address = input.address.trim().slice(0, 240);
  }
  if (input.email && input.email.trim()) {
    payload.email = input.email.trim().slice(0, 120);
  }
  if (input.phone && input.phone.trim()) {
    payload.phone = input.phone.trim().slice(0, 40);
  }
  if (input.taxId && input.taxId.trim()) {
    payload.taxId = input.taxId.trim().slice(0, 60);
  }
  if (input.supportEmail && input.supportEmail.trim()) {
    payload.supportEmail = input.supportEmail.trim().slice(0, 120);
  }
  if (input.supportPhone && input.supportPhone.trim()) {
    payload.supportPhone = input.supportPhone.trim().slice(0, 40);
  }
  if (input.refundPolicy && input.refundPolicy.trim()) {
    payload.refundPolicy = input.refundPolicy.trim().slice(0, 1000);
  }
  try {
    const ref = doc(db, 'marketplaceStores', id);
    if (input.isCreate) {
      payload.createdAt = serverTimestamp();
      await setDoc(ref, payload);
    } else {
      await updateDoc(ref, payload);
    }
    return id;
  } catch (err) {
    handleFirestoreError(
      err,
      input.isCreate ? OperationType.CREATE : OperationType.UPDATE,
      `marketplaceStores/${id}`
    );
  }
}


export async function saveMarketplaceProductRecord(input: {
  id?: string;
  storeId: string;
  storeName: string;
  storeSlug: string;
  ownerUid: string;
  businessProfileId?: string;
  title: string;
  description: string;
  category: string;
  priceCents: number;
  compareAtPriceCents?: number;
  currency: string;
  imageUrl: string;
  galleryUrls?: string[];
  location?: string;
  country?: string;
  countryCode?: string;
  condition?: ProductCondition;
  stock: number;
  status: ProductStatus;
  featured: boolean;
  tag?: string;
  isCreate: boolean;
}): Promise<string> {
  if (input.isCreate && !(input.businessProfileId && input.businessProfileId.trim())) {
    throw new Error(
      'Personal accounts cannot list Marketplace products. Create or switch to a Business Profile first.'
    );
  }
  const id = (input.id || makeCommerceId('prod')).trim();
  const payload: Record<string, unknown> = {
    id,
    storeId: input.storeId.trim(),
    storeName: input.storeName.trim().slice(0, 80),
    storeSlug: slugifyStoreHandle(input.storeSlug),
    ownerUid: input.ownerUid.trim(),
    ...(input.businessProfileId && input.businessProfileId.trim()
      ? { businessProfileId: input.businessProfileId.trim().slice(0, 128) }
      : {}),
    title: input.title.trim().slice(0, 100),
    description: input.description.trim().slice(0, 1000),
    category: input.category.trim().slice(0, 40) || 'General',
    priceCents: Math.max(0, Math.round(input.priceCents)),
    currency: (input.currency || 'USD').trim().toUpperCase().slice(0, 8),
    imageUrl: input.imageUrl.trim().slice(0, 600000),
    stock: Math.max(0, Math.round(input.stock)),
    status: input.status,
    featured: Boolean(input.featured),
    updatedAt: serverTimestamp(),
  };
  if (
    typeof input.compareAtPriceCents === 'number' &&
    input.compareAtPriceCents > 0
  ) {
    payload.compareAtPriceCents = Math.round(input.compareAtPriceCents);
  }
  if (input.tag && input.tag.trim()) {
    payload.tag = input.tag.trim().slice(0, 40);
  }
  if (input.location && input.location.trim()) {
    payload.location = input.location.trim().slice(0, 80);
  }
  if (input.country && input.country.trim()) {
    payload.country = input.country.trim().slice(0, 80);
  }
  if (input.countryCode && input.countryCode.trim()) {
    payload.countryCode = input.countryCode.trim().toUpperCase().slice(0, 10);
  }
  if (input.condition) {
    payload.condition = input.condition;
  }
  if (Array.isArray(input.galleryUrls) && input.galleryUrls.length > 0) {
    const cleanGallery = input.galleryUrls
      .map((u) => (u || '').trim().slice(0, 600000))
      .filter(Boolean)
      .slice(0, 4);
    if (cleanGallery.length > 0) {
      payload.galleryUrls = cleanGallery;
    }
  }
  try {
    const ref = doc(db, 'marketplaceProducts', id);
    if (input.isCreate) {
      payload.createdAt = serverTimestamp();
      await setDoc(ref, payload);
    } else {
      await updateDoc(ref, payload);
    }
    return id;
  } catch (err) {
    handleFirestoreError(
      err,
      input.isCreate ? OperationType.CREATE : OperationType.UPDATE,
      `marketplaceProducts/${id}`
    );
  }
}

export async function deleteMarketplaceProductRecord(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'marketplaceProducts', productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `marketplaceProducts/${productId}`);
  }
}

export async function createMarketplaceOrderRecord(input: {
  orderId?: string;
  buyerUid: string;
  buyerName: string;
  buyerEmail: string;
  storeId: string;
  storeName: string;
  storeLegalName?: string;
  storeAddress?: string;
  storeEmail?: string;
  storePhone?: string;
  storeTaxId?: string;
  storeLogoUrl?: string;
  storeOwnerUid: string;
  storeBusinessProfileId?: string;
  items: CartItem[];
  shippingCents: number;
  currency: string;
  paymentMethod: PaymentMethod;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingCountry?: string;
  shippingCountryCode?: string;
  shippingState?: string;
  shippingPostalCode?: string;
  supportEmail?: string;
  supportPhone?: string;
  refundPolicy?: string;
  paymentProvider?: string;
  paymentChannel?: string;
  paymentReference?: string;
  paymentLast4?: string;
  paymentBrand?: string;
  providerTransactionId?: string;
  timeZone?: string;
  note: string;
}): Promise<string> {
  const sanitizedProvidedId = (input.orderId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '');
  const id =
    sanitizedProvidedId.length >= 6 && sanitizedProvidedId.length <= 128
      ? sanitizedProvidedId
      : makeCommerceId('ord');
  const subtotalCents = input.items.reduce(
    (sum, item) => sum + Math.round(item.priceCents) * Math.max(1, Math.round(item.quantity)),
    0
  );
  const shippingCents = Math.max(0, Math.round(input.shippingCents));
  const totalCents = subtotalCents + shippingCents;

  try {
    const orderRef = doc(db, 'marketplaceOrders', id);
    if (sanitizedProvidedId) {
      const existingSnap = await getDoc(orderRef).catch(() => null);
      if (existingSnap?.exists()) {
        return id;
      }
    }
    const orderDoc: Record<string, unknown> = {
      id,
      buyerUid: input.buyerUid,
      buyerName: input.buyerName.trim().slice(0, 80) || 'Member',
      buyerEmail: input.buyerEmail.trim().slice(0, 200),
      buyerPhone: input.shippingPhone.trim().slice(0, 40),
      storeId: input.storeId,
      storeName: input.storeName.trim().slice(0, 80) || 'Storefront',
      storeOwnerUid: input.storeOwnerUid,
      items: input.items.slice(0, 25).map((item) => ({
        productId: item.productId,
        title: item.title.slice(0, 100),
        priceCents: Math.round(item.priceCents),
        quantity: Math.max(1, Math.round(item.quantity)),
        imageUrl: item.imageUrl.slice(0, 2000),
        ...(item.sku ? { sku: item.sku.slice(0, 80) } : {}),
        ...(item.planPeriod ? { planPeriod: item.planPeriod.slice(0, 40) } : {}),
      })),
      subtotalCents,
      shippingCents,
      totalCents,
      currency: (input.currency || 'USD').trim().toUpperCase().slice(0, 8),
      paymentMethod: input.paymentMethod,
      paymentStatus: 'pending',
      status: 'PENDING',
      shippingName: input.shippingName.trim().slice(0, 80),
      shippingPhone: input.shippingPhone.trim().slice(0, 40),
      shippingAddress: input.shippingAddress.trim().slice(0, 240),
      shippingCity: input.shippingCity.trim().slice(0, 80),
      note: input.note.trim().slice(0, 400),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.storeLegalName?.trim()) {
      orderDoc.storeLegalName = input.storeLegalName.trim().slice(0, 120);
    }
    if (input.storeAddress?.trim()) {
      orderDoc.storeAddress = input.storeAddress.trim().slice(0, 240);
    }
    if (input.storeEmail?.trim()) {
      orderDoc.storeEmail = input.storeEmail.trim().slice(0, 120);
    }
    if (input.storePhone?.trim()) {
      orderDoc.storePhone = input.storePhone.trim().slice(0, 40);
    }
    if (input.storeTaxId?.trim()) {
      orderDoc.storeTaxId = input.storeTaxId.trim().slice(0, 60);
    }
    if (input.storeLogoUrl?.trim()) {
      orderDoc.storeLogoUrl = input.storeLogoUrl.trim().slice(0, 2000);
    }
    if (input.storeBusinessProfileId && input.storeBusinessProfileId.trim()) {
      orderDoc.storeBusinessProfileId = input.storeBusinessProfileId.trim().slice(0, 128);
    }
    if (input.shippingCountry && input.shippingCountry.trim()) {
      orderDoc.shippingCountry = input.shippingCountry.trim().slice(0, 80);
    }
    if (input.shippingCountryCode && input.shippingCountryCode.trim()) {
      orderDoc.shippingCountryCode = input.shippingCountryCode.trim().toUpperCase().slice(0, 10);
    }
    if (input.shippingState && input.shippingState.trim()) {
      orderDoc.shippingState = input.shippingState.trim().slice(0, 80);
    }
    if (input.shippingPostalCode && input.shippingPostalCode.trim()) {
      orderDoc.shippingPostalCode = input.shippingPostalCode.trim().slice(0, 40);
    }
    if (input.supportEmail && input.supportEmail.trim()) {
      orderDoc.supportEmail = input.supportEmail.trim().slice(0, 120);
    }
    if (input.supportPhone && input.supportPhone.trim()) {
      orderDoc.supportPhone = input.supportPhone.trim().slice(0, 40);
    }
    if (input.refundPolicy && input.refundPolicy.trim()) {
      orderDoc.refundPolicy = input.refundPolicy.trim().slice(0, 1000);
    }
    if (input.paymentProvider && input.paymentProvider.trim()) {
      orderDoc.paymentProvider = input.paymentProvider.trim().slice(0, 40);
    }
    if (input.paymentChannel && input.paymentChannel.trim()) {
      orderDoc.paymentChannel = input.paymentChannel.trim().slice(0, 40);
    }
    if (input.paymentReference && input.paymentReference.trim()) {
      orderDoc.paymentReference = input.paymentReference.trim().slice(0, 120);
    }
    if (input.paymentLast4 && input.paymentLast4.trim()) {
      orderDoc.paymentLast4 = input.paymentLast4.trim().slice(0, 10);
    }
    if (input.paymentBrand && input.paymentBrand.trim()) {
      orderDoc.paymentBrand = input.paymentBrand.trim().slice(0, 40);
    }
    if (input.providerTransactionId && input.providerTransactionId.trim()) {
      orderDoc.providerTransactionId = input.providerTransactionId.trim().slice(0, 120);
    }
    if (input.timeZone && input.timeZone.trim()) {
      orderDoc.timeZone = input.timeZone.trim().slice(0, 80);
    }
    await setDoc(doc(db, 'marketplaceOrders', id), orderDoc);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `marketplaceOrders/${id}`);
  }
}

export async function updateMarketplaceOrderAdmin(
  orderId: string,
  updates: {
    status: OrderStatus;
    paymentStatus: PaymentStatus;
  }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'marketplaceOrders', orderId), {
      status: updates.status,
      paymentStatus: updates.paymentStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `marketplaceOrders/${orderId}`);
  }
}

export async function cancelMarketplaceOrderBuyer(orderId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'marketplaceOrders', orderId), {
      status: 'CANCELLED',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `marketplaceOrders/${orderId}`);
  }
}

export async function deleteMarketplaceOrderBuyer(orderId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'marketplaceOrders', orderId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `marketplaceOrders/${orderId}`);
  }
}

export async function updateSellerMarketplaceOrderStatus(
  orderId: string,
  updates: {
    status?: OrderStatus;
    paymentStatus?: PaymentStatus;
  }
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.status) payload.status = updates.status;
  if (updates.paymentStatus) payload.paymentStatus = updates.paymentStatus;
  try {
    await updateDoc(doc(db, 'marketplaceOrders', orderId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `marketplaceOrders/${orderId}`);
  }
}

export async function seedStarterMarketplaceShowroom(adminUser: {
  uid: string;
  handle: string;
  displayName: string;
}): Promise<{ storeId: string; productCount: number }> {
  const storeId = 'store_luxe_atelier';
  await saveMarketplaceStoreRecord({
    id: storeId,
    slug: 'luxe-atelier',
    name: 'Luxe Atelier',
    tagline: 'Curated architectural objects, mechanical timepieces, and full-grain carry.',
    ownerUid: adminUser.uid,
    ownerHandle: adminUser.handle || 'looma_admin',
    logoUrl: '',
    bannerUrl: MARKETPLACE_STUDIO_ASSETS.heroShowcase,
    category: 'Timepieces',
    currency: 'USD',
    publishStatus: 'PUBLISHED',
    externalStoreId: storeId,
    verified: true,
    featured: true,
    isCreate: true,
  });

  const starterProducts = [
    {
      id: 'prod_chrono_01',
      title: 'Chrono Minimaliste Steel 40mm',
      description:
        'Brushed 316L stainless steel mechanical chronograph with sapphire crystal, recessed sub-dials, and vegetable-tanned Italian calfskin strap.',
      category: 'Timepieces',
      priceCents: 68500,
      compareAtPriceCents: 75000,
      imageUrl: MARKETPLACE_STUDIO_ASSETS.watchChronograph,
      stock: 14,
      featured: true,
      tag: 'Limited Run',
    },
    {
      id: 'prod_tote_02',
      title: 'Archetype Structured Leather Tote',
      description:
        'Full-grain espresso leather carryall with solid brushed brass hardware, reinforced base feet, and padded 16-inch laptop divider.',
      category: 'Leather Goods',
      priceCents: 44000,
      imageUrl: MARKETPLACE_STUDIO_ASSETS.leatherTote,
      stock: 9,
      featured: true,
      tag: 'Atelier Drop',
    },
    {
      id: 'prod_carafe_03',
      title: 'Kuro Stoneware Pour-Over Set',
      description:
        'Hand-thrown matte charcoal stoneware dripper, 650ml server carafe, and two matching espresso cups fired at 1,260°C.',
      category: 'Home & Ceramics',
      priceCents: 14500,
      imageUrl: MARKETPLACE_STUDIO_ASSETS.ceramicCarafe,
      stock: 22,
      featured: false,
      tag: 'In Stock',
    },
  ];

  for (const prod of starterProducts) {
    await saveMarketplaceProductRecord({
      id: prod.id,
      storeId,
      storeName: 'Luxe Atelier',
      storeSlug: 'luxe-atelier',
      ownerUid: adminUser.uid,
      title: prod.title,
      description: prod.description,
      category: prod.category,
      priceCents: prod.priceCents,
      compareAtPriceCents: prod.compareAtPriceCents,
      currency: 'USD',
      imageUrl: prod.imageUrl,
      stock: prod.stock,
      status: 'ACTIVE',
      featured: prod.featured,
      tag: prod.tag,
      isCreate: true,
    });
  }

  return { storeId, productCount: starterProducts.length };
}
