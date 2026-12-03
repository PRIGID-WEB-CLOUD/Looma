import test from 'node:test';
import assert from 'node:assert/strict';
import type {
  MarketplaceOrder,
  MarketplaceProduct,
  MarketplaceStore,
} from '../types/marketplace';
import type { ChatThread, UserProfile } from '../types/social';
import {
  ALL_MARKETPLACE_CATEGORIES,
  MARKETPLACE_INBOX_FILTERS,
  TOP_MARKETPLACE_CATEGORIES,
  addProductToMarketplaceBag,
  applyBuyerOrderCancelled,
  buildSingleProductBuyNowBag,
  calculateMarketplaceShippingCents,
  canBuyerCancelOrder,
  canBuyerDeleteOrder,
  computeMarketplaceCheckoutTotalCents,
  computeMarketplaceCouponDiscountCents,
  createCheckoutAttemptKey,
  filterMarketplaceProducts,
  filterVisibleBuyerOrders,
  formatListingTimestamp,
  getBagQuantityMap,
  getMarketplaceBagStorageKey,
  getProductBagQuantity,
  getSuggestedStorefronts,
  isPaidOnlineOrderRequiringRefund,
  mergeMarketplaceOrders,
  mergeMarketplaceProducts,
  mergeMarketplaceStores,
  readMarketplaceBag,
  removeMarketplaceOrderById,
  removeRecentSearch,
  resolveListingImages,
  resolveMarketplaceInboxEntries,
  resolveSellerSummary,
  sanitizeBuyerOrderErrorMessage,
  selectHeroShowcaseProducts,
  toggleStringListItem,
  upsertRecentSearch,
  writeMarketplaceBag,
} from './marketplaceLogic';
import {
  DEFAULT_MARKETPLACE_MOTHER_CATEGORIES,
  isDefaultMotherCategory,
  slugifyCategoryName,
} from '../../commerce/artifacts/api-server/src/lib/marketplaceCategoriesData';
import {
  buildGoogleMapsPlaceUrl,
  buildStorefrontMapSearchQuery,
  buildStorefrontMapSummaries,
  extractAddressComponentsFromPlace,
  isGoogleMapsQuotaError,
} from './marketplaceMapsLogic';

const BASE_USER: UserProfile = {
  uid: 'user_1',
  displayName: 'Amos Gyegri',
  handle: 'amos.gyegri',
  bio: 'Jersey & gear collector in Eastern Region.',
  avatarUrl: 'https://cdn.example.com/amos.jpg',
  location: 'Asamankese, Eastern',
  interests: [],
  followersCount: 366,
  followingCount: 42,
  onboardingCompleted: true,
  isVerified: true,
  createdAtMs: new Date('2023-05-10T10:00:00Z').getTime(),
  updatedAtMs: Date.now(),
};

const STORE_A: MarketplaceStore = {
  id: 'store_a',
  slug: 'xtra-market',
  name: 'XTRA MARKET',
  tagline: 'Community electronics and jerseys',
  ownerUid: 'user_1',
  ownerHandle: 'amos.gyegri',
  logoUrl: '',
  bannerUrl: '',
  category: 'Apparel',
  currency: 'GHS',
  publishStatus: 'PUBLISHED',
  verified: true,
  featured: true,
  createdAtMs: new Date('2023-05-10T10:00:00Z').getTime(),
  updatedAtMs: Date.now(),
};

const STORE_B: MarketplaceStore = {
  id: 'store_b',
  slug: 'osofo-apple',
  name: 'Osofo Apple Ventures',
  tagline: 'Laptops & Studio hardware',
  ownerUid: 'user_2',
  ownerHandle: 'osofo',
  logoUrl: '',
  bannerUrl: '',
  category: 'Electronics & computers',
  currency: 'GHS',
  publishStatus: 'PUBLISHED',
  verified: false,
  featured: false,
  createdAtMs: Date.now(),
  updatedAtMs: Date.now(),
};

const PRODUCTS: MarketplaceProduct[] = [
  {
    id: 'p1',
    storeId: 'store_a',
    storeName: 'XTRA MARKET',
    storeSlug: 'xtra-market',
    ownerUid: 'user_1',
    title: 'Jerseys',
    description: 'Eastern region matchday kits',
    category: "Men's clothing & shoes",
    priceCents: 15000,
    currency: 'GHS',
    imageUrl: 'https://cdn.example.com/j1.jpg',
    galleryUrls: [
      'https://cdn.example.com/j1.jpg',
      'https://cdn.example.com/j2.jpg',
      'https://cdn.example.com/j3.jpg',
    ],
    location: 'West Akim, Eastern',
    condition: 'New',
    stock: 8,
    status: 'ACTIVE',
    featured: true,
    createdAtMs: Date.now() - 10 * 24 * 60 * 60 * 1000,
    updatedAtMs: Date.now(),
  },
  {
    id: 'p2',
    storeId: 'store_b',
    storeName: 'Osofo Apple Ventures',
    storeSlug: 'osofo-apple',
    ownerUid: 'user_2',
    title: 'UK Used Laptops Mini',
    description: 'Clean compact ultrabook',
    category: 'Electronics & computers',
    priceCents: 320000,
    currency: 'GHS',
    imageUrl: 'https://cdn.example.com/l1.jpg',
    location: 'Kade',
    stock: 3,
    status: 'ACTIVE',
    featured: false,
    createdAtMs: Date.now() - 3 * 60 * 60 * 1000,
    updatedAtMs: Date.now(),
  },
];

