export type StorePublishStatus = 'DRAFT' | 'PUBLISHED' | 'SUSPENDED';
export type ProductStatus = 'ACTIVE' | 'DRAFT' | 'ARCHIVED';
export type ProductCondition = 'New' | 'Used - Like New' | 'Used - Good' | 'Used - Fair';
export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUNDED';
export type PaymentMethod = 'card' | 'cod' | 'wallet';
export type PaymentStatus = 'pending' | 'paid' | 'refunded';
export type PaymentProviderId = 'stripe' | 'paystack' | 'flutterwave' | 'loomapay';

export interface CheckoutPaymentProviderOption {
  provider: PaymentProviderId;
  name: string;
  publishableKey: string | null;
  iconUrl?: string | null;
  logoUrl?: string | null;
  livemode: boolean;
}

export interface StoreCodPolicy {
  enabled: boolean;
  walletEnabled: boolean;
  maxOrderCents: number;
  maxPendingPerBuyer: number;
  allowedCountries: string[];
  expiryHours: number;
  requireConfirmation: boolean;
}

export interface CheckoutPaymentConfig {
  activeProvider: PaymentProviderId | null;
  publishableKey: string | null;
  iconUrl?: string | null;
  logoUrl?: string | null;
  livemode: boolean;
  activeProviders: CheckoutPaymentProviderOption[];
  currency: string;
  codPolicy?: StoreCodPolicy;
}

export interface PendingPaymentVerification {
  reference: string;
  storeId: string;
  storeName?: string;
  queryParams?: Record<string, string>;
  lastError?: string;
  failedAtMs?: number;
  attempts?: number;
}

export interface ProductVariant {
  id: string;
  size: string;
  color: string;
  stock: number;
  price: number | null;
  priceCents: number | null;
  sku: string;
}

export interface MarketplaceStore {
  id: string;
  slug: string;
  name: string;
  legalName?: string;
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
  address?: string;
  email?: string;
  phone?: string;
  taxId?: string;
  supportEmail?: string;
  supportPhone?: string;
  refundPolicy?: string;
  verified: boolean;
  featured: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface MarketplaceProduct {
  id: string;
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
  trackQuantity?: boolean;
  status: ProductStatus;
  featured: boolean;
  tag?: string;
  sku?: string;
  planPeriod?: 'monthly' | 'yearly' | 'lifetime' | string;
  variants?: ProductVariant[];
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CartItem {
  productId: string;
  variantId?: string;
  variantLabel?: string;
  sku?: string;
  planPeriod?: 'monthly' | 'yearly' | 'lifetime' | string;
  storeId: string;
  storeName: string;
  title: string;
  priceCents: number;
  currency: string;
  imageUrl: string;
  quantity: number;
  maxStock: number;
}

export interface OrderLineItem {
  productId: string;
  title: string;
  priceCents: number;
  quantity: number;
  imageUrl: string;
  sku?: string;
  planPeriod?: 'monthly' | 'yearly' | 'lifetime' | string;
}

export type MarketplaceInboxRole = 'selling' | 'buying';
export type MarketplaceInboxFilter =
  | 'all'
  | 'pending_payment'
  | 'paid'
  | 'to_be_shipped';

export interface MarketplaceOrder {
  id: string;
  buyerUid: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone?: string;
  storeId: string;
  storeName: string;
  storeLegalName?: string;
  storeAddress?: string;
  storeEmail?: string;
  storePhone?: string;
  storeTaxId?: string;
  storeLogoUrl?: string;
  storeOwnerUid?: string;
  storeBusinessProfileId?: string;
  items: OrderLineItem[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  currency: string;
  paymentMethod: PaymentMethod;
  paymentChannel?: 'card' | 'mobile_money' | 'cod' | 'wallet' | string;
  paymentLast4?: string;
  paymentBrand?: string;
  paymentStatus: PaymentStatus;
  paymentProvider?: PaymentProviderId | string;
  paymentReference?: string;
  providerTransactionId?: string;
  status: OrderStatus;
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
  timeZone?: string;
  note: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CommerceProxyStatus {
  configured: boolean;
  upstreamConfigured: boolean;
  ssoConfigured?: boolean;
  adminDashboardUrl: string | null;
}

export interface UpstreamAdminStats {
  role?: string;
  totalRevenue: number;
  totalOrders: number;
  avgOrderValue: number;
  pendingOrders: number;
  productCount: number;
  lowStockProducts?: Array<{ id: string; name: string; stock: number }>;
  recentOrders?: Array<Record<string, unknown>>;
}