test('marketplaceLogic provides top and alphabetical all-category lists', () => {
  assert.ok(TOP_MARKETPLACE_CATEGORIES.length >= 6);
  const names = ALL_MARKETPLACE_CATEGORIES.map((c) => c.name);
  const sorted = [...names].sort((a, b) => a.localeCompare(b));
  assert.deepEqual(names, sorted);
});

test('resolveListingImages deduplicates preserving primary photo first', () => {
  assert.deepEqual(resolveListingImages(PRODUCTS[0]), [
    'https://cdn.example.com/j1.jpg',
    'https://cdn.example.com/j2.jpg',
    'https://cdn.example.com/j3.jpg',
  ]);
});

test('formatListingTimestamp formats listing relative age labels cleanly', () => {
  const now = Date.now();
  assert.equal(formatListingTimestamp(now - 60_000, now), 'Listed just now');
  assert.equal(formatListingTimestamp(now - 3 * 3600_000, now), 'Listed 3h ago');
  assert.equal(formatListingTimestamp(now - 2 * 86400_000, now), 'Listed 2d ago');
  assert.equal(
    formatListingTimestamp(now - 9 * 86400_000, now),
    'Listed over a week ago'
  );
});

test('resolveSellerSummary combines profile and storefront metadata cleanly', () => {
  const seller = resolveSellerSummary({
    sellerUid: 'user_1',
    store: STORE_A,
    knownUsers: [BASE_USER],
    currentUser: { ...BASE_USER, uid: 'viewer_1' },
  });
  assert.equal(seller.displayName, 'Amos Gyegri');
  assert.equal(seller.joinedYear, 2023);
  assert.equal(seller.followersCount, 366);
  assert.equal(seller.isVerified, true);
});

test('filterMarketplaceProducts filters by category, query, and local location', () => {
  assert.equal(
    filterMarketplaceProducts(PRODUCTS, { category: 'Electronics & computers' })
      .length,
    1
  );
  assert.equal(
    filterMarketplaceProducts(PRODUCTS, { query: 'laptops' })[0]?.id,
    'p2'
  );
  assert.equal(
    filterMarketplaceProducts(PRODUCTS, {
      localOnly: true,
      locationQuery: 'Kade',
    })[0]?.id,
    'p2'
  );
});

test('recent searches, saved listings, and suggested storefronts helpers work cleanly', () => {
  let recent = upsertRecentSearch([], 'uk used laptops');
  recent = upsertRecentSearch(recent, 'uk used laptops mini');
  recent = upsertRecentSearch(recent, 'UK Used Laptops');
  assert.deepEqual(recent, ['UK Used Laptops', 'uk used laptops mini']);
  assert.deepEqual(removeRecentSearch(recent, 'uk used laptops'), [
    'uk used laptops mini',
  ]);

  assert.deepEqual(toggleStringListItem(['p1'], 'p2'), ['p2', 'p1']);
  assert.deepEqual(toggleStringListItem(['p2', 'p1'], 'p2'), ['p1']);

  const suggested = getSuggestedStorefronts([STORE_A, STORE_B], PRODUCTS, 'store_a');
  assert.equal(suggested.length, 1);
  assert.equal(suggested[0].store.id, 'store_b');
  assert.equal(suggested[0].activeCount, 1);
});

test('resolveMarketplaceInboxEntries separates Selling vs Buying chats & orders and filters by payment/shipping state', () => {
  const buyerProfile: UserProfile = {
    ...BASE_USER,
    uid: 'buyer_9',
    displayName: 'Kwame Boateng',
    handle: 'kwame.b',
    isVerified: false,
  };
  const sellerOrders: MarketplaceOrder[] = [
    {
      id: 'ord_pending',
      buyerUid: 'buyer_9',
      buyerName: 'Kwame Boateng',
      buyerEmail: 'kwame@example.com',
      storeId: 'store_a',
      storeName: 'XTRA MARKET',
      storeOwnerUid: 'user_1',
      items: [
        {
          productId: 'p1',
          title: 'Jerseys',
          priceCents: 15000,
          quantity: 1,
          imageUrl: 'https://cdn.example.com/j1.jpg',
        },
      ],
      subtotalCents: 15000,
      shippingCents: 0,
      totalCents: 15000,
      currency: 'GHS',
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      status: 'PENDING',
      shippingName: 'Kwame Boateng',
      shippingPhone: '0240000000',
      shippingAddress: 'High St',
      shippingCity: 'Kade',
      note: '',
      createdAtMs: 1000,
      updatedAtMs: 2000,
    },
    {
      id: 'ord_paid_shipped',
      buyerUid: 'buyer_10',
      buyerName: 'Ama Mensah',
      buyerEmail: 'ama@example.com',
      storeId: 'store_a',
      storeName: 'XTRA MARKET',
      storeOwnerUid: 'user_1',
      items: [
        {
          productId: 'p1',
          title: 'Jerseys',
          priceCents: 15000,
          quantity: 2,
          imageUrl: 'https://cdn.example.com/j1.jpg',
        },
      ],
      subtotalCents: 30000,
      shippingCents: 0,
      totalCents: 30000,
      currency: 'GHS',
      paymentMethod: 'card',
      paymentStatus: 'paid',
      status: 'SHIPPED',
      shippingName: 'Ama Mensah',
      shippingPhone: '0241111111',
      shippingAddress: 'Market Rd',
      shippingCity: 'Accra',
      note: '',
      createdAtMs: 1500,
      updatedAtMs: 2500,
    },
  ];
  const threads: ChatThread[] = [
    {
      id: 'dm_user_1_user_2',
      title: 'Osofo Apple Ventures',
      isGroup: false,
      memberIds: ['user_1', 'user_2'],
      partnerUid: 'user_2',
      partnerAvatar: '',
      partnerHandle: 'osofo',
      lastMessageText: 'Is this still available?\n[UK Used Laptops Mini · GHS3,200]',
      lastMessageSenderId: 'user_1',
      createdAtMs: 3000,
      updatedAtMs: 3500,
    },
    {
      id: 'dm_regular_friend',
      title: 'Regular Friend',
      isGroup: false,
      memberIds: ['user_1', 'friend_1'],
      partnerUid: 'friend_1',
      partnerAvatar: '',
      partnerHandle: 'friend',
      lastMessageText: 'See you tonight!',
      lastMessageSenderId: 'friend_1',
      createdAtMs: 4000,
      updatedAtMs: 4000,
    },
  ];

  assert.deepEqual(
    MARKETPLACE_INBOX_FILTERS.map((f) => f.label),
    ['All', 'Pending payment', 'Paid', 'To be shipped']
  );

  // Selling view: shows both seller orders, excludes non-marketplace regular chat
  const sellingAll = resolveMarketplaceInboxEntries({
    currentUid: 'user_1',
    role: 'selling',
    filter: 'all',
    buyerOrders: [],
    sellerOrders,
    threads,
    products: PRODUCTS,
    stores: [STORE_A, STORE_B],
    knownUsers: [BASE_USER, buyerProfile],
  });
  assert.equal(sellingAll.length, 2);

  const sellingPendingPayment = resolveMarketplaceInboxEntries({
    currentUid: 'user_1',
    role: 'selling',
    filter: 'pending_payment',
    buyerOrders: [],
    sellerOrders,
    threads,
    products: PRODUCTS,
    stores: [STORE_A, STORE_B],
    knownUsers: [BASE_USER, buyerProfile],
  });
  assert.equal(sellingPendingPayment.length, 1);
  assert.equal(sellingPendingPayment[0].order?.id, 'ord_pending');

  const sellingPaid = resolveMarketplaceInboxEntries({
    currentUid: 'user_1',
    role: 'selling',
    filter: 'paid',
    buyerOrders: [],
    sellerOrders,
    threads,
    products: PRODUCTS,
    stores: [STORE_A, STORE_B],
    knownUsers: [BASE_USER, buyerProfile],
  });
  assert.equal(sellingPaid.length, 1);
  assert.equal(sellingPaid[0].order?.id, 'ord_paid_shipped');

  const sellingToBeShipped = resolveMarketplaceInboxEntries({
    currentUid: 'user_1',
    role: 'selling',
    filter: 'to_be_shipped',
    buyerOrders: [],
    sellerOrders,
    threads,
    products: PRODUCTS,
    stores: [STORE_A, STORE_B],
    knownUsers: [BASE_USER, buyerProfile],
  });
  assert.equal(sellingToBeShipped.length, 1);
  assert.equal(sellingToBeShipped[0].order?.id, 'ord_pending');

  // Buying view: shows the listing inquiry sent to seller user_2, excludes friend chat
  const buyingAll = resolveMarketplaceInboxEntries({
    currentUid: 'user_1',
    role: 'buying',
    filter: 'all',
    buyerOrders: [],
    sellerOrders,
    threads,
    products: PRODUCTS,
    stores: [STORE_A, STORE_B],
    knownUsers: [BASE_USER, buyerProfile],
  });
  assert.equal(buyingAll.length, 1);
  assert.equal(buyingAll[0].thread?.id, 'dm_user_1_user_2');
  assert.equal(buyingAll[0].listingTitle, 'UK Used Laptops Mini · GHS3,200');
});

test('filterMarketplaceProducts filters by country code, country name, and store metadata fallback', () => {
  const storesById = {
    store_a: { country: 'Ghana', countryCode: 'GH', location: 'Accra, Ghana' },
    store_b: { country: 'United Kingdom', countryCode: 'GB', location: 'London, UK' },
  };

  const ghanaByCode = filterMarketplaceProducts(PRODUCTS, {
    country: 'GH',
    storesById,
  });
  assert.deepEqual(
    ghanaByCode.map((p) => p.id),
    ['p1']
  );

  const ukByName = filterMarketplaceProducts(PRODUCTS, {
    country: 'United Kingdom',
    storesById,
  });
  assert.deepEqual(
    ukByName.map((p) => p.id),
    ['p2']
  );

  const ngOnProduct = filterMarketplaceProducts(
    [
      ...PRODUCTS,
      {
        ...PRODUCTS[0],
        id: 'p3',
        storeId: 'store_c',
        country: 'Nigeria',
        countryCode: 'NG',
        location: 'Lagos',
      },
    ],
    { country: 'NG', storesById }
  );
  assert.deepEqual(
    ngOnProduct.map((p) => p.id),
    ['p3']
  );
});

test('mergeMarketplaceStores, mergeMarketplaceProducts, and mergeMarketplaceOrders deduplicate while preserving Commerce and Firestore fields', () => {
  const firestoreStore: MarketplaceStore = {
    ...STORE_A,
    ownerUid: 'user_1',
    businessProfileId: 'bp_1',
    logoUrl: 'https://cdn.example.com/fs-logo.jpg',
    country: 'Ghana',
    countryCode: 'GH',
    updatedAtMs: 1000,
  };
  const upstreamStore: MarketplaceStore = {
    ...STORE_A,
    ownerUid: '',
    logoUrl: '',
    name: 'XTRA MARKET LIVE',
    tagline: 'Updated live from Commerce',
    updatedAtMs: 5000,
  };

  const mergedStores = mergeMarketplaceStores([upstreamStore, STORE_B], [firestoreStore]);
  assert.equal(mergedStores.length, 2);
  const storeA = mergedStores.find((s) => s.id === 'store_a');
  assert.equal(storeA?.name, 'XTRA MARKET LIVE');
  assert.equal(storeA?.businessProfileId, 'bp_1');
  assert.equal(storeA?.countryCode, 'GH');
  assert.equal(storeA?.logoUrl, 'https://cdn.example.com/fs-logo.jpg');

  const mergedProducts = mergeMarketplaceProducts(
    [{ ...PRODUCTS[0], title: 'Live Jersey', priceCents: 18000, countryCode: '' }],
    [{ ...PRODUCTS[0], businessProfileId: 'bp_1', country: 'Ghana', countryCode: 'GH' }, PRODUCTS[1]]
  );
  assert.equal(mergedProducts.length, 2);
  const p1 = mergedProducts.find((p) => p.id === 'p1');
  assert.equal(p1?.title, 'Live Jersey');
  assert.equal(p1?.priceCents, 18000);
  assert.equal(p1?.businessProfileId, 'bp_1');
  assert.equal(p1?.countryCode, 'GH');

  const mergedOrders = mergeMarketplaceOrders(
    [
      {
        id: 'ord_1',
        buyerUid: 'buyer_1',
        buyerName: 'Ada',
        buyerEmail: 'ada@example.com',
        storeId: 'store_a',
        storeName: 'XTRA MARKET',
        storeOwnerUid: 'user_1',
        items: [{ productId: 'p1', title: 'Jerseys', priceCents: 15000, quantity: 1, imageUrl: '' }],
        subtotalCents: 15000,
        shippingCents: 500,
        totalCents: 15500,
        currency: 'GHS',
        paymentMethod: 'card',
        paymentStatus: 'paid',
        status: 'CONFIRMED',
        shippingName: 'Ada',
        shippingPhone: '0240000000',
        shippingAddress: '10 Oxford St',
        shippingCity: 'Accra',
        shippingCountry: 'Ghana',
        shippingCountryCode: 'GH',
        note: '',
        createdAtMs: 2000,
        updatedAtMs: 2000,
      },
    ],
    [
      {
        id: 'ord_1',
        buyerUid: 'buyer_1',
        buyerName: 'Ada',
        buyerEmail: 'ada@example.com',
        storeId: 'store_a',
        storeName: 'XTRA MARKET',
        storeOwnerUid: 'user_1',
        storeBusinessProfileId: 'bp_1',
        items: [{ productId: 'p1', title: 'Jerseys', priceCents: 15000, quantity: 1, imageUrl: '' }],
        subtotalCents: 15000,
        shippingCents: 500,
        totalCents: 15500,
        currency: 'GHS',
        paymentMethod: 'card',
        paymentStatus: 'pending',
        status: 'PENDING',
        shippingName: 'Ada',
        shippingPhone: '0240000000',
        shippingAddress: '10 Oxford St',
        shippingCity: 'Accra',
        note: '',
        createdAtMs: 1000,
        updatedAtMs: 1000,
      },
    ]
  );
  assert.equal(mergedOrders.length, 1);
  assert.equal(mergedOrders[0].paymentStatus, 'paid');
  assert.equal(mergedOrders[0].storeBusinessProfileId, 'bp_1');
});

test('calculateMarketplaceShippingCents applies currency-scaled thresholds and fees', () => {
  assert.equal(calculateMarketplaceShippingCents(0, 'USD'), 0);
  assert.equal(calculateMarketplaceShippingCents(10000, 'USD'), 1500);
  assert.equal(calculateMarketplaceShippingCents(25000, 'USD'), 0);

  // GHS uses threshold GHS 2,500 (250000 pesewas) and fee GHS 50 (5000 pesewas)
  assert.equal(calculateMarketplaceShippingCents(15000, 'GHS'), 5000);
  assert.equal(calculateMarketplaceShippingCents(300000, 'GHS'), 0);

  // NGN uses threshold NGN 150,000 (15000000 kobo) and fee NGN 5,000 (500000 kobo)
  assert.equal(calculateMarketplaceShippingCents(5000000, 'NGN'), 500000);
  assert.equal(calculateMarketplaceShippingCents(16000000, 'NGN'), 0);
});

test('resolveMarketplaceInboxEntries includes seller orders linked via ownedBusinessIds', () => {
  const bpStore: MarketplaceStore = {
    ...STORE_A,
    id: 'store_bp_linked',
    ownerUid: 'other_admin_uid',
    businessProfileId: 'bp_owned_1',
  };
  const bpOrder: MarketplaceOrder = {
    id: 'ord_bp_1',
    buyerUid: 'buyer_1',
    buyerName: 'Ama',
    buyerEmail: 'ama@example.com',
    storeId: 'store_bp_linked',
    storeName: 'Business Studio',
    storeOwnerUid: 'other_admin_uid',
    storeBusinessProfileId: 'bp_owned_1',
    items: [{ productId: 'p1', title: 'Studio Piece', priceCents: 20000, quantity: 1, imageUrl: '' }],
    subtotalCents: 20000,
    shippingCents: 0,
    totalCents: 20000,
    currency: 'GHS',
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    status: 'PENDING',
    shippingName: 'Ama',
    shippingPhone: '0240000000',
    shippingAddress: 'High St',
    shippingCity: 'Accra',
    note: '',
    createdAtMs: 3000,
    updatedAtMs: 3000,
  };

  const entries = resolveMarketplaceInboxEntries({
    currentUid: 'user_1',
    role: 'selling',
    filter: 'all',
    buyerOrders: [],
    sellerOrders: [bpOrder],
    threads: [],
    products: PRODUCTS,
    stores: [bpStore],
    knownUsers: [BASE_USER],
    ownedBusinessIds: ['bp_owned_1'],
  });

  assert.equal(entries.length, 1);
  assert.equal(entries[0].order?.id, 'ord_bp_1');
});

test('computeMarketplaceCouponDiscountCents and computeMarketplaceCheckoutTotalCents compute safe clamped discounts', () => {
  // No coupon or empty subtotal -> zero discount
  assert.equal(computeMarketplaceCouponDiscountCents(20000, null), 0);
  assert.equal(
    computeMarketplaceCouponDiscountCents(0, {
      type: 'PERCENTAGE',
      value: 10,
      discountCents: 500,
    }),
    0
  );

  // Uses authoritative server discountCents when provided, clamped to subtotal
  assert.equal(
    computeMarketplaceCouponDiscountCents(20000, {
      type: 'PERCENTAGE',
      value: 25,
      discountCents: 5000,
    }),
    5000
  );
  assert.equal(
    computeMarketplaceCouponDiscountCents(1000, {
      type: 'FIXED',
      value: 50,
      discountCents: 5000,
    }),
    1000
  );

  // Falls back cleanly when discountCents is omitted
  assert.equal(
    computeMarketplaceCouponDiscountCents(20000, {
      type: 'PERCENTAGE',
      value: 15,
    }),
    3000
  );
  assert.equal(
    computeMarketplaceCouponDiscountCents(20000, {
      type: 'FIXED',
      value: 25,
    }),
    2500
  );

  // Total calculation preserves shipping and never goes negative
  assert.equal(computeMarketplaceCheckoutTotalCents(20000, 1500, 5000), 16500);
  assert.equal(computeMarketplaceCheckoutTotalCents(20000, 0, 25000), 0);
  assert.equal(computeMarketplaceCheckoutTotalCents(20000, 1500, 20000), 1500);
});

test('selectHeroShowcaseProducts selects active, in-stock, featured products with unique images', () => {
  const sample: MarketplaceProduct[] = [
    {
      ...PRODUCTS[0],
      id: 'p_sold_out',
      imageUrl: 'https://cdn.example.com/soldout.jpg',
      stock: 0,
      featured: true,
      updatedAtMs: 5000,
    },
    {
      ...PRODUCTS[0],
      id: 'p_no_img',
      imageUrl: '',
      stock: 5,
      featured: true,
      updatedAtMs: 6000,
    },
    {
      ...PRODUCTS[0],
      id: 'p_regular',
      imageUrl: 'https://cdn.example.com/reg.jpg',
      stock: 4,
      featured: false,
      updatedAtMs: 7000,
    },
    {
      ...PRODUCTS[0],
      id: 'p_featured',
      imageUrl: 'https://cdn.example.com/feat.jpg',
      stock: 3,
      featured: true,
      updatedAtMs: 4000,
    },
    {
      ...PRODUCTS[0],
      id: 'p_dup_img',
      imageUrl: 'https://cdn.example.com/feat.jpg',
      stock: 3,
      featured: true,
      updatedAtMs: 8000,
    },
    {
      ...PRODUCTS[0],
      id: 'p_draft',
      status: 'DRAFT',
      imageUrl: 'https://cdn.example.com/draft.jpg',
      stock: 10,
      featured: true,
      updatedAtMs: 9000,
    },
  ];

  const picked = selectHeroShowcaseProducts(sample, {
    maxItems: 5,
    excludeIds: ['p_sold_out'],
  });
  assert.deepEqual(
    picked.map((p) => p.id),
    ['p_dup_img', 'p_regular']
  );
});

test('mergeMarketplaceOrders deduplicates matching paymentReference across distinct IDs and handles empty IDs safely', () => {
  const baseOrder: MarketplaceOrder = {
    id: 'fs_ord_1',
    buyerUid: 'buyer_1',
    buyerName: 'Ada',
    buyerEmail: 'ada@example.com',
    storeId: 'store_a',
    storeName: 'XTRA MARKET',
    storeOwnerUid: 'user_1',
    storeBusinessProfileId: 'bp_1',
    items: [{ productId: 'p1', title: 'Jerseys', priceCents: 15000, quantity: 1, imageUrl: '' }],
    subtotalCents: 15000,
    shippingCents: 500,
    totalCents: 15500,
    currency: 'GHS',
    paymentMethod: 'card',
    paymentStatus: 'pending',
    paymentReference: 'pay_ref_999',
    status: 'PENDING',
    shippingName: 'Ada',
    shippingPhone: '0240000000',
    shippingAddress: '10 Oxford St',
    shippingCity: 'Accra',
    note: '',
    createdAtMs: 1000,
    updatedAtMs: 1000,
  };

  const mergedByRef = mergeMarketplaceOrders(
    [
      {
        ...baseOrder,
        id: 'upstream_ord_777',
        paymentStatus: 'paid',
        status: 'CONFIRMED',
        updatedAtMs: 5000,
      },
    ],
    [baseOrder]
  );
  assert.equal(mergedByRef.length, 1);
  assert.equal(mergedByRef[0].id, 'upstream_ord_777');
  assert.equal(mergedByRef[0].paymentStatus, 'paid');
  assert.equal(mergedByRef[0].storeBusinessProfileId, 'bp_1');

  // Multiple orders with empty IDs but distinct timestamps stay separate rather than collapsing onto ""
  const emptyIdMerged = mergeMarketplaceOrders(
    [
      { ...baseOrder, id: '', paymentReference: '', createdAtMs: 2000 },
      { ...baseOrder, id: '', paymentReference: '', createdAtMs: 3000 },
    ],
    []
  );
  assert.equal(emptyIdMerged.length, 2);
});

test('buildSingleProductBuyNowBag builds a strict 1-product cart capped at stock and createCheckoutAttemptKey returns valid unique IDs', () => {
  const single = buildSingleProductBuyNowBag(PRODUCTS[0], 3);
  assert.equal(single.length, 1);
  assert.equal(single[0].productId, 'p1');
  assert.equal(single[0].quantity, 3);

  const clamped = buildSingleProductBuyNowBag(PRODUCTS[1], 99);
  assert.equal(clamped.length, 1);
  assert.equal(clamped[0].quantity, 3); // capped at max stock

  const outOfStock = buildSingleProductBuyNowBag({ ...PRODUCTS[0], stock: 0 }, 1);
  assert.deepEqual(outOfStock, []);

  const k1 = createCheckoutAttemptKey('ord');
  const k2 = createCheckoutAttemptKey('ord');
  assert.notEqual(k1, k2);
  assert.match(k1, /^ord_[a-zA-Z0-9_-]{6,64}$/);
  assert.match(k2, /^ord_[a-zA-Z0-9_-]{6,64}$/);
});

test('buyer order cancel and delete helpers enforce status rules and update lists cleanly', () => {
  const makeOrder = (id: string, status: MarketplaceOrder['status']): MarketplaceOrder => ({
    id,
    buyerUid: 'buyer_1',
    buyerName: 'Ada',
    buyerEmail: 'ada@example.com',
    storeId: 'store_a',
    storeName: 'Atelier',
    storeOwnerUid: 'seller_1',
    items: [{ productId: 'p1', title: 'Watch', priceCents: 1000, quantity: 1, imageUrl: '' }],
    subtotalCents: 1000,
    shippingCents: 0,
    totalCents: 1000,
    currency: 'USD',
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    status,
    shippingName: 'Ada',
    shippingPhone: '0240000000',
    shippingAddress: '10 Main St',
    shippingCity: 'Accra',
    note: '',
    createdAtMs: 1000,
    updatedAtMs: 1000,
  });

  assert.equal(canBuyerCancelOrder(makeOrder('o1', 'PENDING')), true);
  assert.equal(canBuyerCancelOrder(makeOrder('o2', 'CONFIRMED')), true);
  assert.equal(canBuyerCancelOrder(makeOrder('o3', 'SHIPPED')), false);
  assert.equal(canBuyerCancelOrder(makeOrder('o4', 'DELIVERED')), false);
  assert.equal(canBuyerCancelOrder(makeOrder('o5', 'CANCELLED')), false);

  // Only cancelled, refunded, or delivered orders may be deleted by buyers
  assert.equal(canBuyerDeleteOrder(makeOrder('o1', 'PENDING')), false);
  assert.equal(canBuyerDeleteOrder(makeOrder('o2', 'CONFIRMED')), false);
  assert.equal(canBuyerDeleteOrder(makeOrder('o3', 'SHIPPED')), false);
  assert.equal(canBuyerDeleteOrder(makeOrder('o4', 'DELIVERED')), true);
  assert.equal(canBuyerDeleteOrder(makeOrder('o5', 'CANCELLED')), true);
  assert.equal(canBuyerDeleteOrder(makeOrder('o6', 'REFUNDED')), true);
  assert.equal(
    canBuyerDeleteOrder({
      ...makeOrder('o7', 'CONFIRMED'),
      paymentStatus: 'refunded',
    }),
    true
  );

  // Paid online CONFIRMED order hides Delete order while keeping Request refund
  const paidConfirmedOnline: MarketplaceOrder = {
    ...makeOrder('o8', 'CONFIRMED'),
    paymentMethod: 'card',
    paymentStatus: 'paid',
    paymentProvider: 'loomapay',
  };
  assert.equal(canBuyerDeleteOrder(paidConfirmedOnline), false);
  assert.equal(isPaidOnlineOrderRequiringRefund(paidConfirmedOnline), true);

  // Error sanitizer blocks raw SQL, query params, and Firebase UID leaks
  assert.equal(
    sanitizeBuyerOrderErrorMessage(
      'Failed query: delete from "orders" where ("orders"."id" = $1 and "orders"."buyer_firebase_uid" = $2)\nparams: ord_1,uid_secret_123'
    ),
    "Couldn't delete this order"
  );
  assert.equal(
    sanitizeBuyerOrderErrorMessage(
      'update or delete on table "orders" violates foreign key constraint "financial_ledger_entries_order_id_fkey"'
    ),
    "Couldn't delete this order"
  );
  assert.equal(
    sanitizeBuyerOrderErrorMessage(
      'Only cancelled, refunded, or delivered orders can be deleted.'
    ),
    'Only cancelled, refunded, or delivered orders can be deleted.'
  );

  const orders = [makeOrder('o1', 'PENDING'), makeOrder('o2', 'SHIPPED')];
  const cancelled = applyBuyerOrderCancelled(orders, 'o1', 9000);
  assert.equal(cancelled[0].status, 'CANCELLED');
  assert.equal(cancelled[0].updatedAtMs, 9000);
  assert.equal(cancelled[1].status, 'SHIPPED');

  const removed = removeMarketplaceOrderById(cancelled, 'o1');
  assert.deepEqual(
    removed.map((o) => o.id),
    ['o2']
  );

  const filtered = filterVisibleBuyerOrders(
    [makeOrder('o1', 'PENDING'), makeOrder('o2', 'CONFIRMED'), makeOrder('o3', 'DELIVERED')],
    { cancelledOrderIds: ['o2'], deletedOrderIds: ['o3'] }
  );
  assert.equal(filtered.length, 2);
  assert.equal(filtered[1].status, 'CANCELLED');
});

test('Google Maps pure helpers extract place components, detect quota errors, and build storefront map queries', () => {
  const parsed = extractAddressComponentsFromPlace({
    formattedAddress: '14 Independence Ave, Accra, Ghana',
    location: { lat: () => 5.556, lng: () => -0.196 },
    addressComponents: [
      { longText: '14', shortText: '14', types: ['street_number'] },
      { longText: 'Independence Ave', shortText: 'Independence Ave', types: ['route'] },
      { longText: 'Accra', shortText: 'Accra', types: ['locality'] },
      { longText: 'Greater Accra Region', shortText: 'Greater Accra', types: ['administrative_area_level_1'] },
      { longText: 'GA-183', shortText: 'GA-183', types: ['postal_code'] },
      { longText: 'Ghana', shortText: 'GH', types: ['country'] },
    ],
  });
  assert.equal(parsed.streetAddress, '14 Independence Ave');
  assert.equal(parsed.city, 'Accra');
  assert.equal(parsed.state, 'Greater Accra Region');
  assert.equal(parsed.postalCode, 'GA-183');
  assert.equal(parsed.countryCode, 'GH');
  assert.equal(parsed.countryName, 'Ghana');
  assert.equal(parsed.lat, 5.556);
  assert.equal(parsed.lng, -0.196);

  assert.equal(isGoogleMapsQuotaError({ status: 429 }), true);
  assert.equal(isGoogleMapsQuotaError(new Error('RESOURCE_EXHAUSTED quota reached')), true);
  assert.equal(isGoogleMapsQuotaError(new Error('ZERO_RESULTS')), false);
  assert.equal(isGoogleMapsQuotaError(null), false);

  assert.deepEqual(
    buildStorefrontMapSearchQuery({ location: 'Accra', country: 'Ghana', countryCode: 'GH' }),
    { query: 'Accra, Ghana', cacheKey: 'accra, ghana' }
  );
  assert.equal(buildStorefrontMapSearchQuery({ location: 'Global Atelier' }), null);
  assert.equal(buildStorefrontMapSearchQuery({}), null);

  assert.match(
    buildGoogleMapsPlaceUrl({ query: 'Accra, Ghana' }),
    /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/
  );

  const summaries = buildStorefrontMapSummaries(
    [
      { ...STORE_A, location: 'Accra', countryCode: 'GH', publishStatus: 'PUBLISHED' },
      { ...STORE_B, id: 'draft_store', location: 'Accra', publishStatus: 'DRAFT' },
    ],
    PRODUCTS
  );
  assert.equal(summaries.length, 1);
  assert.equal(summaries[0].store.id, STORE_A.id);
});

test('addProductToMarketplaceBag and bag quantity helpers track added products, clamp stock, switch stores, and compute quantity maps', () => {
  // Adding first product
  const first = addProductToMarketplaceBag([], PRODUCTS[0], 2);
  assert.equal(first.switchedStore, false);
  assert.equal(first.items.length, 1);
  assert.equal(first.items[0].productId, 'p1');
  assert.equal(first.items[0].quantity, 2);
  assert.equal(getProductBagQuantity(first.items, 'p1'), 2);
  assert.equal(getProductBagQuantity(first.items, 'p2'), 0);

  // Adding same product increments quantity and clamps to stock (stock = 8)
  const incremented = addProductToMarketplaceBag(first.items, PRODUCTS[0], 10);
  assert.equal(incremented.switchedStore, false);
  assert.equal(incremented.items.length, 1);
  assert.equal(incremented.items[0].quantity, 8);
  assert.deepEqual(getBagQuantityMap(incremented.items), { p1: 8 });

  // Variants on same product keep separate bag lines while summing total product bag quantity
  const variantAdd = addProductToMarketplaceBag(incremented.items, PRODUCTS[0], 1, {
    variantId: 'var_xl',
    variantLabel: 'XL',
  });
  assert.equal(variantAdd.switchedStore, false);
  assert.equal(variantAdd.items.length, 2);
  assert.equal(getProductBagQuantity(variantAdd.items, 'p1'), 9);
  assert.deepEqual(getBagQuantityMap(variantAdd.items), { p1: 9 });

  // Adding out-of-stock product makes no change
  const soldOut = addProductToMarketplaceBag(
    variantAdd.items,
    { ...PRODUCTS[0], stock: 0 },
    1
  );
  assert.equal(soldOut.items.length, 2);

  // Adding product from a different store switches bag to that store
  const switched = addProductToMarketplaceBag(variantAdd.items, PRODUCTS[1], 1);
  assert.equal(switched.switchedStore, true);
  assert.equal(switched.items.length, 1);
  assert.equal(switched.items[0].productId, 'p2');
  assert.deepEqual(getBagQuantityMap(switched.items), { p2: 1 });

  // Storage key and safe Node-env read/write
  assert.equal(getMarketplaceBagStorageKey('uid_42'), 'looma_marketplace_bag_v2_uid_42');
  assert.equal(getMarketplaceBagStorageKey(''), 'looma_marketplace_bag_v2_guest');
  assert.deepEqual(readMarketplaceBag('uid_42'), []);
  writeMarketplaceBag('uid_42', switched.items);
});

test('Seller Studio default mother categories stay 1-to-1 synced with Marketplace 24 categories and protect mother categories only', () => {
  assert.equal(ALL_MARKETPLACE_CATEGORIES.length, 24);
  assert.equal(DEFAULT_MARKETPLACE_MOTHER_CATEGORIES.length, 24);

  assert.deepEqual(
    DEFAULT_MARKETPLACE_MOTHER_CATEGORIES.map((c) => c.name),
    ALL_MARKETPLACE_CATEGORIES.map((c) => c.name)
  );

  // Every slug is unique, non-empty, and matches slugifyCategoryName(name)
  const slugs = new Set<string>();
  for (const cat of DEFAULT_MARKETPLACE_MOTHER_CATEGORIES) {
    assert.ok(cat.slug.length > 0);
    assert.equal(cat.slug, slugifyCategoryName(cat.name));
    assert.equal(slugs.has(cat.slug), false, `Duplicate slug: ${cat.slug}`);
    slugs.add(cat.slug);
  }

  // Protection check: default mother categories are protected; seller subcategories and custom categories are not
  assert.equal(
    isDefaultMotherCategory({ slug: 'apparel', parentId: null, isSystemDefault: true }),
    true
  );
  assert.equal(
    isDefaultMotherCategory({ slug: 'mens-clothing-shoes', parentId: null, isSystemDefault: false }),
    true
  );
  assert.equal(
    isDefaultMotherCategory({ slug: 'apparel', parentId: 'mother_1', isSystemDefault: false }),
    false
  );
  assert.equal(
    isDefaultMotherCategory({ slug: 'baseball-caps', parentId: 'mother_1', isSystemDefault: false }),
    false
  );
  assert.equal(
    isDefaultMotherCategory({ slug: 'cap', parentId: null, isSystemDefault: false }),
    false
  );
});



