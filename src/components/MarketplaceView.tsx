import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  Baby,
  Bell,
  Bookmark,
  BookOpen,
  Briefcase,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  ExternalLink,
  Gamepad2,
  Gem,
  Home,
  Inbox,
  Landmark,
  Laptop,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  Minus,
  MoreHorizontal,
  Music,
  Package,
  Palette,
  PawPrint,
  Plus,
  Receipt,
  Refrigerator,
  Search,
  Share2,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Trees,
  Trophy,
  User,
  UserCheck,
  UserPlus,
  Users,
  Watch,
  Wrench,
  X,
} from 'lucide-react';
import marketplaceHeroImg from '../assets/images/marketplace_editorial_hero_1796004330191.jpg';
import { ProgressiveImage } from './ProgressiveImage';
import { ProductGridSkeletonRow } from './SkeletonScreens';
import { computePaginationSlice } from '../utils/performanceLogic';
import { prefetchImageAsset, prefetchRouteTarget } from '../utils/routePrefetch';
import type { BusinessProfile } from '../types/business';
import type { ChatThread, UserProfile } from '../types/social';
import type {
  CartItem,
  CheckoutPaymentConfig,
  CommerceProxyStatus,
  MarketplaceInboxFilter,
  MarketplaceInboxRole,
  MarketplaceOrder,
  MarketplaceProduct,
  MarketplaceStore,
  OrderStatus,
  PaymentMethod,
  PaymentProviderId,
  PaymentStatus,
  PendingPaymentVerification,
} from '../types/marketplace';
import {
  cancelMarketplaceOrderBuyer,
  cancelUpstreamMarketplaceOrder,
  createMarketplaceOrderRecord,
  createUpstreamOfflineOrder,
  deleteMarketplaceOrderBuyer,
  deleteMarketplaceProductRecord,
  deleteUpstreamMarketplaceOrder,
  fetchCommerceProxyStatus,
  fetchStoreCheckoutConfig,
  fetchUpstreamBuyerOrders,
  fetchUpstreamMarketplaceCatalog,
  fetchUpstreamSellerOrders,
  submitUpstreamProxyCheckout,
  subscribeActiveMarketplaceProducts,
  subscribeBuyerMarketplaceOrders,
  subscribePublishedMarketplaceStores,
  subscribeSellerMarketplaceOrders,
  updateSellerMarketplaceOrderStatus,
  updateUpstreamOrderStatus,
  validateUpstreamCoupon,
  verifyUpstreamProxyPayment,
  type ValidatedCommerceCoupon,
} from '../services/commerce';
import { formatCurrencyCents } from '../services/marketplaceCatalogAssets';
import { COUNTRY_OPTIONS, resolveCountryOption } from '../utils/countries';
import {
  ALL_MARKETPLACE_CATEGORIES,
  MARKETPLACE_INBOX_FILTERS,
  RADIUS_OPTIONS_KM,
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
  getSuggestedStorefronts,
  isPaidOnlineOrderRequiringRefund,
  mergeMarketplaceOrders,
  mergeMarketplaceProducts,
  mergeMarketplaceStores,
  readLocalPreviewOrders,
  removeMarketplaceOrderById,
  removeRecentSearch,
  resolveListingImages,
  resolveMarketplaceInboxEntries,
  resolveSellerSummary,
  sanitizeBuyerOrderErrorMessage,
  saveLocalPreviewOrder,
  selectHeroShowcaseProducts,
  toggleStringListItem,
  upsertRecentSearch,
  writeLocalPreviewOrders,
  type CategoryIconKey,
  type ResolvedMarketplaceSeller,
  type TrackedMarketplaceThreadHint,
} from '../utils/marketplaceLogic';
import {
  clearPendingVerification,
  enrichOrderWithStore,
  loadPendingVerification,
  savePendingVerification,
  shouldFallbackToLegacyFirestoreStore,
} from '../utils/paymentHardeningLogic';
import {
  MarketplaceCheckoutView,
  type ConfirmedCheckoutOrderSummary,
} from './MarketplaceCheckoutView';
import { OrderReceiptModal } from './OrderReceiptModal';
import {
  LoomaMapsProvider,
  MarketplaceMapExplorer,
  PlacesAddressAutocompleteInput,
} from './MarketplaceMaps';
import { VerifiedBadge } from './VerifiedBadge';

interface MarketplaceViewProps {
  profile: UserProfile;
  knownUsers: UserProfile[];
  followedUserIds: string[];
  threads?: ChatThread[];
  accountEmail: string | null;
  isAuthorized?: boolean;
  isFirebaseBacked: boolean;
  initialStoreSlug?: string | null;
  initialView?: MarketplaceSubView | null;
  initialCatalogMode?: 'grid' | 'map';
  marketplaceEnabled?: boolean;
  onMessageSeller: (
    sellerUid: string,
    initialMessage?: string,
    listingContext?: {
      id: string;
      title: string;
      priceFormatted: string;
      storeName?: string;
      storeSlug?: string;
    }
  ) => Promise<void> | void;
  allBusinesses?: BusinessProfile[];
  onMessageBusiness?: (
    businessProfile: BusinessProfile,
    initialMessage?: string,
    listingContext?: {
      id: string;
      title: string;
      priceFormatted: string;
      imageUrl?: string;
      priceCents?: number;
      currency?: string;
      storeSlug?: string;
    }
  ) => Promise<void> | void;
  onToggleFollowSeller: (sellerUid: string) => Promise<void> | void;
  onOpenInbox?: () => void;
  onOpenChatThread?: (threadId?: string) => void;
  onOpenSellerProfile: (sellerUid: string) => void;
  onOpenBusinessProfile?: (slug: string, tab?: 'posts' | 'shop' | 'team') => void;
  onOpenProductDetail?: (productId: string) => void;
  onRequireAuth?: () => void;
  canUseBusinessSellerTools?: boolean;
  manageableBusinessIds?: string[];
}

const PENDING_COMMERCE_CHECKOUT_KEY = 'looma_pending_commerce_checkout_v1';

type MarketplaceSubView =
  | 'home'
  | 'inbox'
  | 'categories'
  | 'search'
  | 'detail'
  | 'seller'
  | 'account'
  | 'orders'
  | 'checkout';

function CategoryIcon({
  iconKey,
  className = 'w-5 h-5',
}: {
  iconKey: CategoryIconKey;
  className?: string;
}) {
  switch (iconKey) {
    case 'car':
      return <Car className={className} aria-hidden="true" />;
    case 'home':
      return <Home className={className} aria-hidden="true" />;
    case 'women':
      return <ShoppingBag className={className} aria-hidden="true" />;
    case 'men':
      return <Shirt className={className} aria-hidden="true" />;
    case 'furniture':
      return <Armchair className={className} aria-hidden="true" />;
    case 'electronics':
      return <Laptop className={className} aria-hidden="true" />;
    case 'watch':
      return <Watch className={className} aria-hidden="true" />;
    case 'bag':
      return <Briefcase className={className} aria-hidden="true" />;
    case 'ceramics':
      return <Coffee className={className} aria-hidden="true" />;
    case 'antiques':
      return <Landmark className={className} aria-hidden="true" />;
    case 'appliances':
      return <Refrigerator className={className} aria-hidden="true" />;
    case 'arts':
      return <Palette className={className} aria-hidden="true" />;
    case 'autoparts':
      return <Wrench className={className} aria-hidden="true" />;
    case 'baby':
      return <Baby className={className} aria-hidden="true" />;
    case 'books':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'digital':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'beauty':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'garden':
      return <Trees className={className} aria-hidden="true" />;
    case 'jewelry':
      return <Gem className={className} aria-hidden="true" />;
    case 'music':
      return <Music className={className} aria-hidden="true" />;
    case 'pet':
      return <PawPrint className={className} aria-hidden="true" />;
    case 'sports':
      return <Trophy className={className} aria-hidden="true" />;
    case 'toys':
      return <Gamepad2 className={className} aria-hidden="true" />;
    default:
      return <Tag className={className} aria-hidden="true" />;
  }
}

function AvatarFallback({
  src,
  name,
  sizeClass = 'w-11 h-11',
  textClass = 'text-sm',
  ringClass = '',
}: {
  src?: string;
  name: string;
  sizeClass?: string;
  textClass?: string;
  ringClass?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);

  const initials = (name || 'M')
    .trim()
    .split(/\s+/)
    .map((p) => p[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-full object-cover bg-slate-200 dark:bg-slate-800 shrink-0 ${ringClass}`}
      />
    );
  }
  return (
    <div
      className={`${sizeClass} rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold flex items-center justify-center shrink-0 ${textClass} ${ringClass}`}
    >
      {initials || 'M'}
    </div>
  );
}

const MARKETPLACE_PAGE_SIZE = 12;

function ProductSquareTile({
  product,
  onSelect,
  onQuickAdd,
  bagQuantity = 0,
  isSaved = false,
  onToggleSave,
  priority = false,
}: {
  product: MarketplaceProduct;
  onSelect: (prod: MarketplaceProduct) => void;
  onQuickAdd?: (prod: MarketplaceProduct) => void;
  bagQuantity?: number;
  isSaved?: boolean;
  onToggleSave?: (prod: MarketplaceProduct) => void;
  priority?: boolean;
}) {
  const formattedPrice = formatCurrencyCents(product.priceCents, product.currency);
  const hasCompareAt =
    typeof product.compareAtPriceCents === 'number' &&
    product.compareAtPriceCents > product.priceCents;

  const handlePrefetchProduct = () => {
    prefetchRouteTarget('product-detail');
    if (product.imageUrl) {
      prefetchImageAsset(product.imageUrl);
    }
  };

  const tileFallback = (
    <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center bg-gradient-to-br from-slate-100 to-slate-200/70 dark:from-slate-900 dark:to-slate-800/80">
      <ShoppingBag
        className="w-7 h-7 text-slate-400 dark:text-slate-500"
        aria-hidden="true"
      />
      <span className="text-xs font-medium text-slate-500 dark:text-slate-400 line-clamp-2">
        {product.title}
      </span>
    </div>
  );

  return (
    <article
      data-testid="marketplace-product-tile"
      onMouseEnter={handlePrefetchProduct}
      onFocus={handlePrefetchProduct}
      className="group flex flex-col transition-transform duration-200 ease-out hover:-translate-y-0.5"
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800/80">
        <button
          type="button"
          onClick={() => onSelect(product)}
          aria-label={`View ${product.title}`}
          className="w-full h-full block text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
        >
          <ProgressiveImage
            src={product.imageUrl || ''}
            alt={product.title}
            priority={priority}
            fallback={tileFallback}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            containerClassName="relative w-full h-full overflow-hidden bg-slate-100 dark:bg-slate-900"
          />
          {product.stock === 0 && (
            <div className="absolute inset-0 bg-slate-950/55 flex items-center justify-center">
              <span className="text-xs font-semibold text-white tracking-wide">
                Sold out
              </span>
            </div>
          )}
        </button>

        {bagQuantity > 0 && (
          <div
            data-testid="product-in-bag-badge"
            className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg bg-emerald-600/95 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm backdrop-blur-sm"
          >
            <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>{bagQuantity > 1 ? `In bag · ${bagQuantity}` : 'In bag'}</span>
          </div>
        )}

        {onToggleSave && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(product);
            }}
            aria-label={isSaved ? `Remove ${product.title} from saved` : `Save ${product.title}`}
            className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer backdrop-blur-sm ${
              isSaved
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 opacity-100 shadow-xs'
                : 'bg-white/90 dark:bg-slate-950/85 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-900 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 shadow-xs'
            }`}
          >
            <Bookmark
              className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
          </button>
        )}

        {onQuickAdd && product.stock > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickAdd(product);
            }}
            aria-label={
              bagQuantity > 0
                ? `${product.title} is in bag (${bagQuantity}). Add one more`
                : `Quick add ${product.title} to bag`
            }
            className={`absolute bottom-2.5 left-2.5 right-2.5 min-h-[38px] px-3 rounded-lg text-xs font-semibold backdrop-blur-sm flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer shadow-sm ${
              bagQuantity > 0
                ? 'bg-emerald-600/95 hover:bg-emerald-700 text-white opacity-100 translate-y-0'
                : 'bg-slate-950/90 hover:bg-slate-950 dark:bg-white/95 dark:hover:bg-white text-white dark:text-slate-950 opacity-95 sm:opacity-0 sm:translate-y-1 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 focus-visible:opacity-100 focus-visible:translate-y-0'
            }`}
          >
            {bagQuantity > 0 ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>In bag ({bagQuantity}) · Add +1</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Add to bag</span>
              </>
            )}
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => onSelect(product)}
        className="mt-3 text-left space-y-1 focus:outline-none cursor-pointer"
      >
        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
          <span>{product.storeName}</span>
          {product.category && (
            <>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{product.category}</span>
            </>
          )}
        </p>
        <h3 className="text-[15px] font-semibold text-slate-900 dark:text-white leading-snug truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
          {product.title}
        </h3>
        <div className="pt-0.5 flex items-baseline gap-2 tabular-nums">
          <span className="text-[15px] font-bold text-slate-900 dark:text-white">
            {formattedPrice}
          </span>
          {hasCompareAt && (
            <span className="text-xs text-slate-400 dark:text-slate-500 line-through">
              {formatCurrencyCents(product.compareAtPriceCents as number, product.currency)}
            </span>
          )}
          {product.stock > 0 && product.stock <= 5 && (
            <span className="ml-auto text-[11px] font-medium text-amber-700 dark:text-amber-400">
              {product.stock} left
            </span>
          )}
        </div>
      </button>
    </article>
  );
}

function GalleryGrid({
  images,
  title,
  onOpenLightbox,
}: {
  images: string[];
  title: string;
  onOpenLightbox: (index: number) => void;
}) {
  if (images.length === 0) {
    return (
      <div className="aspect-[4/3] w-full rounded-xl bg-slate-100 dark:bg-slate-900 flex flex-col items-center justify-center gap-2">
        <ShoppingBag className="w-10 h-10 text-slate-400" aria-hidden="true" />
        <span className="text-xs text-slate-500">{title}</span>
      </div>
    );
  }

  if (images.length === 1) {
    return (
      <button
        type="button"
        onClick={() => onOpenLightbox(0)}
        className="w-full aspect-square sm:aspect-[4/3] overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-900 cursor-pointer block"
      >
        <img
          src={images[0]}
          alt={title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover hover:scale-[1.01] transition-transform duration-300"
        />
      </button>
    );
  }

  if (images.length === 2) {
    return (
      <div className="grid grid-cols-2 gap-1 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-900">
        {images.map((src, idx) => (
          <button
            key={`${src}_${idx}`}
            type="button"
            onClick={() => onOpenLightbox(idx)}
            className="aspect-square overflow-hidden cursor-pointer block"
          >
            <img
              src={src}
              alt={`${title} view ${idx + 1}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </button>
        ))}
      </div>
    );
  }

  const topTwo = images.slice(0, 2);
  const bottomRow = images.slice(2, 5);
  const overflowCount = images.length > 5 ? images.length - 5 : 0;

  return (
    <div className="space-y-1 rounded-xl overflow-hidden">
      <div className="grid grid-cols-2 gap-1">
        {topTwo.map((src, idx) => (
          <button
            key={`${src}_${idx}`}
            type="button"
            onClick={() => onOpenLightbox(idx)}
            className="aspect-square overflow-hidden bg-slate-100 dark:bg-slate-900 cursor-pointer block"
          >
            <img
              src={src}
              alt={`${title} view ${idx + 1}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </button>
        ))}
      </div>
      <div
        className={`grid gap-1 ${
          bottomRow.length === 1
            ? 'grid-cols-1'
            : bottomRow.length === 2
              ? 'grid-cols-2'
              : 'grid-cols-3'
        }`}
      >
        {bottomRow.map((src, idx) => {
          const isLastWithOverflow =
            idx === bottomRow.length - 1 && overflowCount > 0;
          return (
            <button
              key={`${src}_${idx + 2}`}
              type="button"
              onClick={() => onOpenLightbox(idx + 2)}
              className="relative aspect-square overflow-hidden bg-slate-100 dark:bg-slate-900 cursor-pointer block"
            >
              <img
                src={src}
                alt={`${title} view ${idx + 3}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              {isLastWithOverflow && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <span className="text-lg font-bold text-white tabular-nums">
                    +{overflowCount}
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LocationRadiusMapCard({
  locationLabel,
  radiusKm,
}: {
  locationLabel: string;
  radiusKm: number;
}) {
  return (
    <div className="relative h-28 w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#e6efe2] dark:bg-slate-900">
      <svg
        viewBox="0 0 400 120"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-75 dark:opacity-25"
        aria-hidden="true"
      >
        <path
          d="M-10 90 Q 95 65, 195 72 T 410 35"
          fill="none"
          stroke="#ffffff"
          strokeWidth="6"
        />
        <path
          d="M110 -10 Q 155 55, 225 130"
          fill="none"
          stroke="#ffffff"
          strokeWidth="4"
        />
        <path
          d="M270 -10 Q 305 60, 340 130"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3"
        />
        <path
          d="M0 30 Q 140 18, 280 55 T 405 95"
          fill="none"
          stroke="#cbd5c0"
          strokeWidth="2"
        />
      </svg>
      <div className="relative z-10 h-full w-full flex items-center justify-center">
        <div className="w-20 h-20 rounded-full bg-slate-500/20 dark:bg-blue-400/20 border-2 border-slate-600/40 dark:border-blue-400/50 flex flex-col items-center justify-center px-2 text-center">
          <span className="text-xs font-semibold text-slate-900 dark:text-white leading-tight line-clamp-2">
            {locationLabel || 'Local area'}
          </span>
        </div>
      </div>
      <span className="absolute bottom-2 right-2.5 text-[11px] font-medium text-slate-600 dark:text-slate-400 tabular-nums">
        ~{radiusKm} km radius
      </span>
    </div>
  );
}

function QuickMessageCard({
  sellerName,
  isSelf,
  isAuthorized = true,
  onRequireAuth,
  onSend,
  onOpenInbox,
}: {
  sellerName: string;
  isSelf: boolean;
  isAuthorized?: boolean;
  onRequireAuth?: () => void;
  onSend: (message: string) => Promise<void>;
  onOpenInbox: () => void;
}) {
  const [draft, setDraft] = useState('Is this still available? 😊');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isSelf) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-4">
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Your marketplace listing
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Buyers can message you directly from this card. Manage stock or mark as sold below.
        </p>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAuthorized) {
      onRequireAuth?.();
      return;
    }
    if (!draft.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      await onSend(draft.trim());
      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : `Unable to send message to ${sellerName}.`
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs space-y-3"
    >
      <div className="flex items-center gap-2">
        <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
        </span>
        <span className="text-sm font-bold text-slate-900 dark:text-white">
          Send seller a message
        </span>
      </div>

      <input
        type="text"
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          if (sent) setSent(false);
        }}
        placeholder="Is this still available?"
        className="w-full min-h-[42px] px-4 rounded-full bg-slate-100 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
      />

      {error && (
        <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      {sent ? (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2">
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            Sent to {sellerName}
          </span>
          <button
            type="button"
            onClick={onOpenInbox}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
          >
            View in Inbox
          </button>
        </div>
      ) : (
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          className="w-full min-h-[42px] rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          {sending ? 'Sending...' : 'Send'}
        </button>
      )}
    </form>
  );
}

export function MarketplaceView({
  profile,
  knownUsers,
  followedUserIds,
  threads = [],
  accountEmail,
  isAuthorized = true,
  isFirebaseBacked,
  initialStoreSlug = null,
  initialView = null,
  initialCatalogMode = 'grid',
  marketplaceEnabled = true,
  onMessageSeller,
  allBusinesses = [],
  onMessageBusiness,
  onToggleFollowSeller,
  onOpenInbox,
  onOpenChatThread,
  onOpenSellerProfile,
  onOpenBusinessProfile,
  onOpenProductDetail,
  onRequireAuth,
  canUseBusinessSellerTools = false,
  manageableBusinessIds = [],
}: MarketplaceViewProps) {
  const uidKey = profile.uid || 'guest';
  const bagStorageKey = `looma_marketplace_bag_v2_${uidKey}`;
  const prefsStorageKey = `looma_marketplace_prefs_v2_${uidKey}`;
  const inboxHintsStorageKey = `looma_marketplace_inbox_hints_v1_${uidKey}`;
  const cancelledOrdersStorageKey = `looma_marketplace_cancelled_orders_v1_${uidKey}`;
  const deletedOrdersStorageKey = `looma_marketplace_deleted_orders_v1_${uidKey}`;

  const [subView, setSubView] = useState<MarketplaceSubView>(initialView || 'home');
  const [viewHistory, setViewHistory] = useState<MarketplaceSubView[]>([]);
  const [catalogViewMode, setCatalogViewMode] = useState<'grid' | 'map'>(initialCatalogMode);

  const [proxyStatus, setProxyStatus] = useState<CommerceProxyStatus | null>(null);
  const [upstreamStores, setUpstreamStores] = useState<MarketplaceStore[]>([]);
  const [firestoreStores, setFirestoreStores] = useState<MarketplaceStore[]>([]);
  const [upstreamProducts, setUpstreamProducts] = useState<MarketplaceProduct[]>([]);
  const [firestoreProducts, setFirestoreProducts] = useState<MarketplaceProduct[]>([]);
  const [upstreamOrders, setUpstreamOrders] = useState<MarketplaceOrder[]>([]);
  const [upstreamSellerOrders, setUpstreamSellerOrders] = useState<MarketplaceOrder[]>([]);
  const [firestoreOrders, setFirestoreOrders] = useState<MarketplaceOrder[]>([]);
  const [localPreviewOrders, setLocalPreviewOrders] = useState<MarketplaceOrder[]>(() =>
    readLocalPreviewOrders(profile.uid)
  );
  const [sellerOrders, setSellerOrders] = useState<MarketplaceOrder[]>([]);
  const [persistedCancelledOrderIds, setPersistedCancelledOrderIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(cancelledOrdersStorageKey);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });
  const [persistedDeletedOrderIds, setPersistedDeletedOrderIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(deletedOrdersStorageKey);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });
  const [pendingOrderAction, setPendingOrderAction] = useState<{
    type: 'cancel' | 'delete';
    order: MarketplaceOrder;
  } | null>(null);
  const [orderActionSubmittingId, setOrderActionSubmittingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const verifiedPaymentRefsRef = useRef<Set<string>>(new Set());
  const submitOrderInFlightRef = useRef(false);
  const checkoutAttemptKeyRef = useRef<string>(createCheckoutAttemptKey('ord'));
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const stores = useMemo(
    () => mergeMarketplaceStores(upstreamStores, firestoreStores),
    [upstreamStores, firestoreStores]
  );
  const products = useMemo(
    () => mergeMarketplaceProducts(upstreamProducts, firestoreProducts),
    [upstreamProducts, firestoreProducts]
  );
  const orders = useMemo(
    () =>
      filterVisibleBuyerOrders(
        mergeMarketplaceOrders(
          upstreamOrders,
          mergeMarketplaceOrders(localPreviewOrders, firestoreOrders)
        ),
        {
          cancelledOrderIds: persistedCancelledOrderIds,
          deletedOrderIds: persistedDeletedOrderIds,
        }
      ),
    [
      upstreamOrders,
      localPreviewOrders,
      firestoreOrders,
      persistedCancelledOrderIds,
      persistedDeletedOrderIds,
    ]
  );
  const mergedSellerOrders = useMemo(
    () => mergeMarketplaceOrders(upstreamSellerOrders, sellerOrders),
    [upstreamSellerOrders, sellerOrders]
  );
  const storesById = useMemo(() => {
    const map: Record<string, MarketplaceStore> = {};
    for (const s of stores) {
      map[s.id] = s;
    }
    return map;
  }, [stores]);

  // Marketplace Inbox state
  const [inboxRole, setInboxRole] = useState<MarketplaceInboxRole>(
    canUseBusinessSellerTools ? 'selling' : 'buying'
  );
  useEffect(() => {
    if (!canUseBusinessSellerTools && inboxRole === 'selling') {
      setInboxRole('buying');
    }
  }, [canUseBusinessSellerTools, inboxRole]);
  const [inboxFilter, setInboxFilter] = useState<MarketplaceInboxFilter>('all');
  const [updatingInboxOrderId, setUpdatingInboxOrderId] = useState<string | null>(null);
  const [inboxThreadHints, setInboxThreadHints] = useState<TrackedMarketplaceThreadHint[]>(() => {
    try {
      const raw = window.localStorage.getItem(inboxHintsStorageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? (parsed as TrackedMarketplaceThreadHint[]) : [];
    } catch {
      return [];
    }
  });

  // Filters
  const [selectedStoreId, setSelectedStoreId] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchDraft, setSearchDraft] = useState('');
  const [localOnly, setLocalOnly] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<string>(() => {
    try {
      const raw = window.localStorage.getItem(prefsStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { country?: string };
        if (parsed.country) return parsed.country;
      }
    } catch {
      // ignore
    }
    return 'ALL';
  });

  // Location & persisted marketplace preferences
  const [marketLocation, setMarketLocation] = useState<string>(() => {
    try {
      const raw = window.localStorage.getItem(prefsStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { location?: string };
        if (parsed.location) return parsed.location;
      }
    } catch {
      // ignore
    }
    return profile.location || 'Kade';
  });
  const [radiusKm, setRadiusKm] = useState<number>(() => {
    try {
      const raw = window.localStorage.getItem(prefsStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { radiusKm?: number };
        if (typeof parsed.radiusKm === 'number') return parsed.radiusKm;
      }
    } catch {
      // ignore
    }
    return 65;
  });
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(prefsStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { recentSearches?: string[] };
        if (Array.isArray(parsed.recentSearches)) return parsed.recentSearches;
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [savedSearches, setSavedSearches] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(prefsStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { savedSearches?: string[] };
        if (Array.isArray(parsed.savedSearches)) return parsed.savedSearches;
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [savedListingIds, setSavedListingIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(prefsStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { savedListingIds?: string[] };
        if (Array.isArray(parsed.savedListingIds)) return parsed.savedListingIds;
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [alertListingIds, setAlertListingIds] = useState<string[]>([]);

  // Location modal
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [locationInput, setLocationInput] = useState(marketLocation);
  const [countryInput, setCountryInput] = useState(selectedCountry);
  const [radiusInput, setRadiusInput] = useState(radiusKm);

  // Selected listing & seller
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedSellerUid, setSelectedSellerUid] = useState<string | null>(null);
  const [pdpQty, setPdpQty] = useState(1);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [detailMoreMenuOpen, setDetailMoreMenuOpen] = useState(false);
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  // Shopping Bag & Checkout
  const [bagOpen, setBagOpen] = useState(false);
  const [bagItems, setBagItems] = useState<CartItem[]>(() => {
    try {
      const raw = window.localStorage.getItem(bagStorageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [shippingName, setShippingName] = useState(
    isAuthorized ? profile.displayName || '' : ''
  );
  const [checkoutEmail, setCheckoutEmail] = useState(accountEmail || '');
  const checkoutEmailTouchedRef = useRef(false);
  useEffect(() => {
    if (!checkoutEmailTouchedRef.current && accountEmail) {
      setCheckoutEmail(accountEmail);
    }
  }, [accountEmail]);
  const [shippingPhone, setShippingPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCity, setShippingCity] = useState(
    isAuthorized ? profile.location || '' : ''
  );
  const [shippingCountry, setShippingCountry] = useState('GH');
  const [shippingState, setShippingState] = useState('');
  const [shippingPostalCode, setShippingPostalCode] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [checkoutConfig, setCheckoutConfig] = useState<CheckoutPaymentConfig | null>(null);
  const [checkoutConfigLoading, setCheckoutConfigLoading] = useState(false);
  const [checkoutConfigError, setCheckoutConfigError] = useState<string | null>(null);
  const [checkoutConfigReloadSeq, setCheckoutConfigReloadSeq] = useState(0);
  const [selectedProvider, setSelectedProvider] = useState<PaymentProviderId | undefined>(undefined);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<ValidatedCommerceCoupon | null>(null);
  const [couponValidating, setCouponValidating] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedCheckoutOrderSummary | null>(null);
  const [codConfirmed, setCodConfirmed] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<MarketplaceOrder | null>(null);
  const [pendingVerification, setPendingVerification] =
    useState<PendingPaymentVerification | null>(() =>
      loadPendingVerification(PENDING_COMMERCE_CHECKOUT_KEY)
    );
  const [retryingVerification, setRetryingVerification] = useState(false);

  // Persist prefs & bag
  useEffect(() => {
    try {
      window.localStorage.setItem(
        prefsStorageKey,
        JSON.stringify({
          location: marketLocation,
          country: selectedCountry,
          radiusKm,
          recentSearches,
          savedSearches,
          savedListingIds,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [
    prefsStorageKey,
    marketLocation,
    selectedCountry,
    radiusKm,
    recentSearches,
    savedSearches,
    savedListingIds,
  ]);

  useEffect(() => {
    try {
      window.localStorage.setItem(bagStorageKey, JSON.stringify(bagItems));
    } catch {
      // ignore
    }
  }, [bagItems, bagStorageKey]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        inboxHintsStorageKey,
        JSON.stringify(inboxThreadHints.slice(0, 40))
      );
    } catch {
      // ignore
    }
  }, [inboxThreadHints, inboxHintsStorageKey]);

  const recordMarketplaceThreadHint = (hint: TrackedMarketplaceThreadHint) => {
    setInboxThreadHints((prev) => [
      hint,
      ...prev.filter(
        (item) => !(item.partnerUid === hint.partnerUid && item.role === hint.role)
      ),
    ]);
  };

  useEffect(() => {
    if (!toastNotice) return;
    const t = window.setTimeout(() => setToastNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastNotice]);

  useEffect(() => {
    let active = true;
    void fetchCommerceProxyStatus().then((status) => {
      if (!active) return;
      setProxyStatus(status);
      if (status.upstreamConfigured) {
        if (isFirebaseBacked) {
          setPaymentMethod('card');
        }
        void fetchUpstreamMarketplaceCatalog().then((res) => {
          if (!active || !res.ok) return;
          if (res.stores) setUpstreamStores(res.stores);
          if (res.products) setUpstreamProducts(res.products);
          setLoading(false);
        });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setLocalPreviewOrders(readLocalPreviewOrders(profile.uid));
  }, [profile.uid]);

  useEffect(() => {
    if (!isFirebaseBacked || !proxyStatus?.upstreamConfigured || !isAuthorized) {
      setUpstreamOrders([]);
      setUpstreamSellerOrders([]);
      return;
    }
    let active = true;
    void Promise.all([
      fetchUpstreamBuyerOrders(),
      canUseBusinessSellerTools ? fetchUpstreamSellerOrders() : Promise.resolve([]),
    ]).then(([fetchedOrders, fetchedSellerOrders]) => {
      if (!active) return;
      setUpstreamOrders(fetchedOrders);
      setUpstreamSellerOrders(fetchedSellerOrders);
    });
    return () => {
      active = false;
    };
  }, [
    isFirebaseBacked,
    proxyStatus?.upstreamConfigured,
    isAuthorized,
    profile.uid,
    canUseBusinessSellerTools,
  ]);

  // Verify returning payment redirect (?checkout=verify&reference=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('checkout') !== 'verify') return;

    const reference =
      params.get('reference') || params.get('trxref') || params.get('tx_ref') || '';
    if (!reference) return;
    if (verifiedPaymentRefsRef.current.has(reference)) return;

    let pendingCtx: {
      storeId?: string;
      storeName?: string;
      clearBag?: boolean;
    } = {};
    try {
      const rawPending = window.sessionStorage.getItem(PENDING_COMMERCE_CHECKOUT_KEY);
      if (rawPending) {
        pendingCtx = JSON.parse(rawPending) as typeof pendingCtx;
      }
    } catch {
      // ignore
    }

    const queryParams: Record<string, string> = {};
    params.forEach((value, key) => {
      queryParams[key] = value;
    });

    const targetStoreId =
      params.get('storeId') ||
      pendingCtx.storeId ||
      bagItems[0]?.storeId ||
      '';

    verifiedPaymentRefsRef.current.add(reference);
    void verifyUpstreamProxyPayment({
      storeId: targetStoreId,
      reference,
      queryParams,
    }).then((result) => {
      if (!isMountedRef.current) return;
      const nextUrl = new URL(window.location.href);
      for (const key of ['checkout', 'reference', 'trxref', 'tx_ref', 'transaction_id', 'session_id', 'provider', 'status', 'storeId']) {
        nextUrl.searchParams.delete(key);
      }
      window.history.replaceState({}, '', `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);

      if (result.ok && result.order) {
        clearPendingVerification(PENDING_COMMERCE_CHECKOUT_KEY);
        setPendingVerification(null);
        const verifiedOrder = result.order;
        setUpstreamOrders((prev) => mergeMarketplaceOrders([verifiedOrder, ...prev], []));
        if (pendingCtx.clearBag !== false) {
          setBagItems([]);
        }
        checkoutAttemptKeyRef.current = createCheckoutAttemptKey('ord');
        setConfirmedOrder({
          id: verifiedOrder.id,
          totalCents: verifiedOrder.totalCents,
          currency: verifiedOrder.currency,
          storeName: pendingCtx.storeName || verifiedOrder.storeName,
          paymentMethod: 'card',
          paymentReference: verifiedOrder.paymentReference || reference,
          fullOrder: verifiedOrder,
        });
        setCheckoutError(null);
        setBagOpen(false);
        setSubView('checkout');
        setToastNotice('Payment verified and order confirmed.');
      } else {
        const failedPayload: PendingPaymentVerification = {
          reference,
          storeId: targetStoreId,
          storeName: pendingCtx.storeName,
          queryParams,
          lastError:
            result.error || 'Could not confirm payment yet. Please retry verification before paying again.',
          failedAtMs: Date.now(),
          attempts: 1,
        };
        savePendingVerification(PENDING_COMMERCE_CHECKOUT_KEY, failedPayload);
        setPendingVerification(failedPayload);
        setCheckoutError(null);
        setBagOpen(false);
        setSubView('checkout');
      }
    });
  }, [proxyStatus]);

  const handleRetryVerification = async () => {
    if (!pendingVerification || retryingVerification) return;
    setRetryingVerification(true);
    try {
      const result = await verifyUpstreamProxyPayment({
        storeId: pendingVerification.storeId,
        reference: pendingVerification.reference,
        queryParams: pendingVerification.queryParams,
      });
      if (!isMountedRef.current) return;
      if (result.ok && result.order) {
        clearPendingVerification(PENDING_COMMERCE_CHECKOUT_KEY);
        setPendingVerification(null);
        const verifiedOrder = result.order;
        setUpstreamOrders((prev) => mergeMarketplaceOrders([verifiedOrder, ...prev], []));
        setBagItems([]);
        checkoutAttemptKeyRef.current = createCheckoutAttemptKey('ord');
        setConfirmedOrder({
          id: verifiedOrder.id,
          totalCents: verifiedOrder.totalCents,
          currency: verifiedOrder.currency,
          storeName: pendingVerification.storeName || verifiedOrder.storeName,
          paymentMethod: 'card',
          paymentReference: verifiedOrder.paymentReference || pendingVerification.reference,
          fullOrder: verifiedOrder,
        });
        setCheckoutError(null);
        setToastNotice('Payment verified and order confirmed.');
      } else {
        const updated: PendingPaymentVerification = {
          ...pendingVerification,
          lastError:
            result.error || 'Still waiting on gateway confirmation. Please retry in a moment.',
          failedAtMs: Date.now(),
          attempts: (pendingVerification.attempts || 1) + 1,
        };
        savePendingVerification(PENDING_COMMERCE_CHECKOUT_KEY, updated);
        setPendingVerification(updated);
      }
    } finally {
      if (isMountedRef.current) setRetryingVerification(false);
    }
  };

  const handleDismissVerification = () => {
    clearPendingVerification(PENDING_COMMERCE_CHECKOUT_KEY);
    setPendingVerification(null);
  };

  // Fetch per-store gateway capabilities whenever the active checkout store changes
  const activeBagStore = useMemo(() => {
    const firstItem = bagItems[0];
    if (!firstItem) return null;
    const firstStoreId = (firstItem.storeId || '').trim();
    const directMatch = stores.find(
      (s) => s.id === firstStoreId || s.externalStoreId === firstStoreId
    );
    if (directMatch?.externalStoreId) return directMatch;

    const matchProduct = products.find((p) => p.id === firstItem.productId);
    const bpId = (directMatch?.businessProfileId || matchProduct?.businessProfileId || '').trim();
    const slug = (directMatch?.slug || matchProduct?.storeSlug || '').trim().toLowerCase();
    const normalizedName = (directMatch?.name || firstItem.storeName || '').trim().toLowerCase();

    const upstreamMatch =
      (bpId &&
        upstreamStores.find(
          (s) => (s.businessProfileId || '').trim() === bpId
        )) ||
      (slug &&
        upstreamStores.find(
          (s) => (s.slug || '').trim().toLowerCase() === slug
        )) ||
      (normalizedName &&
        upstreamStores.find(
          (s) => (s.name || '').trim().toLowerCase() === normalizedName
        )) ||
      null;

    if (upstreamMatch) return upstreamMatch;
    return directMatch || null;
  }, [bagItems, stores, upstreamStores, products]);

  const activeCheckoutStoreId = useMemo(() => {
    const rawId = activeBagStore?.externalStoreId || activeBagStore?.id || bagItems[0]?.storeId || '';
    return rawId.trim();
  }, [activeBagStore?.externalStoreId, activeBagStore?.id, bagItems]);

  const activeCheckoutStoreSlug = useMemo(() => {
    const matchProduct = bagItems[0]
      ? products.find((p) => p.id === bagItems[0].productId)
      : undefined;
    return (activeBagStore?.slug || matchProduct?.storeSlug || '').trim();
  }, [activeBagStore?.slug, bagItems, products]);

  const activeCheckoutBusinessProfileId = useMemo(() => {
    const matchProduct = bagItems[0]
      ? products.find((p) => p.id === bagItems[0].productId)
      : undefined;
    return (activeBagStore?.businessProfileId || matchProduct?.businessProfileId || '').trim();
  }, [activeBagStore?.businessProfileId, bagItems, products]);

  useEffect(() => {
    if (
      !proxyStatus?.upstreamConfigured ||
      (!activeCheckoutStoreId && !activeCheckoutStoreSlug && !activeCheckoutBusinessProfileId)
    ) {
      setCheckoutConfig(null);
      setCheckoutConfigLoading(false);
      setCheckoutConfigError(null);
      setSelectedProvider(undefined);
      return;
    }
    let active = true;
    setCheckoutConfigLoading(true);
    setCheckoutConfigError(null);
    void fetchStoreCheckoutConfig(activeCheckoutStoreId, {
      forceRefresh: checkoutConfigReloadSeq > 0,
      storeSlug: activeCheckoutStoreSlug || undefined,
      businessProfileId: activeCheckoutBusinessProfileId || undefined,
    })
      .then((cfg) => {
        if (!active) return;
        setCheckoutConfig(cfg);
        setCheckoutConfigLoading(false);
        if (!cfg) {
          setCheckoutConfigError(
            'Could not load active payment gateways for this storefront. Tap Retry or choose another payment method.'
          );
          setSelectedProvider(undefined);
          return;
        }
        if (cfg.activeProviders.length > 0) {
          const nextProvider = cfg.activeProvider || cfg.activeProviders[0].provider;
          setSelectedProvider((prev) =>
            prev && cfg.activeProviders.some((p) => p.provider === prev)
              ? prev
              : nextProvider
          );
        } else {
          setSelectedProvider(undefined);
        }
      })
      .catch(() => {
        if (!active) return;
        setCheckoutConfig(null);
        setCheckoutConfigLoading(false);
        setCheckoutConfigError(
          'Could not load active payment gateways for this storefront. Tap Retry or choose another payment method.'
        );
        setSelectedProvider(undefined);
      });
    return () => {
      active = false;
    };
  }, [
    proxyStatus?.upstreamConfigured,
    activeCheckoutStoreId,
    activeCheckoutStoreSlug,
    activeCheckoutBusinessProfileId,
    checkoutConfigReloadSeq,
  ]);

  useEffect(() => {
    if (!isFirebaseBacked || !profile.uid) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);

    const unsubStores = subscribePublishedMarketplaceStores(
      (nextStores) => {
        setFirestoreStores(nextStores);
        setLoading(false);
      },
      (err) => {
        setLoadError(
          err instanceof Error ? err.message : 'Unable to load marketplace storefronts.'
        );
        setLoading(false);
      }
    );

    const unsubProducts = subscribeActiveMarketplaceProducts(
      (nextProducts) => {
        setFirestoreProducts(nextProducts);
        setLoading(false);
      },
      (err) => {
        setLoadError(
          err instanceof Error ? err.message : 'Unable to load product catalog.'
        );
        setLoading(false);
      }
    );

    const unsubOrders = isAuthorized
      ? subscribeBuyerMarketplaceOrders(
          profile.uid,
          (nextOrders) => {
            setFirestoreOrders(nextOrders);
          },
          () => {
            // Non-fatal
          }
        )
      : () => {};

    const unsubSellerOrders =
      isAuthorized && canUseBusinessSellerTools
        ? subscribeSellerMarketplaceOrders(
            profile.uid,
            (nextOrders) => {
              setSellerOrders(nextOrders);
            },
            () => {
              // Non-fatal
            }
          )
        : () => {};

    if (!isAuthorized) {
      setFirestoreOrders([]);
      setSellerOrders([]);
    } else if (!canUseBusinessSellerTools) {
      setSellerOrders([]);
    }

    return () => {
      unsubStores();
      unsubProducts();
      unsubOrders();
      unsubSellerOrders();
    };
  }, [isFirebaseBacked, isAuthorized, profile.uid, canUseBusinessSellerTools]);

  useEffect(() => {
    if (!toastNotice) return;
    const timer = window.setTimeout(() => {
      setToastNotice(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [toastNotice]);

  useEffect(() => {
    if (!initialStoreSlug || stores.length === 0) return;
    const match = stores.find(
      (s) => s.slug === initialStoreSlug || s.id === initialStoreSlug
    );
    if (match) {
      setSelectedStoreId(match.id);
    }
  }, [initialStoreSlug, stores]);

  useEffect(() => {
    if (initialView) {
      setSubView(initialView);
    }
  }, [initialView]);

  useEffect(() => {
    if (initialCatalogMode === 'map') {
      setCatalogViewMode('map');
    }
  }, [initialCatalogMode]);

  useEffect(() => {
    try {
      const rawCancelled = window.localStorage.getItem(cancelledOrdersStorageKey);
      const parsedCancelled = rawCancelled ? (JSON.parse(rawCancelled) as unknown) : [];
      setPersistedCancelledOrderIds(
        Array.isArray(parsedCancelled)
          ? parsedCancelled.filter((id): id is string => typeof id === 'string')
          : []
      );
      const rawDeleted = window.localStorage.getItem(deletedOrdersStorageKey);
      const parsedDeleted = rawDeleted ? (JSON.parse(rawDeleted) as unknown) : [];
      setPersistedDeletedOrderIds(
        Array.isArray(parsedDeleted)
          ? parsedDeleted.filter((id): id is string => typeof id === 'string')
          : []
      );
    } catch {
      setPersistedCancelledOrderIds([]);
      setPersistedDeletedOrderIds([]);
    }
  }, [cancelledOrdersStorageKey, deletedOrdersStorageKey]);

  const navigateTo = (nextView: MarketplaceSubView) => {
    setViewHistory((prev) => [...prev.slice(-8), subView]);
    setSubView(nextView);
    setDetailMoreMenuOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navigateBack = () => {
    setDetailMoreMenuOpen(false);
    setViewHistory((prev) => {
      if (prev.length === 0) {
        setSubView('home');
        return [];
      }
      const last = prev[prev.length - 1];
      setSubView(last);
      return prev.slice(0, -1);
    });
  };

  const openListingDetail = (product: MarketplaceProduct) => {
    if (onOpenProductDetail) {
      onOpenProductDetail(product.id);
      return;
    }
    setSelectedProductId(product.id);
    setPdpQty(1);
    setLightboxIndex(null);
    navigateTo('detail');
  };

  const openSellerView = (sellerUid: string) => {
    setSelectedSellerUid(sellerUid);
    navigateTo('seller');
  };

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || null,
    [products, selectedProductId]
  );

  const selectedProductStore = useMemo(() => {
    if (!selectedProduct) return null;
    return stores.find((s) => s.id === selectedProduct.storeId) || null;
  }, [selectedProduct, stores]);

  const selectedProductSeller: ResolvedMarketplaceSeller | null = useMemo(() => {
    if (!selectedProduct) return null;
    return resolveSellerSummary({
      sellerUid: selectedProduct.ownerUid,
      store: selectedProductStore,
      knownUsers,
      currentUser: profile,
    });
  }, [selectedProduct, selectedProductStore, knownUsers, profile]);

  const activeSellerProfile: ResolvedMarketplaceSeller | null = useMemo(() => {
    if (!selectedSellerUid) return null;
    const sellerStore = stores.find((s) => s.ownerUid === selectedSellerUid) || null;
    return resolveSellerSummary({
      sellerUid: selectedSellerUid,
      store: sellerStore,
      knownUsers,
      currentUser: profile,
    });
  }, [selectedSellerUid, stores, knownUsers, profile]);

  const sellerListings = useMemo(() => {
    if (!selectedSellerUid) return [];
    return products.filter((p) => p.ownerUid === selectedSellerUid && p.status === 'ACTIVE');
  }, [products, selectedSellerUid]);

  const activeStore = useMemo(
    () => stores.find((s) => s.id === selectedStoreId) || null,
    [selectedStoreId, stores]
  );

  const deferredSearchQuery = useDeferredValue(searchQuery);
  const deferredSearchDraft = useDeferredValue(searchDraft);

  const filteredProducts = useMemo(
    () =>
      filterMarketplaceProducts(products, {
        storeId: selectedStoreId,
        category: selectedCategory,
        query: deferredSearchQuery,
        locationQuery: marketLocation,
        localOnly,
        country: selectedCountry,
        storesById,
      }),
    [products, selectedStoreId, selectedCategory, deferredSearchQuery, marketLocation, localOnly, selectedCountry, storesById]
  );

  const searchLiveResults = useMemo(
    () =>
      filterMarketplaceProducts(products, {
        query: deferredSearchDraft,
      }),
    [products, deferredSearchDraft]
  );

  const [visibleProductCount, setVisibleProductCount] = useState(MARKETPLACE_PAGE_SIZE);
  const [loadingMoreProducts, setLoadingMoreProducts] = useState(false);
  const marketplaceSentinelRef = useRef<HTMLDivElement | null>(null);
  const loadMoreProductsTimerRef = useRef<number | null>(null);

  const paginatedProducts = useMemo(
    () => computePaginationSlice(filteredProducts, visibleProductCount),
    [filteredProducts, visibleProductCount]
  );

  useEffect(() => {
    setVisibleProductCount(MARKETPLACE_PAGE_SIZE);
    setLoadingMoreProducts(false);
  }, [
    selectedStoreId,
    selectedCategory,
    deferredSearchQuery,
    marketLocation,
    localOnly,
    selectedCountry,
  ]);

  const handleLoadMoreProducts = useCallback(() => {
    if (!paginatedProducts.hasMore || loadingMoreProducts) return;
    setLoadingMoreProducts(true);
    if (loadMoreProductsTimerRef.current) {
      window.clearTimeout(loadMoreProductsTimerRef.current);
    }
    loadMoreProductsTimerRef.current = window.setTimeout(() => {
      setVisibleProductCount((prev) =>
        Math.min(filteredProducts.length, prev + MARKETPLACE_PAGE_SIZE)
      );
      setLoadingMoreProducts(false);
    }, 160);
  }, [filteredProducts.length, loadingMoreProducts, paginatedProducts.hasMore]);

  useEffect(() => {
    return () => {
      if (loadMoreProductsTimerRef.current) {
        window.clearTimeout(loadMoreProductsTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const sentinel = marketplaceSentinelRef.current;
    if (!sentinel || !paginatedProducts.hasMore || loading || catalogViewMode !== 'grid') {
      return;
    }
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handleLoadMoreProducts();
        }
      },
      { root: null, rootMargin: '260px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [catalogViewMode, handleLoadMoreProducts, loading, paginatedProducts.hasMore]);

  const suggestedStorefronts = useMemo(
    () => getSuggestedStorefronts(stores, products, selectedProduct?.storeId, 4),
    [stores, products, selectedProduct?.storeId]
  );

  const myListings = useMemo(() => {
    if (!canUseBusinessSellerTools) return [];
    return products.filter((p) =>
      p.businessProfileId
        ? manageableBusinessIds.includes(p.businessProfileId)
        : p.ownerUid === profile.uid
    );
  }, [canUseBusinessSellerTools, manageableBusinessIds, products, profile.uid]);

  const savedProducts = useMemo(
    () => products.filter((p) => savedListingIds.includes(p.id)),
    [products, savedListingIds]
  );

  const ownedBusinessIds = useMemo(() => {
    if (!canUseBusinessSellerTools) return [];
    const owned = allBusinesses
      .filter((b) => b.ownerUid === profile.uid)
      .map((b) => b.id);
    return Array.from(new Set([...owned, ...manageableBusinessIds]));
  }, [allBusinesses, canUseBusinessSellerTools, manageableBusinessIds, profile.uid]);

  const inboxEntries = useMemo(
    () =>
      resolveMarketplaceInboxEntries({
        currentUid: profile.uid,
        role: inboxRole,
        filter: inboxFilter,
        buyerOrders: orders,
        sellerOrders: mergedSellerOrders,
        threads,
        products,
        stores,
        knownUsers,
        threadHints: inboxThreadHints,
        ownedBusinessIds,
      }),
    [
      profile.uid,
      inboxRole,
      inboxFilter,
      orders,
      mergedSellerOrders,
      threads,
      products,
      stores,
      knownUsers,
      inboxThreadHints,
      ownedBusinessIds,
    ]
  );

  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const [heroSlidePaused, setHeroSlidePaused] = useState(false);
  const [failedHeroProductIds, setFailedHeroProductIds] = useState<string[]>([]);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const hasActiveFilter =
    selectedCategory !== 'All' ||
    selectedStoreId !== 'all' ||
    Boolean(searchQuery.trim()) ||
    localOnly ||
    selectedCountry !== 'ALL';

  const heroShowcaseProducts = useMemo(
    () =>
      selectHeroShowcaseProducts(products, {
        maxItems: 6,
        excludeIds: failedHeroProductIds,
      }),
    [products, failedHeroProductIds]
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', sync);
      return () => mq.removeEventListener('change', sync);
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (
      heroSlidePaused ||
      prefersReducedMotion ||
      subView !== 'home' ||
      hasActiveFilter ||
      heroShowcaseProducts.length <= 1
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setHeroSlideIndex((prev) => (prev + 1) % heroShowcaseProducts.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [
    heroSlidePaused,
    prefersReducedMotion,
    subView,
    hasActiveFilter,
    heroShowcaseProducts.length,
  ]);

  const safeHeroIndex =
    heroShowcaseProducts.length > 0
      ? heroSlideIndex % heroShowcaseProducts.length
      : 0;

  const resolveBusinessForProductOrSeller = (
    product: MarketplaceProduct | null,
    sellerUid: string
  ): BusinessProfile | null => {
    if (product?.businessProfileId) {
      const byBp = allBusinesses.find((b) => b.id === product.businessProfileId);
      if (byBp) return byBp;
    }
    const matchedStore = product?.storeId
      ? stores.find((s) => s.id === product.storeId) || null
      : sellerUid
        ? stores.find((s) => s.ownerUid === sellerUid) || null
        : null;
    if (matchedStore?.businessProfileId) {
      const byStoreBp = allBusinesses.find((b) => b.id === matchedStore.businessProfileId);
      if (byStoreBp) return byStoreBp;
    }
    if (product?.storeId) {
      const byCommerceStore = allBusinesses.find((b) => b.commerceStoreId === product.storeId);
      if (byCommerceStore) return byCommerceStore;
    }
    if (sellerUid) {
      const byOwner = allBusinesses.find((b) => b.ownerUid === sellerUid);
      if (byOwner) return byOwner;
    }
    const syntheticBpId =
      product?.businessProfileId || matchedStore?.businessProfileId || '';
    if (syntheticBpId && matchedStore) {
      return {
        id: syntheticBpId,
        ownerUid: matchedStore.ownerUid || product?.ownerUid || sellerUid || '',
        displayName: matchedStore.name,
        slug: matchedStore.slug || product?.storeSlug || matchedStore.id,
        category: matchedStore.category || product?.category || 'General',
        bio: matchedStore.tagline || '',
        logoUrl: matchedStore.logoUrl || '',
        bannerUrl: matchedStore.bannerUrl || '',
        location: matchedStore.location || product?.location || '',
        verified: Boolean(matchedStore.verified),
        commerceStoreId: matchedStore.externalStoreId || matchedStore.id,
        commerceStoreSlug: matchedStore.slug || product?.storeSlug,
        currency: matchedStore.currency || product?.currency || 'USD',
        status: 'ACTIVE',
        followersCount: 0,
        createdAtMs: matchedStore.createdAtMs || 0,
        updatedAtMs: matchedStore.updatedAtMs || 0,
      };
    }
    return null;
  };

  const handleOpenInboxChat = async (
    partnerUid: string,
    existingThreadId?: string | null
  ) => {
    if (!isAuthorized) {
      onRequireAuth?.();
      return;
    }
    if (existingThreadId && onOpenChatThread) {
      onOpenChatThread(existingThreadId);
      return;
    }
    const matchedBiz = resolveBusinessForProductOrSeller(null, partnerUid);
    if (matchedBiz && onMessageBusiness && partnerUid !== profile.uid) {
      await onMessageBusiness(matchedBiz);
      return;
    }
    if (partnerUid && partnerUid !== profile.uid) {
      await onMessageSeller(partnerUid);
      return;
    }
    if (onOpenChatThread) {
      onOpenChatThread();
    } else {
      onOpenInbox?.();
    }
  };

  const handleSellerOrderUpdate = async (
    orderId: string,
    updates: { status?: OrderStatus; paymentStatus?: PaymentStatus },
    noticeText: string
  ) => {
    if (!canUseBusinessSellerTools) {
      setToastNotice('Seller order fulfillment is only available for Business accounts.');
      return;
    }
    if (updatingInboxOrderId) return;
    setUpdatingInboxOrderId(orderId);
    try {
      let updatedUpstream = false;
      if (proxyStatus?.upstreamConfigured) {
        const upRes = await updateUpstreamOrderStatus(orderId, updates);
        if (upRes.ok && upRes.order) {
          updatedUpstream = true;
          const updatedOrder = upRes.order;
          setUpstreamSellerOrders((prev) =>
            mergeMarketplaceOrders([updatedOrder], prev)
          );
        }
      }
      if (isFirebaseBacked) {
        try {
          await updateSellerMarketplaceOrderStatus(orderId, updates);
        } catch (fsErr) {
          if (!updatedUpstream) throw fsErr;
        }
      }
      setToastNotice(noticeText);
    } catch (err) {
      setToastNotice(
        err instanceof Error ? err.message : 'Unable to update order right now.'
      );
    } finally {
      setUpdatingInboxOrderId(null);
    }
  };

  const persistBuyerCancelledId = (orderId: string) => {
    setPersistedCancelledOrderIds((prev) => {
      const next = prev.includes(orderId) ? prev : [...prev, orderId];
      try {
        window.localStorage.setItem(cancelledOrdersStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const persistBuyerDeletedId = (orderId: string) => {
    setPersistedDeletedOrderIds((prev) => {
      const next = prev.includes(orderId) ? prev : [...prev, orderId];
      try {
        window.localStorage.setItem(deletedOrdersStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const handleConfirmBuyerOrderAction = async () => {
    if (!pendingOrderAction || orderActionSubmittingId) return;
    const { type, order } = pendingOrderAction;
    if (type === 'cancel' && !canBuyerCancelOrder(order)) {
      setPendingOrderAction(null);
      setToastNotice('Orders already shipped or delivered cannot be cancelled.');
      return;
    }
    if (type === 'delete' && !canBuyerDeleteOrder(order)) {
      setPendingOrderAction(null);
      setToastNotice('Only cancelled, refunded, or delivered orders can be deleted.');
      return;
    }

    setOrderActionSubmittingId(order.id);
    try {
      if (type === 'cancel') {
        let upstreamHandled = false;
        let routeUnavailable = false;
        if (isFirebaseBacked && proxyStatus?.upstreamConfigured && isAuthorized) {
          const upRes = await cancelUpstreamMarketplaceOrder(order.id);
          if (upRes.ok) {
            upstreamHandled = true;
            if (upRes.order) {
              const updatedOrder = upRes.order;
              setUpstreamOrders((prev) => mergeMarketplaceOrders([updatedOrder], prev));
            } else {
              setUpstreamOrders((prev) => applyBuyerOrderCancelled(prev, order.id));
            }
          } else if (upRes.routeUnavailable) {
            routeUnavailable = true;
          } else if (upRes.error) {
            throw new Error(upRes.error);
          }
        }

        if (isFirebaseBacked && isAuthorized) {
          try {
            await cancelMarketplaceOrderBuyer(order.id);
            setFirestoreOrders((prev) => applyBuyerOrderCancelled(prev, order.id));
          } catch (fsErr) {
            if (!upstreamHandled && !routeUnavailable) {
              throw fsErr;
            }
          }
        } else {
          setFirestoreOrders((prev) => applyBuyerOrderCancelled(prev, order.id));
          setUpstreamOrders((prev) => applyBuyerOrderCancelled(prev, order.id));
          setLocalPreviewOrders((prev) => {
            const next = applyBuyerOrderCancelled(prev, order.id);
            writeLocalPreviewOrders(profile.uid, next);
            return next;
          });
        }

        if (!isFirebaseBacked || routeUnavailable) {
          persistBuyerCancelledId(order.id);
        }

        setPendingOrderAction(null);
        setToastNotice(`Order #${order.id.slice(-8).toUpperCase()} cancelled.`);
      } else {
        let upstreamHandled = false;
        let routeUnavailable = false;
        if (isFirebaseBacked && proxyStatus?.upstreamConfigured && isAuthorized) {
          const upRes = await deleteUpstreamMarketplaceOrder(order.id);
          if (upRes.ok) {
            upstreamHandled = true;
            setUpstreamOrders((prev) => removeMarketplaceOrderById(prev, order.id));
          } else if (upRes.routeUnavailable) {
            routeUnavailable = true;
          } else if (upRes.error) {
            throw new Error(upRes.error);
          }
        }

        if (upstreamHandled) {
          // Soft-deleted server-side for the buyer only; preserve shared Firestore mirror for seller/admin/receipts
          setFirestoreOrders((prev) => removeMarketplaceOrderById(prev, order.id));
        } else if (isFirebaseBacked && isAuthorized) {
          try {
            await deleteMarketplaceOrderBuyer(order.id);
            setFirestoreOrders((prev) => removeMarketplaceOrderById(prev, order.id));
          } catch (fsErr) {
            if (!routeUnavailable) {
              throw fsErr;
            }
          }
        } else {
          setFirestoreOrders((prev) => removeMarketplaceOrderById(prev, order.id));
          setUpstreamOrders((prev) => removeMarketplaceOrderById(prev, order.id));
          setLocalPreviewOrders((prev) => {
            const next = removeMarketplaceOrderById(prev, order.id);
            writeLocalPreviewOrders(profile.uid, next);
            return next;
          });
        }

        persistBuyerDeletedId(order.id);
        setPendingOrderAction(null);
        setToastNotice(`Order #${order.id.slice(-8).toUpperCase()} removed from your orders.`);
      }
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : undefined;
      setToastNotice(
        type === 'delete'
          ? sanitizeBuyerOrderErrorMessage(rawMessage, "Couldn't delete this order")
          : sanitizeBuyerOrderErrorMessage(rawMessage, 'Unable to update order right now.')
      );
      setPendingOrderAction(null);
    } finally {
      setOrderActionSubmittingId(null);
    }
  };

  const bagCount = useMemo(
    () => bagItems.reduce((sum, item) => sum + item.quantity, 0),
    [bagItems]
  );

  const bagQuantityByProductId = useMemo(
    () => getBagQuantityMap(bagItems),
    [bagItems]
  );

  const bagSubtotalCents = useMemo(
    () => bagItems.reduce((sum, item) => sum + item.priceCents * item.quantity, 0),
    [bagItems]
  );

  const bagCurrency = bagItems[0]?.currency || activeStore?.currency || 'USD';
  const bagStoreId = bagItems[0]?.storeId || null;
  const bagItemsSignature = useMemo(
    () =>
      bagItems
        .map((item) => `${item.productId}:${item.variantId || ''}:${item.quantity}`)
        .join('|'),
    [bagItems]
  );
  const shippingCents = calculateMarketplaceShippingCents(
    bagSubtotalCents,
    bagCurrency,
    shippingCountry
  );
  const couponDiscountCents = computeMarketplaceCouponDiscountCents(
    bagSubtotalCents,
    appliedCoupon
  );
  const bagTotalCents = computeMarketplaceCheckoutTotalCents(
    bagSubtotalCents,
    shippingCents,
    couponDiscountCents
  );

  // Clear applied coupon when bag empties or switches storefronts
  const prevBagStoreIdRef = useRef<string | null>(bagStoreId);
  useEffect(() => {
    if (bagItems.length === 0) {
      setAppliedCoupon(null);
      setCouponError(null);
      setCouponInput('');
    } else if (prevBagStoreIdRef.current && prevBagStoreIdRef.current !== bagStoreId) {
      setAppliedCoupon(null);
      setCouponError(null);
      setCouponInput('');
    }
    prevBagStoreIdRef.current = bagStoreId;
  }, [bagItems.length, bagStoreId]);

  // Re-validate applied coupon whenever bag items or quantities change
  const appliedCouponCode = appliedCoupon?.code || null;
  useEffect(() => {
    if (
      !appliedCouponCode ||
      bagItems.length === 0 ||
      !isAuthorized ||
      !proxyStatus?.upstreamConfigured
    ) {
      return;
    }
    const orderStore = stores.find((s) => s.id === bagItems[0].storeId);
    if (!orderStore) return;

    let cancelled = false;
    const upstreamStoreId = orderStore.externalStoreId || orderStore.id;
    validateUpstreamCoupon({
      storeId: upstreamStoreId,
      code: appliedCouponCode,
      items: bagItems.map((i) => ({
        productId: i.productId,
        ...(i.variantId ? { variantId: i.variantId } : {}),
        quantity: i.quantity,
      })),
    })
      .then((res) => {
        if (cancelled) return;
        if (res.ok && res.coupon) {
          setAppliedCoupon(res.coupon);
          setCouponError(null);
        } else {
          setAppliedCoupon(null);
          setCouponError(res.error || 'Promo code is no longer valid for this bag.');
        }
      })
      .catch(() => {
        // Keep current state on transient network glitch; server will re-validate at checkout
      });

    return () => {
      cancelled = true;
    };
  }, [appliedCouponCode, bagItemsSignature, isAuthorized, proxyStatus?.upstreamConfigured, stores]);

  const handleApplyCoupon = async () => {
    const trimmed = couponInput.trim().toUpperCase();
    if (!trimmed) {
      setCouponError('Enter a promo code to apply.');
      return;
    }
    if (bagItems.length === 0) return;
    if (!proxyStatus?.upstreamConfigured) {
      setCouponError('Promo codes require a live Commerce storefront connection.');
      return;
    }
    const orderStore = stores.find((s) => s.id === bagItems[0].storeId);
    if (!orderStore) {
      setCouponError('Storefront is no longer active.');
      return;
    }

    setCouponValidating(true);
    setCouponError(null);
    try {
      const upstreamStoreId = orderStore.externalStoreId || orderStore.id;
      const res = await validateUpstreamCoupon({
        storeId: upstreamStoreId,
        code: trimmed,
        items: bagItems.map((i) => ({
          productId: i.productId,
          ...(i.variantId ? { variantId: i.variantId } : {}),
          quantity: i.quantity,
        })),
      });
      if (res.ok && res.coupon) {
        checkoutAttemptKeyRef.current = createCheckoutAttemptKey('ord');
        setAppliedCoupon(res.coupon);
        setCouponInput(res.coupon.code);
        setCouponError(null);
      } else {
        setAppliedCoupon(null);
        setCouponError(res.error || 'Coupon code is invalid or expired.');
      }
    } finally {
      setCouponValidating(false);
    }
  };

  const handleRemoveCoupon = () => {
    checkoutAttemptKeyRef.current = createCheckoutAttemptKey('ord');
    setAppliedCoupon(null);
    setCouponError(null);
    setCouponInput('');
  };

  const handleAddToBag = (product: MarketplaceProduct, quantity: number = 1) => {
    if (product.stock <= 0) return;
    setConfirmedOrder(null);
    setCheckoutError(null);
    const result = addProductToMarketplaceBag(bagItems, product, quantity);
    setBagItems(result.items);
    checkoutAttemptKeyRef.current = createCheckoutAttemptKey('ord');
    setToastNotice(
      result.switchedStore
        ? `Bag switched to ${product.storeName} (orders are placed per storefront).`
        : `Added ${product.title} to your bag.`
    );
  };

  const handleBuyNow = (product: MarketplaceProduct, quantity: number = 1) => {
    const singleBag = buildSingleProductBuyNowBag(product, quantity);
    if (singleBag.length === 0) return;
    setConfirmedOrder(null);
    setCheckoutError(null);
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError(null);
    setBagItems(singleBag);
    checkoutAttemptKeyRef.current = createCheckoutAttemptKey('ord');
    setBagOpen(false);
    navigateTo('checkout');
  };

  const updateBagQuantity = (productId: string, delta: number) => {
    checkoutAttemptKeyRef.current = createCheckoutAttemptKey('ord');
    setBagItems((prev) =>
      prev
        .map((item) =>
          item.productId === productId
            ? {
                ...item,
                quantity: Math.min(item.maxStock, item.quantity + delta),
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (submitOrderInFlightRef.current || submittingOrder) {
      return;
    }
    if (!isAuthorized) {
      onRequireAuth?.();
      return;
    }
    if (bagItems.length === 0) return;

    if (
      !shippingName.trim() ||
      !shippingPhone.trim() ||
      !shippingAddress.trim() ||
      !shippingCity.trim() ||
      !shippingCountry.trim()
    ) {
      setCheckoutError('Please complete all recipient and delivery address fields.');
      return;
    }

    const resolvedCheckoutEmail = checkoutEmail.trim().toLowerCase();
    if (!resolvedCheckoutEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resolvedCheckoutEmail)) {
      setCheckoutError('Please enter a valid email address for your order and payment receipt.');
      return;
    }

    const firstItem = bagItems[0];
    const orderStore = stores.find((s) => s.id === firstItem.storeId);
    if (!orderStore) {
      setCheckoutError('Storefront is no longer active for checkout.');
      return;
    }

    const countryMeta = resolveCountryOption(shippingCountry);
    const countryName = countryMeta?.name || shippingCountry.trim();
    const countryCode = countryMeta?.code || shippingCountry.trim().toUpperCase();

    submitOrderInFlightRef.current = true;
    setSubmittingOrder(true);
    setCheckoutError(null);
    const idempotencyKey = checkoutAttemptKeyRef.current;
    try {
      if (paymentMethod === 'card' && isFirebaseBacked && proxyStatus?.upstreamConfigured) {
        const upstreamStoreId = orderStore.externalStoreId || orderStore.id;
        const proxyResult = await submitUpstreamProxyCheckout({
          storeId: upstreamStoreId,
          items: bagItems,
          shippingName,
          shippingPhone,
          shippingAddress,
          shippingCity,
          shippingCountry: countryName,
          shippingCountryCode: countryCode,
          shippingState,
          shippingPostalCode,
          shippingCents,
          note: orderNote,
          paymentMethod,
          provider: selectedProvider,
          customerEmail: resolvedCheckoutEmail,
          currency: bagCurrency,
          couponCode: appliedCoupon?.code,
          idempotencyKey,
        });
        if (!proxyResult.ok || !proxyResult.checkoutUrl) {
          const failureReason =
            proxyResult.error || 'Payment gateway did not return a checkout URL. Try another payment method.';
          setCheckoutError(failureReason);
          setSubmittingOrder(false);
          submitOrderInFlightRef.current = false;
          return;
        }
        if (proxyResult.checkoutUrl && typeof window !== 'undefined') {
          try {
            window.sessionStorage.setItem(
              PENDING_COMMERCE_CHECKOUT_KEY,
              JSON.stringify({
                storeId: upstreamStoreId,
                storeName: orderStore.name,
                clearBag: true,
                createdAtMs: Date.now(),
              })
            );
          } catch {
            // ignore sessionStorage write errors
          }
          window.location.assign(proxyResult.checkoutUrl);
          return;
        }
      }

      if (paymentMethod === 'cod' && !codConfirmed) {
        setCheckoutError('Please check the Cash on Delivery confirmation box before placing your order.');
        return;
      }

      if (isFirebaseBacked && proxyStatus?.upstreamConfigured && (paymentMethod === 'cod' || paymentMethod === 'wallet')) {
        const upstreamStoreId = orderStore.externalStoreId || orderStore.id;
        const offlineRes = await createUpstreamOfflineOrder({
          storeId: upstreamStoreId,
          customerName: shippingName.trim(),
          customerEmail: resolvedCheckoutEmail,
          paymentMethod,
          codConfirmed: paymentMethod === 'cod' ? codConfirmed : undefined,
          shippingCents,
          note: orderNote,
          couponCode: appliedCoupon?.code,
          shippingAddress: {
            name: shippingName.trim(),
            phone: shippingPhone.trim(),
            address: shippingAddress.trim(),
            city: shippingCity.trim(),
            country: countryName,
            countryCode,
            ...(shippingState.trim() ? { state: shippingState.trim() } : {}),
            ...(shippingPostalCode.trim() ? { postalCode: shippingPostalCode.trim() } : {}),
          },
          items: bagItems.map((i) => ({
            productId: i.productId,
            ...(i.variantId ? { variantId: i.variantId } : {}),
            quantity: i.quantity,
          })),
          idempotencyKey,
        });
        if (offlineRes.ok && offlineRes.order) {
          const createdOrder = offlineRes.order;
          setUpstreamOrders((prev) => mergeMarketplaceOrders([createdOrder], prev));
          setConfirmedOrder({
            id: createdOrder.id,
            totalCents: createdOrder.totalCents,
            currency: createdOrder.currency,
            storeName: orderStore.name,
            paymentMethod,
            paymentReference: createdOrder.paymentReference,
            couponCode: appliedCoupon?.code,
            fullOrder: enrichOrderWithStore(createdOrder, orderStore),
          });
          setBagItems([]);
          setCodConfirmed(false);
          setAppliedCoupon(null);
          setCouponInput('');
          setCouponError(null);
          checkoutAttemptKeyRef.current = createCheckoutAttemptKey('ord');
          return;
        }
        // Only fall back to legacy Firestore store if NOT Commerce-backed AND explicitly not found upstream
        if (!shouldFallbackToLegacyFirestoreStore(orderStore, offlineRes.error)) {
          throw new Error(offlineRes.error || 'Unable to submit order to storefront. Please retry shortly.');
        }
      }

      if (isFirebaseBacked) {
        const orderId = await createMarketplaceOrderRecord({
          orderId: idempotencyKey,
          buyerUid: profile.uid,
          buyerName: profile.displayName || shippingName,
          buyerEmail: resolvedCheckoutEmail,
          storeId: orderStore.id,
          storeName: orderStore.name,
          storeLegalName: orderStore.legalName,
          storeAddress: orderStore.address || orderStore.location,
          storeEmail: orderStore.email,
          storePhone: orderStore.phone,
          storeTaxId: orderStore.taxId,
          storeLogoUrl: orderStore.logoUrl,
          storeOwnerUid: orderStore.ownerUid || profile.uid,
          storeBusinessProfileId: orderStore.businessProfileId,
          items: bagItems,
          shippingCents,
          currency: bagCurrency,
          paymentMethod,
          shippingName,
          shippingPhone,
          shippingAddress,
          shippingCity,
          shippingCountry: countryName,
          shippingCountryCode: countryCode,
          shippingState,
          shippingPostalCode,
          note: orderNote,
        });

        const createdFullOrder: MarketplaceOrder = {
          id: orderId,
          buyerUid: profile.uid,
          buyerName: profile.displayName || shippingName,
          buyerEmail: resolvedCheckoutEmail,
          buyerPhone: shippingPhone,
          storeId: orderStore.id,
          storeName: orderStore.name,
          storeLegalName: orderStore.legalName,
          storeAddress: orderStore.address || orderStore.location,
          storeEmail: orderStore.email,
          storePhone: orderStore.phone,
          storeTaxId: orderStore.taxId,
          storeLogoUrl: orderStore.logoUrl,
          storeOwnerUid: orderStore.ownerUid || profile.uid,
          storeBusinessProfileId: orderStore.businessProfileId,
          items: bagItems.map((i) => ({
            productId: i.productId,
            title: i.title,
            priceCents: i.priceCents,
            quantity: i.quantity,
            imageUrl: i.imageUrl,
            sku: i.sku,
            planPeriod: i.planPeriod,
          })),
          subtotalCents: bagSubtotalCents,
          shippingCents,
          totalCents: bagTotalCents,
          currency: bagCurrency,
          paymentMethod,
          paymentStatus: 'pending',
          status: 'PENDING',
          shippingName,
          shippingPhone,
          shippingAddress,
          shippingCity,
          shippingCountry: countryName,
          shippingCountryCode: countryCode,
          shippingState,
          shippingPostalCode,
          note: orderNote,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };

        setConfirmedOrder({
          id: orderId,
          totalCents: bagTotalCents,
          currency: bagCurrency,
          storeName: orderStore.name,
          paymentMethod,
          fullOrder: createdFullOrder,
        });
        setBagItems([]);
        checkoutAttemptKeyRef.current = createCheckoutAttemptKey('ord');
      } else {
        const localOrder: MarketplaceOrder = {
          id: `ord_local_${Date.now().toString(36)}`,
          buyerUid: profile.uid,
          buyerName: profile.displayName || shippingName,
          buyerEmail: resolvedCheckoutEmail,
          buyerPhone: shippingPhone,
          storeId: orderStore.id,
          storeName: orderStore.name,
          storeLegalName: orderStore.legalName,
          storeAddress: orderStore.address || orderStore.location,
          storeEmail: orderStore.email,
          storePhone: orderStore.phone,
          storeTaxId: orderStore.taxId,
          storeLogoUrl: orderStore.logoUrl,
          storeOwnerUid: orderStore.ownerUid || profile.uid,
          storeBusinessProfileId: orderStore.businessProfileId,
          items: bagItems.map((i) => ({
            productId: i.productId,
            title: i.title,
            priceCents: i.priceCents,
            quantity: i.quantity,
            imageUrl: i.imageUrl,
            sku: i.sku,
            planPeriod: i.planPeriod,
          })),
          subtotalCents: bagSubtotalCents,
          shippingCents,
          totalCents: bagTotalCents,
          currency: bagCurrency,
          paymentMethod,
          paymentStatus: 'pending',
          status: 'PENDING',
          shippingName,
          shippingPhone,
          shippingAddress,
          shippingCity,
          shippingCountry: countryName,
          shippingCountryCode: countryCode,
          shippingState,
          shippingPostalCode,
          note: orderNote,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };
        const nextLocal = saveLocalPreviewOrder(profile.uid, localOrder);
        setLocalPreviewOrders(nextLocal);
        setConfirmedOrder({
          id: localOrder.id,
          totalCents: bagTotalCents,
          currency: bagCurrency,
          storeName: orderStore.name,
          paymentMethod,
          fullOrder: localOrder,
        });
        setCodConfirmed(false);
        setBagItems([]);
        checkoutAttemptKeyRef.current = createCheckoutAttemptKey('ord');
      }
    } catch (err) {
      setCheckoutError(
        err instanceof Error ? err.message : 'Unable to place order right now.'
      );
    } finally {
      submitOrderInFlightRef.current = false;
      setSubmittingOrder(false);
    }
  };

  const handleShareListing = async (product: MarketplaceProduct) => {
    const shareText = `${product.title} · ${formatCurrencyCents(product.priceCents, product.currency)} on Looma Marketplace`;
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/?tab=marketplace&store=${encodeURIComponent(product.storeSlug)}`
        : '';
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: product.title, text: shareText, url: shareUrl });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard && shareUrl) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        setToastNotice('Listing link copied to clipboard.');
      }
    } catch {
      // ignore cancelled share sheet
    }
  };



  const handleMarkSoldOrDelete = async (product: MarketplaceProduct) => {
    if (!canUseBusinessSellerTools) {
      setToastNotice('Managing storefront listings is only available for Business accounts.');
      return;
    }
    try {
      if (isFirebaseBacked) {
        await deleteMarketplaceProductRecord(product.id);
      }
      setUpstreamProducts((prev) => prev.filter((p) => p.id !== product.id));
      setFirestoreProducts((prev) => prev.filter((p) => p.id !== product.id));
      setToastNotice(`Removed "${product.title}" from Marketplace.`);
      if (selectedProductId === product.id) {
        setSelectedProductId(null);
        setSubView('home');
      }
    } catch (err) {
      setToastNotice(
        err instanceof Error ? err.message : 'Unable to remove listing.'
      );
    }
  };

  if (!marketplaceEnabled) {
    return (
      <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
        <Store className="w-8 h-8 mx-auto text-slate-400 mb-3" aria-hidden="true" />
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Marketplace is currently paused
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Administrators have temporarily paused storefront browsing. Check back shortly.
        </p>
      </div>
    );
  }

  return (
    <LoomaMapsProvider regionCode={selectedCountry}>
      <div
        data-testid="marketplace-fullscreen-container"
        className="w-full min-h-[calc(100dvh-3.5rem)] md:min-h-[calc(100dvh-4rem)] bg-white dark:bg-slate-950 flex flex-col pb-20 md:pb-8"
      >
      {/* Subtle floating action notice */}
      {toastNotice && subView !== 'checkout' && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-3">
          <div
            role="status"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-4 py-2.5 flex items-center justify-between gap-3 text-xs font-medium text-slate-800 dark:text-slate-200"
          >
            <span>{toastNotice}</span>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setToastNotice(null);
                  setBagOpen(true);
                }}
                className="text-blue-600 dark:text-blue-400 font-semibold hover:underline cursor-pointer whitespace-nowrap"
              >
                Open Bag ({bagCount})
              </button>
              <button
                type="button"
                onClick={() => setToastNotice(null)}
                aria-label="Dismiss notice"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {loadError && (
        <div className="px-4 sm:px-6 lg:px-8 pt-3">
          <div
            role="alert"
            className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-xs text-rose-700 dark:text-rose-300"
          >
            {loadError}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUBVIEW: CHANGE CATEGORY (Screenshot 1)                             */}
      {/* =================================================================== */}
      {subView === 'categories' && (
        <div className="w-full flex-1 bg-white dark:bg-slate-950">
          <div className="px-4 sm:px-6 lg:px-8 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
            <button
              type="button"
              onClick={navigateBack}
              aria-label="Back to Marketplace"
              className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" aria-hidden="true" />
            </button>
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Change Category
            </h1>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <div>
              <button
                type="button"
                onClick={() => {
                  setLocalOnly((prev) => !prev);
                  setSelectedCategory('All');
                  setSubView('home');
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer text-left"
              >
                <div className="flex items-center gap-3.5">
                  <span className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0">
                    <MapPin className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    Local listings {marketLocation ? `(${marketLocation})` : ''}
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-blue-600 text-white text-xs font-semibold whitespace-nowrap shrink-0">
                  {localOnly ? 'Active' : 'New'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSelectedStoreId('all');
                  setLocalOnly(false);
                  setSearchQuery('');
                  setSubView('home');
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer text-left"
              >
                <div className="flex items-center gap-3.5">
                  <span className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0">
                    <Store className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    All listings &amp; storefronts ({stores.length})
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
              </button>
            </div>

            {stores.length > 0 && (
              <div className="py-2">
                <h2 className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Verified Storefronts
                </h2>
                <div className="flex gap-2 px-4 py-1.5 overflow-x-auto no-scrollbar">
                  {stores.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setSelectedStoreId(st.id);
                        setSelectedCategory('All');
                        setSubView('home');
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <AvatarFallback src={st.logoUrl} name={st.name} sizeClass="w-5 h-5" textClass="text-[10px]" />
                      <span>{st.name}</span>
                      {st.verified && <VerifiedBadge size={14} />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="py-2">
              <h2 className="px-4 py-2 text-base font-bold text-slate-900 dark:text-white">
                Top categories
              </h2>
              {TOP_MARKETPLACE_CATEGORIES.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.name);
                    setSelectedStoreId('all');
                    setSubView('home');
                  }}
                  className={`w-full px-4 py-3 flex items-center gap-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer text-left ${
                    selectedCategory === cat.name ? 'bg-blue-50/70 dark:bg-blue-950/30' : ''
                  }`}
                >
                  <span className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-800 dark:text-slate-200 shrink-0">
                    <CategoryIcon iconKey={cat.iconKey} className="w-5 h-5" />
                  </span>
                  <span className="text-sm font-medium text-slate-900 dark:text-white">
                    {cat.name}
                  </span>
                </button>
              ))}
            </div>

            <div className="py-2">
              <h2 className="px-4 py-2 text-base font-bold text-slate-900 dark:text-white">
                All categories
              </h2>
              {ALL_MARKETPLACE_CATEGORIES.map((cat) => (
                <button
                  key={`all_${cat.name}`}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.name);
                    setSelectedStoreId('all');
                    setSubView('home');
                  }}
                  className={`w-full px-4 py-3 flex items-center gap-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer text-left ${
                    selectedCategory === cat.name ? 'bg-blue-50/70 dark:bg-blue-950/30' : ''
                  }`}
                >
                  <span className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-800 dark:text-slate-200 shrink-0">
                    <CategoryIcon iconKey={cat.iconKey} className="w-5 h-5" />
                  </span>
                  <span className="text-sm font-medium text-slate-900 dark:text-white">
                    {cat.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUBVIEW: SEARCH MARKETPLACE (Screenshot 2)                          */}
      {/* =================================================================== */}
      {subView === 'search' && (
        <div className="w-full flex-1 bg-white dark:bg-slate-950 flex flex-col">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = searchDraft.trim();
              if (clean) {
                setRecentSearches((prev) => upsertRecentSearch(prev, clean));
              }
              setSearchQuery(clean);
              setSubView('home');
            }}
            className="px-3 sm:px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={navigateBack}
              aria-label="Back to Marketplace"
              className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-6 h-6" aria-hidden="true" />
            </button>
            <div className="relative flex-1">
              <input
                type="search"
                autoFocus
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                placeholder="What do you want to buy?"
                className="w-full min-h-[42px] pl-4 pr-9 rounded-full bg-slate-100 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              {searchDraft && (
                <button
                  type="button"
                  onClick={() => setSearchDraft('')}
                  aria-label="Clear search text"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <button
              type="submit"
              aria-label="Search Marketplace"
              className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <Search className="w-5 h-5" aria-hidden="true" />
            </button>
          </form>

          {!searchDraft.trim() ? (
            <div className="p-4 sm:p-6 space-y-8">
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Recent Searches
                  </h2>
                  {recentSearches.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setRecentSearches([])}
                      className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {recentSearches.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-2">
                    Your recent marketplace searches will appear here.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {recentSearches.map((term) => (
                      <div
                        key={term}
                        className="flex items-center justify-between gap-3 py-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSearchDraft(term);
                            setSearchQuery(term);
                            setRecentSearches((prev) => upsertRecentSearch(prev, term));
                            setSubView('home');
                          }}
                          className="flex-1 flex items-center gap-3 text-left text-sm text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                        >
                          <Clock className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                          <span className="truncate">{term}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRecentSearches((prev) => removeRecentSearch(prev, term))
                          }
                          aria-label={`Remove recent search ${term}`}
                          className="min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Saved Searches
                </h2>
                {savedSearches.length === 0 ? (
                  <div className="py-8 flex flex-col items-center justify-center text-center max-w-xs mx-auto space-y-3">
                    <div className="relative w-16 h-16 flex items-center justify-center">
                      <svg viewBox="0 0 64 64" className="w-16 h-16" aria-hidden="true">
                        <path
                          d="M16 10 H40 L48 18 V52 H16 Z"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          className="text-slate-700 dark:text-slate-300"
                        />
                        <circle
                          cx="37"
                          cy="37"
                          r="12"
                          className="fill-blue-400/35 stroke-blue-600"
                          strokeWidth="2.5"
                        />
                        <line
                          x1="46"
                          y1="46"
                          x2="56"
                          y2="56"
                          className="stroke-blue-600"
                          strokeWidth="4"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                      You don&apos;t have any saved searches. Try searching for something new.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {savedSearches.map((term) => (
                      <div
                        key={term}
                        className="inline-flex items-center gap-1 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 pl-3 pr-1.5 py-1"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSearchDraft(term);
                            setSearchQuery(term);
                            setSubView('home');
                          }}
                          className="text-xs font-semibold text-blue-700 dark:text-blue-300 cursor-pointer"
                        >
                          {term}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSavedSearches((prev) => toggleStringListItem(prev, term))
                          }
                          aria-label={`Remove saved search ${term}`}
                          className="w-5 h-5 rounded-full flex items-center justify-center text-blue-500 hover:bg-blue-100 dark:hover:bg-blue-900 cursor-pointer"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          ) : (
            <div className="p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <p className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                  {searchLiveResults.length} results for &ldquo;{searchDraft.trim()}&rdquo;
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const clean = searchDraft.trim();
                      setSavedSearches((prev) => toggleStringListItem(prev, clean));
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer flex items-center gap-1.5"
                  >
                    <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                    {savedSearches.includes(searchDraft.trim())
                      ? 'Saved search'
                      : 'Save search'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const clean = searchDraft.trim();
                      if (clean) {
                        setRecentSearches((prev) => upsertRecentSearch(prev, clean));
                      }
                      setSearchQuery(clean);
                      setSubView('home');
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Apply to feed
                  </button>
                </div>
              </div>

              {searchLiveResults.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  No listings match &ldquo;{searchDraft.trim()}&rdquo;. Try another keyword.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5">
                  {searchLiveResults.map((prod) => (
                    <ProductSquareTile
                      key={prod.id}
                      product={prod}
                      bagQuantity={bagQuantityByProductId[prod.id] || 0}
                      onQuickAdd={(p) => handleAddToBag(p, 1)}
                      onSelect={(p) => {
                        setRecentSearches((prev) =>
                          upsertRecentSearch(prev, searchDraft.trim())
                        );
                        openListingDetail(p);
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SUBVIEW: MARKETPLACE INBOX (Selling | Buying)                       */}
      {/* =================================================================== */}
      {subView === 'inbox' && (
        <div
          data-testid="marketplace-inbox-view"
          className="w-full flex-1 bg-white dark:bg-slate-950 flex flex-col"
        >
          {/* Header: Back Chevron + Centered Title */}
          <div className="px-3 sm:px-4 py-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={navigateBack}
              aria-label="Back to Marketplace"
              className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-6 h-6" aria-hidden="true" />
            </button>
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Inbox
            </h1>
            <div className="w-10 shrink-0" aria-hidden="true" />
          </div>

          {/* Primary Role Tabs: Selling | Buying (Selling is business-only) */}
          <div
            role="tablist"
            aria-label="Marketplace inbox role"
            className={`grid ${
              canUseBusinessSellerTools ? 'grid-cols-2' : 'grid-cols-1'
            } border-b border-slate-200 dark:border-slate-800`}
          >
            {(canUseBusinessSellerTools
              ? (['selling', 'buying'] as MarketplaceInboxRole[])
              : (['buying'] as MarketplaceInboxRole[])
            ).map((role) => {
              const isActive = inboxRole === role;
              const label = role === 'selling' ? 'Selling' : 'Buying';
              return (
                <button
                  key={role}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setInboxRole(role)}
                  className={`relative min-h-[46px] px-4 py-2.5 text-[15px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <span>{label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2.5px] bg-blue-600 dark:bg-blue-400"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Interactive Status Filter Row */}
          <div className="px-4 py-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {MARKETPLACE_INBOX_FILTERS.map((f) => {
              const isActive = inboxFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setInboxFilter(f.id)}
                  className={`min-h-[38px] px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {/* Chats & Orders List OR Empty State */}
          {inboxEntries.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center px-6 py-20 text-center">
              <svg
                viewBox="0 0 112 84"
                className="w-24 h-[72px] select-none"
                aria-hidden="true"
              >
                {/* Open blue envelope flap & side rails matching reference */}
                <path
                  d="M14 26 L56 4 L98 26 L98 76 C98 78.2 96.2 80 94 80 L18 80 C15.8 80 14 78.2 14 76 Z"
                  fill="#7BB5FF"
                />
                {/* Inner darker pocket */}
                <path
                  d="M18 28 L94 28 L94 58 L18 58 Z"
                  fill="#2C7DF7"
                />
                {/* Top vertical inbox letter accents */}
                <rect x="23" y="6" width="3.5" height="24" rx="1.5" fill="#111827" />
                <rect x="85.5" y="6" width="3.5" height="24" rx="1.5" fill="#111827" />
                {/* Left & right side folds */}
                <path d="M14 26 L56 54 L14 78 Z" fill="#6AA8FA" />
                <path d="M98 26 L56 54 L98 78 Z" fill="#5B9CF7" />
                {/* Bottom fold triangle */}
                <path
                  d="M14 78 L56 49 L98 78 C96.8 79.3 95.3 80 93.5 80 L18.5 80 C16.7 80 15.2 79.3 14 78 Z"
                  fill="#4C93FA"
                />
              </svg>
              <p className="mt-4 text-xl font-bold text-slate-600 dark:text-slate-300 tracking-tight">
                No chats
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {inboxEntries.map((entry) => {
                const order = entry.order;
                const canSellerMarkPaid =
                  canUseBusinessSellerTools &&
                  entry.role === 'selling' &&
                  order &&
                  order.paymentStatus === 'pending' &&
                  order.status !== 'CANCELLED' &&
                  order.status !== 'DELIVERED';
                const canSellerMarkShipped =
                  canUseBusinessSellerTools &&
                  entry.role === 'selling' &&
                  order &&
                  (order.status === 'PENDING' || order.status === 'CONFIRMED');
                const canSellerMarkDelivered =
                  canUseBusinessSellerTools &&
                  entry.role === 'selling' &&
                  order &&
                  order.status === 'SHIPPED';

                return (
                  <div
                    key={entry.key}
                    className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        void handleOpenInboxChat(entry.partnerUid, entry.thread?.id)
                      }
                      className="flex items-start gap-3 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <AvatarFallback
                        src={entry.partnerAvatar}
                        name={entry.partnerName}
                        sizeClass="w-12 h-12"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 min-w-0">
                            <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {entry.partnerName}
                            </span>
                            {entry.partnerVerified && <VerifiedBadge size={14} />}
                          </div>
                          {entry.updatedAtMs > 0 && (
                            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                              {new Date(entry.updatedAtMs).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                          {entry.listingTitle}
                          {order ? (
                            <>
                              <span className="mx-1 text-slate-400" aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {formatCurrencyCents(order.totalCents, order.currency)}
                              </span>
                            </>
                          ) : null}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {entry.subtitle}
                        </p>
                        {order && (
                          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pt-0.5">
                            <span>
                              {order.paymentStatus === 'paid'
                                ? 'Paid'
                                : order.paymentStatus === 'refunded'
                                  ? 'Refunded'
                                  : 'Pending payment'}
                            </span>
                            <span className="mx-1" aria-hidden="true">·</span>
                            <span>
                              {order.status === 'PENDING' || order.status === 'CONFIRMED'
                                ? 'To be shipped'
                                : order.status === 'SHIPPED'
                                  ? 'Shipped'
                                  : order.status === 'DELIVERED'
                                    ? 'Delivered'
                                    : 'Cancelled'}
                            </span>
                          </p>
                        )}
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0 pl-15 sm:pl-0">
                      {canSellerMarkPaid && order && (
                        <button
                          type="button"
                          disabled={updatingInboxOrderId === order.id}
                          onClick={() =>
                            void handleSellerOrderUpdate(
                              order.id,
                              {
                                paymentStatus: 'paid',
                                status: order.status === 'PENDING' ? 'CONFIRMED' : order.status,
                              },
                              'Order marked as paid.'
                            )
                          }
                          className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                        >
                          Mark paid
                        </button>
                      )}
                      {canSellerMarkShipped && order && (
                        <button
                          type="button"
                          disabled={updatingInboxOrderId === order.id}
                          onClick={() =>
                            void handleSellerOrderUpdate(
                              order.id,
                              { status: 'SHIPPED' },
                              'Order marked as shipped.'
                            )
                          }
                          className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                        >
                          Mark shipped
                        </button>
                      )}
                      {canSellerMarkDelivered && order && (
                        <button
                          type="button"
                          disabled={updatingInboxOrderId === order.id}
                          onClick={() =>
                            void handleSellerOrderUpdate(
                              order.id,
                              { status: 'DELIVERED' },
                              'Order marked as delivered.'
                            )
                          }
                          className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                        >
                          Mark delivered
                        </button>
                      )}
                      {entry.role === 'buying' && order && canBuyerCancelOrder(order) && (
                        <button
                          type="button"
                          disabled={orderActionSubmittingId === order.id}
                          onClick={() => setPendingOrderAction({ type: 'cancel', order })}
                          className="min-h-[36px] px-3 rounded-lg border border-rose-200 dark:border-rose-900 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                        >
                          Cancel
                        </button>
                      )}
                      {entry.role === 'buying' && order && canBuyerDeleteOrder(order) && (
                        <button
                          type="button"
                          disabled={orderActionSubmittingId === order.id}
                          onClick={() => setPendingOrderAction({ type: 'delete', order })}
                          aria-label={`Delete order #${order.id.slice(-8).toUpperCase()}`}
                          className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50 cursor-pointer whitespace-nowrap inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void handleOpenInboxChat(entry.partnerUid, entry.thread?.id)
                        }
                        className="min-h-[36px] px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Chat
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SUBVIEW: LISTING DETAIL / PDP (Screenshots 3 & 5)                   */}
      {/* =================================================================== */}
      {subView === 'detail' && selectedProduct && selectedProductSeller && (
        <div className="w-full flex-1 bg-white dark:bg-slate-950">
          {/* Sticky PDP Subheader */}
          <div className="border-b border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md sticky top-0 z-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={navigateBack}
                  aria-label="Back to Marketplace"
                  className="min-h-[40px] px-2 -ml-2 rounded-lg inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer shrink-0"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Back</span>
                </button>
                <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">/</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline truncate">
                  {selectedProduct.category}
                </span>
                <span className="text-slate-300 dark:text-slate-700 hidden md:inline" aria-hidden="true">/</span>
                <h1 className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate hidden md:block">
                  {selectedProduct.title}
                </h1>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateTo('search')}
                  aria-label="Search Marketplace"
                  className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setBagOpen(true)}
                  aria-label="Open Shopping Bag"
                  className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Bag</span>
                  {bagCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[11px] font-bold tabular-nums">
                      {bagCount}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>

          {(() => {
            const images = resolveListingImages(selectedProduct);
            const isSaved = savedListingIds.includes(selectedProduct.id);
            const hasAlert = alertListingIds.includes(selectedProduct.id);
            const isSelf = selectedProduct.ownerUid === profile.uid;
            const isSellerFollowed = followedUserIds.includes(selectedProduct.ownerUid);
            const listingLocation =
              selectedProduct.location ||
              selectedProductSeller.location ||
              marketLocation;

            return (
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                {/* Left Column: Multi-Image Gallery */}
                <div className="lg:col-span-7 lg:sticky lg:top-20 space-y-4">
                  <GalleryGrid
                    images={images}
                    title={selectedProduct.title}
                    onOpenLightbox={(idx) => setLightboxIndex(idx)}
                  />
                </div>

                {/* Right Column: Contiguous Purchase Module + Seller */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        <span>{selectedProduct.storeName}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{selectedProduct.category}</span>
                        {selectedProduct.condition && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{selectedProduct.condition}</span>
                          </>
                        )}
                      </p>
                      <h2 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
                        {selectedProduct.title}
                      </h2>
                      <div className="pt-1 flex items-baseline gap-3 tabular-nums">
                        <span className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                          {formatCurrencyCents(selectedProduct.priceCents, selectedProduct.currency)}
                        </span>
                        {typeof selectedProduct.compareAtPriceCents === 'number' &&
                          selectedProduct.compareAtPriceCents > selectedProduct.priceCents && (
                            <span className="text-sm text-slate-400 line-through">
                              {formatCurrencyCents(
                                selectedProduct.compareAtPriceCents,
                                selectedProduct.currency
                              )}
                            </span>
                          )}
                        <span
                          className={`ml-auto text-xs font-semibold ${
                            selectedProduct.stock > 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {selectedProduct.stock > 0
                            ? `${selectedProduct.stock} in stock`
                            : 'Sold out'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatListingTimestamp(selectedProduct.createdAtMs)}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{listingLocation}</span>
                      </p>
                    </div>

                    {/* Quantity + Primary Purchase Buttons */}
                    <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2.5">
                        <div className="inline-flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
                          <button
                            type="button"
                            onClick={() => setPdpQty((q) => Math.max(1, q - 1))}
                            aria-label="Decrease quantity"
                            className="min-h-[44px] w-10 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <span className="w-8 text-center text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                            {pdpQty}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setPdpQty((q) => Math.min(Math.max(1, selectedProduct.stock), q + 1))
                            }
                            aria-label="Increase quantity"
                            className="min-h-[44px] w-10 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        {(() => {
                          const selectedBagQty =
                            bagQuantityByProductId[selectedProduct.id] || 0;
                          const inBag = selectedBagQty > 0;
                          return (
                            <button
                              type="button"
                              disabled={selectedProduct.stock === 0}
                              onClick={() => handleAddToBag(selectedProduct, pdpQty)}
                              className={`flex-1 min-h-[46px] px-5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-1.5 ${
                                inBag
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                  : 'bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900'
                              }`}
                            >
                              {selectedProduct.stock === 0 ? (
                                'Out of Stock'
                              ) : inBag ? (
                                <>
                                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                                  <span>In Bag ({selectedBagQty}) · Add More</span>
                                </>
                              ) : (
                                'Add to Bag'
                              )}
                            </button>
                          );
                        })()}
                      </div>

                      {(bagQuantityByProductId[selectedProduct.id] || 0) > 0 && (
                        <div
                          data-testid="listing-in-bag-indicator"
                          className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300"
                        >
                          <span className="inline-flex items-center gap-1.5 font-semibold">
                            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>
                              Added to bag ({bagQuantityByProductId[selectedProduct.id]} in bag)
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setBagOpen(true)}
                            className="font-semibold underline underline-offset-2 hover:text-emerald-950 dark:hover:text-emerald-100 cursor-pointer shrink-0"
                          >
                            View Bag
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={selectedProduct.stock === 0}
                        onClick={() => handleBuyNow(selectedProduct, pdpQty)}
                        className="w-full min-h-[46px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
                      >
                        <span>Buy Now &amp; Checkout</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 pt-1">
                        <ShieldCheck
                          className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Verified stock · Secure storefront checkout</span>
                      </p>
                    </div>
                  </div>

                  {/* Send Seller a Message Card */}
                  <QuickMessageCard
                    sellerName={selectedProductSeller.displayName}
                    isSelf={isSelf}
                    isAuthorized={isAuthorized}
                    onRequireAuth={onRequireAuth}
                    onSend={async (msg) => {
                      const priceFormatted = formatCurrencyCents(
                        selectedProduct.priceCents,
                        selectedProduct.currency
                      );
                      const matchedBiz = resolveBusinessForProductOrSeller(
                        selectedProduct,
                        selectedProduct.ownerUid
                      );
                      if (matchedBiz && onMessageBusiness) {
                        await onMessageBusiness(matchedBiz, msg, {
                          id: selectedProduct.id,
                          title: selectedProduct.title,
                          priceFormatted,
                          imageUrl: selectedProduct.imageUrl,
                          priceCents: selectedProduct.priceCents,
                          currency: selectedProduct.currency,
                          storeSlug: selectedProduct.storeSlug,
                        });
                      } else {
                        await onMessageSeller(selectedProduct.ownerUid, msg, {
                          id: selectedProduct.id,
                          title: selectedProduct.title,
                          priceFormatted,
                          storeName: selectedProduct.storeName,
                          storeSlug: selectedProduct.storeSlug,
                        });
                      }
                      recordMarketplaceThreadHint({
                        partnerUid: selectedProduct.ownerUid,
                        role: 'buying',
                        listingId: selectedProduct.id,
                        listingTitle: `${selectedProduct.title} · ${priceFormatted}`,
                        priceFormatted,
                        updatedAtMs: Date.now(),
                      });
                    }}
                    onOpenInbox={() => {
                      if (onOpenInbox) {
                        onOpenInbox();
                        return;
                      }
                      setInboxRole('buying');
                      navigateTo('inbox');
                    }}
                  />

                  {/* 5 Circular Quick Actions Row (Screenshot 3 & 5) */}
                  <div className="relative grid grid-cols-5 gap-1 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAlertListingIds((prev) =>
                          toggleStringListItem(prev, selectedProduct.id)
                        );
                        setToastNotice(
                          hasAlert
                            ? 'Price drop alerts paused for this item.'
                            : 'Price & restock alerts enabled.'
                        );
                      }}
                      className="flex flex-col items-center gap-1.5 cursor-pointer group"
                    >
                      <span
                        className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
                          hasAlert
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 group-hover:bg-slate-200 dark:group-hover:bg-slate-700'
                        }`}
                      >
                        <Bell className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Alert
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={isSelf}
                      onClick={async () => {
                        if (!isAuthorized) {
                          onRequireAuth?.();
                          return;
                        }
                        if (isSelf) return;
                        const priceFormatted = formatCurrencyCents(
                          selectedProduct.priceCents,
                          selectedProduct.currency
                        );
                        const defaultQuestion = `Hi, is "${selectedProduct.title}" still available?`;
                        recordMarketplaceThreadHint({
                          partnerUid: selectedProduct.ownerUid,
                          role: 'buying',
                          listingId: selectedProduct.id,
                          listingTitle: `${selectedProduct.title} · ${priceFormatted}`,
                          updatedAtMs: Date.now(),
                        });
                        const matchedBiz = resolveBusinessForProductOrSeller(
                          selectedProduct,
                          selectedProduct.ownerUid
                        );
                        if (matchedBiz && onMessageBusiness) {
                          await onMessageBusiness(
                            matchedBiz,
                            defaultQuestion,
                            {
                              id: selectedProduct.id,
                              title: selectedProduct.title,
                              priceFormatted,
                              imageUrl: selectedProduct.imageUrl,
                              priceCents: selectedProduct.priceCents,
                              currency: selectedProduct.currency,
                              storeSlug: selectedProduct.storeSlug,
                            }
                          );
                        } else {
                          await onMessageSeller(selectedProduct.ownerUid, defaultQuestion, {
                            id: selectedProduct.id,
                            title: selectedProduct.title,
                            priceFormatted,
                            storeName: selectedProduct.storeName,
                            storeSlug: selectedProduct.storeSlug,
                          });
                        }
                      }}
                      className="flex flex-col items-center gap-1.5 cursor-pointer group disabled:opacity-40"
                    >
                      <span className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 group-hover:bg-slate-200 dark:group-hover:bg-slate-700 flex items-center justify-center transition-colors">
                        <MessageCircle className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Message
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSavedListingIds((prev) =>
                          toggleStringListItem(prev, selectedProduct.id)
                        );
                        setToastNotice(
                          isSaved ? 'Removed from Saved listings.' : 'Saved to your Marketplace account.'
                        );
                      }}
                      className="flex flex-col items-center gap-1.5 cursor-pointer group"
                    >
                      <span
                        className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
                          isSaved
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 group-hover:bg-slate-200 dark:group-hover:bg-slate-700'
                        }`}
                      >
                        <Bookmark className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {isSaved ? 'Saved' : 'Save'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleShareListing(selectedProduct)}
                      className="flex flex-col items-center gap-1.5 cursor-pointer group"
                    >
                      <span className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 group-hover:bg-slate-200 dark:group-hover:bg-slate-700 flex items-center justify-center transition-colors">
                        <Share2 className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Share
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDetailMoreMenuOpen((prev) => !prev)}
                      className="flex flex-col items-center gap-1.5 cursor-pointer group"
                    >
                      <span className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 group-hover:bg-slate-200 dark:group-hover:bg-slate-700 flex items-center justify-center transition-colors">
                        <MoreHorizontal className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        More
                      </span>
                    </button>

                    {detailMoreMenuOpen && (
                      <div className="absolute right-0 top-16 z-30 w-52 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setDetailMoreMenuOpen(false);
                            openSellerView(selectedProduct.ownerUid);
                          }}
                          className="w-full px-3.5 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800 font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                        >
                          View Seller Storefront
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDetailMoreMenuOpen(false);
                            setBagOpen(true);
                          }}
                          className="w-full px-3.5 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800 font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                        >
                          Open Shopping Bag ({bagCount})
                        </button>
                        {canUseBusinessSellerTools &&
                          (selectedProduct.businessProfileId
                            ? manageableBusinessIds.includes(selectedProduct.businessProfileId)
                            : isSelf) && (
                          <button
                            type="button"
                            onClick={() => {
                              setDetailMoreMenuOpen(false);
                              void handleMarkSoldOrDelete(selectedProduct);
                            }}
                            className="w-full px-3.5 py-2 text-left hover:bg-rose-50 dark:hover:bg-rose-950/50 font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
                          >
                            Remove Listing
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Description Block */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Description
                    </h3>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                      {selectedProduct.description || listingLocation}
                    </p>
                    <div className="pt-1 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>Category: {selectedProduct.category}</span>
                      {selectedProduct.condition && (
                        <span>Condition: {selectedProduct.condition}</span>
                      )}
                      <span className="tabular-nums">
                        {selectedProduct.stock > 0
                          ? `${selectedProduct.stock} in stock`
                          : 'Sold out'}
                      </span>
                    </div>
                  </div>

                  {/* Seller Information Section (Screenshot 5) */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Seller information
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          const matchedBiz = resolveBusinessForProductOrSeller(
                            selectedProduct,
                            selectedProduct.ownerUid
                          );
                          if (matchedBiz && onOpenBusinessProfile) {
                            onOpenBusinessProfile(matchedBiz.slug, 'shop');
                            return;
                          }
                          if (selectedProduct.ownerUid) {
                            openSellerView(selectedProduct.ownerUid);
                          } else {
                            setSelectedStoreId(selectedProduct.storeId);
                            setViewHistory([]);
                            setSubView('home');
                          }
                        }}
                        className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        Seller details
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          const matchedBiz = resolveBusinessForProductOrSeller(
                            selectedProduct,
                            selectedProduct.ownerUid
                          );
                          if (matchedBiz && onOpenBusinessProfile) {
                            onOpenBusinessProfile(matchedBiz.slug, 'shop');
                            return;
                          }
                          if (selectedProduct.ownerUid) {
                            openSellerView(selectedProduct.ownerUid);
                          } else {
                            setSelectedStoreId(selectedProduct.storeId);
                            setViewHistory([]);
                            setSubView('home');
                          }
                        }}
                        className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
                      >
                        <AvatarFallback
                          src={selectedProductSeller.avatarUrl}
                          name={selectedProductSeller.displayName}
                          sizeClass="w-12 h-12"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {selectedProductSeller.displayName}
                            </span>
                            {selectedProductSeller.isVerified && <VerifiedBadge size={14} />}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            Joined Looma in {selectedProductSeller.joinedYear}
                          </p>
                        </div>
                      </button>

                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => void onToggleFollowSeller(selectedProduct.ownerUid)}
                          className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                            isSellerFollowed
                              ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                              : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white'
                          }`}
                        >
                          {isSellerFollowed ? (
                            <>
                              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              Following
                            </>
                          ) : (
                            <>
                              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                              Follow
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <LocationRadiusMapCard
                      locationLabel={listingLocation}
                      radiusKm={radiusKm}
                    />
                  </div>

                  {/* Suggested Storefronts Section (Screenshot 5 bottom) */}
                  {suggestedStorefronts.length > 0 && (
                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Suggested storefronts
                      </h3>
                      <div className="space-y-3">
                        {suggestedStorefronts.map(({ store, activeCount }) => (
                          <div
                            key={store.id}
                            className="flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <AvatarFallback
                                src={store.logoUrl || store.bannerUrl}
                                name={store.name}
                                sizeClass="w-11 h-11"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1">
                                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                    {store.name}
                                  </p>
                                  {store.verified && <VerifiedBadge size={14} />}
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                  {activeCount} {activeCount === 1 ? 'listing' : 'listings'} ·{' '}
                                  {store.category}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedStoreId(store.id);
                                setSelectedCategory('All');
                                setViewHistory([]);
                                setSubView('home');
                              }}
                              className="min-h-[34px] px-4 py-1 rounded-md border border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-500 text-xs font-bold hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer whitespace-nowrap shrink-0"
                            >
                              Visit
                            </button>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateTo('categories')}
                        className="w-full pt-1 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>See all</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {subView === 'detail' && (!selectedProduct || !selectedProductSeller) && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <ShoppingBag className="w-8 h-8 mx-auto text-slate-400" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            This listing is no longer available
          </p>
          <button
            type="button"
            onClick={() => setSubView('home')}
            className="min-h-[38px] px-4 rounded-full bg-blue-600 text-white text-xs font-semibold cursor-pointer"
          >
            Back to Marketplace
          </button>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUBVIEW: MARKETPLACE SELLER PROFILE (Screenshot 4)                  */}
      {/* =================================================================== */}
      {subView === 'seller' && activeSellerProfile && (
        <div className="w-full flex-1 bg-white dark:bg-slate-950">
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={navigateBack}
              aria-label="Back"
              className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" aria-hidden="true" />
            </button>
            <h1 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Marketplace
            </h1>
            <button
              type="button"
              onClick={() => onOpenSellerProfile(activeSellerProfile.uid)}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
            >
              Full Profile
            </button>
          </div>

          {/* Cover & Overlapping Avatar */}
          <div className="relative">
            <div className="h-36 sm:h-44 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              {activeSellerProfile.bannerUrl ? (
                <img
                  src={activeSellerProfile.bannerUrl}
                  alt={activeSellerProfile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-200 via-slate-300 to-slate-200 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800" />
              )}
            </div>
            <div className="-mt-16 flex justify-center">
              <AvatarFallback
                src={activeSellerProfile.avatarUrl}
                name={activeSellerProfile.displayName}
                sizeClass="w-28 h-28"
                textClass="text-2xl"
                ringClass="ring-4 ring-white dark:ring-slate-900 shadow-md"
              />
            </div>
          </div>

          <div className="px-4 sm:px-6 pb-6 pt-3 space-y-6">
            {/* Name & Verified */}
            <div className="text-center space-y-1">
              <div className="flex items-center justify-center gap-1.5">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {activeSellerProfile.displayName}
                </h2>
                {activeSellerProfile.isVerified && <VerifiedBadge size={18} />}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                @{activeSellerProfile.handle}
              </p>
            </div>

            {/* 4 Circular Actions */}
            {(() => {
              const isSelf = activeSellerProfile.uid === profile.uid;
              const isFollowingSeller = followedUserIds.includes(activeSellerProfile.uid);
              return (
                <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
                  <button
                    type="button"
                    disabled={isSelf}
                    onClick={() => void onToggleFollowSeller(activeSellerProfile.uid)}
                    className="flex flex-col items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    <span
                      className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
                        isFollowingSeller
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {isFollowingSeller ? (
                        <UserCheck className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <UserPlus className="w-5 h-5" aria-hidden="true" />
                      )}
                    </span>
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {isFollowingSeller ? 'Following' : 'Follow'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (activeSellerProfile.store) {
                        setSelectedStoreId(activeSellerProfile.store.id);
                        setSelectedCategory('All');
                        setViewHistory([]);
                        setSubView('home');
                      } else {
                        onOpenSellerProfile(activeSellerProfile.uid);
                      }
                    }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer"
                  >
                    <span className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center transition-colors">
                      <Store className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      Storefront
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={isSelf}
                    onClick={async () => {
                      if (!isAuthorized) {
                        onRequireAuth?.();
                        return;
                      }
                      if (isSelf) return;
                      recordMarketplaceThreadHint({
                        partnerUid: activeSellerProfile.uid,
                        role: 'buying',
                        listingTitle: `${activeSellerProfile.displayName} Marketplace`,
                        updatedAtMs: Date.now(),
                      });
                      const matchedBiz = resolveBusinessForProductOrSeller(
                        null,
                        activeSellerProfile.uid
                      );
                      if (matchedBiz && onMessageBusiness) {
                        await onMessageBusiness(matchedBiz);
                      } else {
                        await onMessageSeller(activeSellerProfile.uid, undefined, {
                          id: activeSellerProfile.store?.id || activeSellerProfile.uid,
                          title: `${activeSellerProfile.displayName} Marketplace`,
                          priceFormatted: '',
                          storeName: activeSellerProfile.displayName,
                          storeSlug: activeSellerProfile.store?.slug || activeSellerProfile.handle,
                        });
                      }
                    }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    <span className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center transition-colors">
                      <MessageCircle className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      Message
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const matchedBiz = resolveBusinessForProductOrSeller(
                        null,
                        activeSellerProfile.uid
                      );
                      if (matchedBiz && onOpenBusinessProfile) {
                        onOpenBusinessProfile(matchedBiz.slug);
                      } else {
                        onOpenSellerProfile(activeSellerProfile.uid);
                      }
                    }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer"
                  >
                    <span className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center transition-colors">
                      <MoreHorizontal className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      Profile
                    </span>
                  </button>
                </div>
              );
            })()}

            {/* About Section */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                About
              </h3>
              <div className="space-y-2.5 text-sm text-slate-800 dark:text-slate-200">
                <div className="flex items-center gap-3">
                  <Users className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">
                    {activeSellerProfile.followersCount} followers on Looma
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">
                    Looma member since {activeSellerProfile.joinedYear}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Store className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">
                    {sellerListings.length}{' '}
                    {sellerListings.length === 1 ? 'active listing' : 'active listings'}
                  </span>
                </div>
                {activeSellerProfile.location && (
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                    <span>{activeSellerProfile.location}</span>
                  </div>
                )}
              </div>
              {activeSellerProfile.bio && (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-1">
                  {activeSellerProfile.bio}
                </p>
              )}
            </div>

            {/* Seller's Listings */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {activeSellerProfile.displayName}&apos;s listings
              </h3>
              {sellerListings.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-3">
                  No active listings from this seller right now.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {sellerListings.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3.5 p-2 rounded-xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => openListingDetail(item)}
                        className="flex items-center gap-3.5 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="w-24 h-24 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ShoppingBag className="w-6 h-6 text-slate-400" aria-hidden="true" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {item.title}
                          </p>
                          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                            {formatCurrencyCents(item.priceCents, item.currency)}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {item.category}
                          </p>
                        </div>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Send Seller a Message Card */}
            <QuickMessageCard
              sellerName={activeSellerProfile.displayName}
              isSelf={activeSellerProfile.uid === profile.uid}
              isAuthorized={isAuthorized}
              onRequireAuth={onRequireAuth}
              onSend={async (msg) => {
                const matchedBiz = resolveBusinessForProductOrSeller(
                  null,
                  activeSellerProfile.uid
                );
                if (matchedBiz && onMessageBusiness) {
                  await onMessageBusiness(matchedBiz, msg);
                } else {
                  await onMessageSeller(activeSellerProfile.uid, msg, {
                    id: activeSellerProfile.store?.id || activeSellerProfile.uid,
                    title: `${activeSellerProfile.displayName} Marketplace`,
                    priceFormatted: '',
                    storeName: activeSellerProfile.displayName,
                    storeSlug: activeSellerProfile.store?.slug || activeSellerProfile.handle,
                  });
                }
                recordMarketplaceThreadHint({
                  partnerUid: activeSellerProfile.uid,
                  role: 'buying',
                  listingTitle: `${activeSellerProfile.displayName} Marketplace`,
                  updatedAtMs: Date.now(),
                });
              }}
              onOpenInbox={() => {
                if (onOpenInbox) {
                  onOpenInbox();
                  return;
                }
                setInboxRole('buying');
                navigateTo('inbox');
              }}
            />
          </div>
        </div>
      )}



      {/* =================================================================== */}
      {/* SUBVIEW: MY MARKETPLACE ACCOUNT (Saved & Own Listings)              */}
      {/* =================================================================== */}
      {subView === 'account' && (
        <div className="w-full flex-1 bg-white dark:bg-slate-950 space-y-6 px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={navigateBack}
                aria-label="Back to Marketplace"
                className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" aria-hidden="true" />
              </button>
              <div>
                <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Marketplace Account
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Your saved listings, posted items, and recent orders
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('orders')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Package className="w-4 h-4" aria-hidden="true" />
              Orders ({orders.length})
            </button>
          </div>

          {/* Saved Listings */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Saved listings ({savedProducts.length})
            </h2>
            {savedProducts.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Tap &ldquo;Save&rdquo; on any item to keep track of it here.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {savedProducts.map((prod) => (
                  <ProductSquareTile
                    key={prod.id}
                    product={prod}
                    bagQuantity={bagQuantityByProductId[prod.id] || 0}
                    onQuickAdd={(p) => handleAddToBag(p, 1)}
                    onSelect={openListingDetail}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Your Listings (Business-only) */}
          {canUseBusinessSellerTools && (
            <section className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Your listings ({myListings.length})
                </h2>
              </div>
              {myListings.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No storefront listings published under this business account yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {myListings.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800"
                    >
                      <button
                        type="button"
                        onClick={() => openListingDetail(item)}
                        className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer"
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {item.title}
                          </p>
                          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                            {formatCurrencyCents(item.priceCents, item.currency)}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {item.stock} available
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleMarkSoldOrDelete(item)}
                        aria-label={`Delete ${item.title}`}
                        className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SUBVIEW: ORDERS HISTORY                                             */}
      {/* =================================================================== */}
      {subView === 'orders' && (
        <section
          data-testid="marketplace-orders-view"
          className="max-w-5xl w-full mx-auto flex-1 px-4 sm:px-6 lg:px-8 py-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={navigateBack}
                aria-label="Back to Marketplace"
                className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <div>
                <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  My Marketplace Orders
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Track status, message storefronts, cancel unshipped orders, or clear past orders
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
              {orders.length} {orders.length === 1 ? 'order' : 'orders'}
            </span>
          </div>

          {orders.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
              <Package className="w-8 h-8 mx-auto text-slate-400" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold text-sm text-slate-900 dark:text-white">
                  No orders yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Items you purchase from Looma storefronts will appear here with tracking status.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubView('home')}
                className="min-h-[40px] px-5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
              >
                Browse Marketplace
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const cancellable = canBuyerCancelOrder(order);
                const deletable = canBuyerDeleteOrder(order);
                const busy = orderActionSubmittingId === order.id;
                const statusStyles =
                  order.status === 'DELIVERED'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : order.status === 'SHIPPED'
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                      : order.status === 'CANCELLED'
                        ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                        : order.status === 'REFUNDED'
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                          : order.status === 'CONFIRMED'
                            ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                            : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800';

                return (
                  <article
                    key={order.id}
                    data-testid={`buyer-order-card-${order.id}`}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            {order.storeName} · #{order.id.slice(-8).toUpperCase()}
                          </p>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold uppercase tracking-wide ${statusStyles}`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {new Date(order.createdAtMs).toLocaleDateString()} ·{' '}
                          {order.paymentMethod.toUpperCase()} ({order.paymentStatus})
                          {order.shippingCity ? ` · ${order.shippingCity}` : ''}
                        </p>
                      </div>
                      <span className="font-display text-base font-bold text-slate-900 dark:text-white tabular-nums">
                        {formatCurrencyCents(order.totalCents, order.currency)}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {order.items.map((item, itemIdx) => (
                        <div
                          key={`${item.productId}_${itemIdx}`}
                          className="flex items-center justify-between gap-3 text-xs sm:text-sm"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.title}
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                                <Package className="w-4 h-4 text-slate-400" aria-hidden="true" />
                              </div>
                            )}
                            <span className="text-slate-800 dark:text-slate-200 font-medium truncate">
                              {item.quantity} × {item.title}
                            </span>
                          </div>
                          <span className="text-slate-700 dark:text-slate-300 font-medium tabular-nums shrink-0">
                            {formatCurrencyCents(item.priceCents * item.quantity, order.currency)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {(order.shippingAddress || order.shippingCity) && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {[order.shippingAddress, order.shippingCity, order.shippingCountry]
                            .filter(Boolean)
                            .join(', ')}
                        </span>
                      </p>
                    )}

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          data-testid={`order-receipt-btn-${order.id}`}
                          onClick={() => setReceiptOrder(order)}
                          className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>View Receipt</span>
                        </button>
                        {order.storeOwnerUid && order.storeOwnerUid !== profile.uid && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleOpenInboxChat(order.storeOwnerUid || '')
                            }
                            className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Message seller</span>
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 ml-auto">
                        {isPaidOnlineOrderRequiringRefund(order) && (
                          <button
                            type="button"
                            onClick={() => {
                              if (order.storeOwnerUid && order.storeOwnerUid !== profile.uid) {
                                void handleOpenInboxChat(order.storeOwnerUid);
                                setToastNotice(
                                  `Message ${order.storeName} with order #${order.id.slice(-8).toUpperCase()} to request a refund.`
                                );
                              } else {
                                setToastNotice(
                                  'Paid online orders require a seller-issued refund to cancel.'
                                );
                              }
                            }}
                            className="min-h-[36px] px-3.5 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-950/60 text-xs font-semibold text-amber-800 dark:text-amber-300 cursor-pointer"
                          >
                            Request refund
                          </button>
                        )}
                        {cancellable && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              setPendingOrderAction({ type: 'cancel', order })
                            }
                            className="min-h-[36px] px-3.5 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-xs font-semibold text-rose-700 dark:text-rose-300 disabled:opacity-50 cursor-pointer"
                          >
                            Cancel order
                          </button>
                        )}
                        {deletable && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              setPendingOrderAction({ type: 'delete', order })
                            }
                            className="min-h-[36px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-rose-300 hover:text-rose-600 dark:hover:border-rose-800 dark:hover:text-rose-400 text-xs font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Delete order</span>
                          </button>
                        )}
                        {order.status === 'SHIPPED' && (
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            In transit · cancellation/deletion locked
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* =================================================================== */}
      {/* SUBVIEW: DEDICATED FULL-PAGE SPLIT CHECKOUT                         */}
      {/* =================================================================== */}
      {subView === 'checkout' && (
        <MarketplaceCheckoutView
          storeName={activeBagStore?.name || bagItems[0]?.storeName || 'Looma Storefront'}
          storeLogoUrl={activeBagStore?.logoUrl}
          storeVerified={Boolean(activeBagStore?.verified)}
          bagItems={bagItems}
          bagCurrency={bagCurrency}
          bagSubtotalCents={bagSubtotalCents}
          shippingCents={shippingCents}
          couponDiscountCents={couponDiscountCents}
          bagTotalCents={bagTotalCents}
          shippingName={shippingName}
          onShippingNameChange={setShippingName}
          customerEmail={checkoutEmail}
          onCustomerEmailChange={(value) => {
            checkoutEmailTouchedRef.current = true;
            setCheckoutEmail(value);
          }}
          shippingPhone={shippingPhone}
          onShippingPhoneChange={setShippingPhone}
          shippingAddress={shippingAddress}
          onShippingAddressChange={setShippingAddress}
          shippingCity={shippingCity}
          onShippingCityChange={setShippingCity}
          shippingCountry={shippingCountry}
          onShippingCountryChange={setShippingCountry}
          shippingState={shippingState}
          onShippingStateChange={setShippingState}
          shippingPostalCode={shippingPostalCode}
          onShippingPostalCodeChange={setShippingPostalCode}
          orderNote={orderNote}
          onOrderNoteChange={setOrderNote}
          paymentMethod={paymentMethod}
          onPaymentMethodChange={(nextMethod) => {
            checkoutAttemptKeyRef.current = createCheckoutAttemptKey('ord');
            setPaymentMethod(nextMethod);
          }}
          checkoutConfig={checkoutConfig}
          checkoutConfigLoading={checkoutConfigLoading}
          checkoutConfigError={checkoutConfigError}
          onRetryCheckoutConfig={() => setCheckoutConfigReloadSeq((n) => n + 1)}
          selectedProvider={selectedProvider}
          onSelectedProviderChange={(nextProvider) => {
            checkoutAttemptKeyRef.current = createCheckoutAttemptKey('ord');
            setSelectedProvider(nextProvider);
          }}
          upstreamConfigured={Boolean(isFirebaseBacked && proxyStatus?.upstreamConfigured)}
          couponInput={couponInput}
          onCouponInputChange={(val) => {
            setCouponInput(val);
            if (couponError) setCouponError(null);
          }}
          appliedCoupon={appliedCoupon}
          couponValidating={couponValidating}
          couponError={couponError}
          onApplyCoupon={handleApplyCoupon}
          onRemoveCoupon={handleRemoveCoupon}
          onUpdateQuantity={updateBagQuantity}
          onRemoveItem={(productId) => {
            checkoutAttemptKeyRef.current = createCheckoutAttemptKey('ord');
            setBagItems((prev) => prev.filter((item) => item.productId !== productId));
          }}
          submittingOrder={submittingOrder}
          checkoutError={checkoutError}
          confirmedOrder={confirmedOrder}
          pendingVerification={pendingVerification}
          retryingVerification={retryingVerification}
          onRetryVerification={handleRetryVerification}
          onDismissVerification={handleDismissVerification}
          codConfirmed={codConfirmed}
          onCodConfirmedChange={setCodConfirmed}
          onOpenReceipt={
            confirmedOrder
              ? () => {
                  const matched =
                    confirmedOrder.fullOrder ||
                    orders.find((o) => o.id === confirmedOrder.id) ||
                    null;
                  if (matched) setReceiptOrder(matched);
                }
              : undefined
          }
          onSubmitOrder={handlePlaceOrder}
          onBack={navigateBack}
          onViewOrders={() => {
            setConfirmedOrder(null);
            navigateTo('orders');
          }}
          onContinueShopping={() => {
            setConfirmedOrder(null);
            setSubView('home');
          }}
          accountEmail={accountEmail}
        />
      )}

      {/* =================================================================== */}
      {/* SUBVIEW: MARKETPLACE HOME                                           */}
      {/* =================================================================== */}
      {subView === 'home' && (
        <div className="w-full flex-1 flex flex-col bg-white dark:bg-slate-950">
          {/* Modern Marketplace Header & Workspace Toolbar */}
          <div className="border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-3.5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 min-w-0">
                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('All');
                        setSelectedStoreId('all');
                        setSearchQuery('');
                        setSearchDraft('');
                        setLocalOnly(false);
                        setSelectedCountry('ALL');
                      }}
                      aria-label="Reset Marketplace filters"
                      className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                    >
                      <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                    </button>
                  )}
                  <h1 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
                    Marketplace
                  </h1>
                </div>

                {/* Inline Desktop Search */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = searchDraft.trim();
                    if (clean) {
                      setRecentSearches((prev) => upsertRecentSearch(prev, clean));
                    }
                    setSearchQuery(clean);
                  }}
                  className="hidden md:flex flex-1 max-w-md relative"
                >
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSearchDraft(val);
                      if (!val.trim()) setSearchQuery('');
                    }}
                    placeholder="Search products, categories, or storefronts..."
                    aria-label="Search Marketplace listings"
                    className="w-full min-h-[40px] pl-10 pr-9 rounded-xl bg-slate-100/90 dark:bg-slate-900 border border-transparent focus:border-blue-600/40 dark:focus:border-blue-400/50 focus:bg-white dark:focus:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors"
                  />
                  {searchDraft && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchDraft('');
                        setSearchQuery('');
                      }}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </form>

                {/* Right Utility Actions: Location + Bag */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigateTo('search')}
                    aria-label="Open full search"
                    className="md:hidden min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer"
                  >
                    <Search className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setLocationInput(marketLocation);
                      setCountryInput(selectedCountry);
                      setRadiusInput(radiusKm);
                      setLocationModalOpen(true);
                    }}
                    className="hidden sm:inline-flex min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                  >
                    <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    <span className="max-w-[140px] truncate">
                      {selectedCountry !== 'ALL'
                        ? resolveCountryOption(selectedCountry)?.name || selectedCountry
                        : marketLocation}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBagOpen(true)}
                    aria-label="Open Shopping Bag"
                    className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 flex items-center gap-2 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                    <span>Bag</span>
                    <span className="tabular-nums opacity-85">({bagCount})</span>
                  </button>
                </div>
              </div>

              {/* Clean Single-Line Navigation Links */}
              <nav
                aria-label="Marketplace sections"
                className="flex items-center gap-6 overflow-x-auto no-scrollbar text-sm"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setSelectedStoreId('all');
                    setSearchQuery('');
                    setSearchDraft('');
                    setLocalOnly(false);
                    setSelectedCountry('ALL');
                  }}
                  className={`py-1 font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    !hasActiveFilter
                      ? 'border-slate-900 dark:border-white text-slate-900 dark:text-white'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Explore
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('categories')}
                  className={`py-1 font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    selectedCategory !== 'All'
                      ? 'border-blue-600 dark:border-blue-400 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Categories
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isAuthorized) {
                      onRequireAuth?.();
                      return;
                    }
                    navigateTo('inbox');
                  }}
                  className="py-1 font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Inbox
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isAuthorized) {
                      onRequireAuth?.();
                      return;
                    }
                    navigateTo('orders');
                  }}
                  className="py-1 font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white tabular-nums"
                >
                  Orders{orders.length > 0 ? ` (${orders.length})` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isAuthorized) {
                      onRequireAuth?.();
                      return;
                    }
                    navigateTo('account');
                  }}
                  className="py-1 font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white tabular-nums"
                >
                  Saved{savedListingIds.length > 0 ? ` (${savedListingIds.length})` : ''}
                </button>
              </nav>
            </div>
          </div>

          {/* Main Marketplace Body */}
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10 flex-1">
            {/* Editorial Split Hero (shown on unfiltered home only) */}
            {!hasActiveFilter && (
              <section
                aria-label="Featured Marketplace Showcase"
                className="rounded-2xl overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 grid grid-cols-1 lg:grid-cols-12 items-stretch"
              >
                <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-center gap-5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    <span>Verified Storefronts</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span>Direct Checkout</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span>{stores.length > 0 ? `${stores.length} Active Shops` : 'Curated Goods'}</span>
                  </p>

                  <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.5rem] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12] [text-wrap:balance]">
                    Everyday essentials from independent storefronts.
                  </h2>

                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-md">
                    Shop vetted listings, chat directly with store owners, and complete checkout with transparent delivery and promo support.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById('marketplace-catalog');
                        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="min-h-[44px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      <span>Shop collection</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('categories')}
                      className="min-h-[44px] px-5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 text-slate-900 dark:text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Browse categories
                    </button>
                  </div>
                </div>

                <div
                  className="lg:col-span-6 relative min-h-[260px] sm:min-h-[320px] lg:min-h-[380px] bg-slate-900 overflow-hidden select-none group"
                  onMouseEnter={() => setHeroSlidePaused(true)}
                  onMouseLeave={() => setHeroSlidePaused(false)}
                  onFocus={() => setHeroSlidePaused(true)}
                  onBlur={() => setHeroSlidePaused(false)}
                  data-testid="marketplace-hero-slideshow"
                >
                  {heroShowcaseProducts.length > 0 ? (
                    <>
                      {heroShowcaseProducts.map((prod, idx) => {
                        const isActive = idx === safeHeroIndex;
                        const isBefore = idx < safeHeroIndex;
                        const priceText = formatCurrencyCents(prod.priceCents, prod.currency);
                        return (
                          <div
                            key={prod.id}
                            aria-hidden={!isActive}
                            data-testid={isActive ? 'marketplace-hero-active-slide' : undefined}
                            data-product-id={prod.id}
                            className={`absolute inset-0 transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none ${
                              isActive
                                ? 'opacity-100 translate-x-0 z-10 pointer-events-auto'
                                : isBefore
                                  ? 'opacity-0 -translate-x-5 z-0 pointer-events-none'
                                  : 'opacity-0 translate-x-5 z-0 pointer-events-none'
                            }`}
                          >
                            <button
                              type="button"
                              tabIndex={isActive ? 0 : -1}
                              onClick={() => openListingDetail(prod)}
                              aria-label={`View featured product ${prod.title}`}
                              className="w-full h-full block text-left relative cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
                            >
                              <img
                                src={prod.imageUrl}
                                alt={prod.title}
                                referrerPolicy="no-referrer"
                                onError={() => {
                                  setFailedHeroProductIds((prev) =>
                                    prev.includes(prod.id) ? prev : [...prev, prod.id]
                                  );
                                }}
                                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                              />
                              <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent pointer-events-none" />
                              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 pr-24 flex flex-col gap-1 pointer-events-none">
                                <p className="text-[11px] font-medium text-slate-200/90 truncate">
                                  <span>{prod.storeName}</span>
                                  {prod.category && (
                                    <>
                                      <span className="mx-1.5" aria-hidden="true">·</span>
                                      <span>{prod.category}</span>
                                    </>
                                  )}
                                </p>
                                <p className="font-display text-base sm:text-lg font-bold text-white leading-snug truncate">
                                  {prod.title}
                                </p>
                                <div className="flex items-center gap-3 text-xs sm:text-sm font-semibold text-white tabular-nums">
                                  <span>{priceText}</span>
                                  <span className="text-xs font-medium text-slate-200 inline-flex items-center gap-1 opacity-90 group-hover:opacity-100">
                                    <span>View item</span>
                                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                                  </span>
                                </div>
                              </div>
                            </button>
                          </div>
                        );
                      })}

                      {heroShowcaseProducts.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setHeroSlideIndex(
                                (prev) =>
                                  (prev - 1 + heroShowcaseProducts.length) %
                                  heroShowcaseProducts.length
                              )
                            }
                            aria-label="Previous featured product"
                            className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-slate-950/65 hover:bg-slate-950/85 text-white backdrop-blur-sm flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setHeroSlideIndex(
                                (prev) => (prev + 1) % heroShowcaseProducts.length
                              )
                            }
                            aria-label="Next featured product"
                            className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-slate-950/65 hover:bg-slate-950/85 text-white backdrop-blur-sm flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" aria-hidden="true" />
                          </button>

                          <div
                            className="absolute bottom-4 right-4 z-20 flex items-center gap-1.5"
                            role="tablist"
                            aria-label="Featured product slides"
                          >
                            {heroShowcaseProducts.map((prod, idx) => {
                              const active = idx === safeHeroIndex;
                              return (
                                <button
                                  key={prod.id}
                                  type="button"
                                  role="tab"
                                  aria-selected={active}
                                  aria-label={`Show ${prod.title}`}
                                  onClick={() => setHeroSlideIndex(idx)}
                                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                                    active
                                      ? 'w-5 bg-white'
                                      : 'w-1.5 bg-white/45 hover:bg-white/75'
                                  }`}
                                />
                              );
                            })}
                          </div>
                        </>
                      )}
                    </>
                  ) : (
                    <img
                      src={marketplaceHeroImg}
                      alt="Curated marketplace objects including leather bag, brushed aluminum headphones, espresso cup, and minimalist watch on travertine stone"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              </section>
            )}

            {/* Category Filter Rail */}
            <div className="space-y-4">
              <div
                role="tablist"
                aria-label="Filter by category"
                className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === 'All'}
                  onClick={() => setSelectedCategory('All')}
                  className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selectedCategory === 'All'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800'
                  }`}
                >
                  All
                </button>
                {TOP_MARKETPLACE_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.name;
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setSelectedCategory(active ? 'All' : cat.name);
                        setSelectedStoreId('all');
                      }}
                      className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                          : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800'
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>

              {/* Active filter indicator strip when filtered */}
              {hasActiveFilter && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 flex-wrap text-slate-700 dark:text-slate-300 font-medium">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                    {selectedCategory !== 'All' && <span>Category: {selectedCategory}</span>}
                    {activeStore && <span>Storefront: {activeStore.name}</span>}
                    {selectedCountry !== 'ALL' && (
                      <span>
                        Country: {resolveCountryOption(selectedCountry)?.name || selectedCountry}
                      </span>
                    )}
                    {localOnly && <span>Local only ({marketLocation})</span>}
                    {searchQuery && <span>Search: &ldquo;{searchQuery}&rdquo;</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setSelectedStoreId('all');
                      setSearchQuery('');
                      setSearchDraft('');
                      setLocalOnly(false);
                      setSelectedCountry('ALL');
                    }}
                    className="font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </div>

            {/* Featured Storefronts Strip (unfiltered view with stores) */}
            {!hasActiveFilter && stores.length > 0 && (() => {
              const populatedStores = stores.filter((st) =>
                products.some((p) => p.storeId === st.id)
              );
              const displayedStores = (
                populatedStores.length > 0 ? populatedStores : stores
              ).slice(0, 8);
              return (
                <section aria-label="Featured Storefronts" className="space-y-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                        Featured storefronts
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Shop directly from verified businesses on Looma
                      </p>
                    </div>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                      {displayedStores.length}{' '}
                      {displayedStores.length === 1 ? 'store' : 'stores'}
                    </span>
                  </div>

                  <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
                    {displayedStores.map((st) => {
                      const count = products.filter((p) => p.storeId === st.id).length;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            setSelectedStoreId(st.id);
                            setSelectedCategory('All');
                          }}
                          className="min-w-[220px] max-w-[260px] p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700 transition-colors flex items-center gap-3 text-left shrink-0 cursor-pointer"
                        >
                          <AvatarFallback
                            src={st.logoUrl}
                            name={st.name}
                            sizeClass="w-10 h-10"
                            textClass="text-xs"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                {st.name}
                              </span>
                              {st.verified && <VerifiedBadge size={14} />}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                              {count > 0
                                ? `${count} ${count === 1 ? 'item' : 'items'}${st.location ? ` · ${st.location}` : ''}`
                                : st.tagline || st.location || 'Verified storefront'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })()}

            {/* Product Catalog Grid & Storefront Map Section */}
            <section id="marketplace-catalog" className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-baseline gap-2.5">
                  <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {catalogViewMode === 'map'
                      ? 'Storefront map'
                      : selectedCategory !== 'All'
                        ? selectedCategory
                        : activeStore
                          ? activeStore.name
                          : "Today's picks"}
                  </h2>
                  {!loading && catalogViewMode === 'grid' && (
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                      {filteredProducts.length}{' '}
                      {filteredProducts.length === 1 ? 'listing' : 'listings'}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div
                    role="group"
                    aria-label="Catalog display mode"
                    data-testid="marketplace-view-mode-toggle"
                    className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-0.5"
                  >
                    <button
                      type="button"
                      aria-pressed={catalogViewMode === 'grid'}
                      onClick={() => setCatalogViewMode('grid')}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        catalogViewMode === 'grid'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Grid</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={catalogViewMode === 'map'}
                      onClick={() => setCatalogViewMode('map')}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        catalogViewMode === 'map'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Map</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setLocationInput(marketLocation);
                      setCountryInput(selectedCountry);
                      setRadiusInput(radiusKm);
                      setLocationModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {selectedCountry !== 'ALL'
                        ? `${resolveCountryOption(selectedCountry)?.name || selectedCountry} · ${marketLocation}`
                        : `${marketLocation} · ${radiusKm} km`}
                    </span>
                  </button>
                </div>
              </div>

              {catalogViewMode === 'map' ? (
                <MarketplaceMapExplorer
                  stores={stores}
                  products={products}
                  marketLocation={marketLocation}
                  selectedCountry={selectedCountry}
                  onSelectStorefront={(store) => {
                    setSelectedStoreId(store.id);
                    setSelectedCategory('All');
                    setCatalogViewMode('grid');
                  }}
                  onOpenBusinessProfile={onOpenBusinessProfile}
                  onClose={() => setCatalogViewMode('grid')}
                />
              ) : loading ? (
                <ProductGridSkeletonRow count={8} />
              ) : filteredProducts.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 py-16 px-6 text-center space-y-3">
                  <ShoppingBag className="w-9 h-9 mx-auto text-slate-400" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      {hasActiveFilter
                        ? 'No listings match your current filters'
                        : 'No listings available yet'}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                      {hasActiveFilter
                        ? 'Try clearing filters or browsing another category.'
                        : 'Check back soon or browse published storefronts and categories.'}
                    </p>
                  </div>
                  {hasActiveFilter && (
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory('All');
                          setSelectedStoreId('all');
                          setSearchQuery('');
                          setSearchDraft('');
                          setLocalOnly(false);
                          setSelectedCountry('ALL');
                        }}
                        className="min-h-[40px] px-5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
                      >
                        Clear filters
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
                    {paginatedProducts.items.map((product, index) => (
                      <ProductSquareTile
                        key={product.id}
                        product={product}
                        priority={index < 4}
                        bagQuantity={bagQuantityByProductId[product.id] || 0}
                        onSelect={openListingDetail}
                        onQuickAdd={(prod) => handleAddToBag(prod, 1)}
                        isSaved={savedListingIds.includes(product.id)}
                        onToggleSave={(prod) => {
                          const already = savedListingIds.includes(prod.id);
                          setSavedListingIds((prev) => toggleStringListItem(prev, prod.id));
                          setToastNotice(
                            already
                              ? `Removed "${prod.title}" from Saved.`
                              : `Saved "${prod.title}" to your Marketplace account.`
                          );
                        }}
                      />
                    ))}
                  </div>

                  {loadingMoreProducts && <ProductGridSkeletonRow count={4} />}

                  {paginatedProducts.hasMore && (
                    <div
                      ref={marketplaceSentinelRef}
                      data-testid="marketplace-infinite-sentinel"
                      className="flex flex-col items-center gap-2 pt-2"
                    >
                      <button
                        type="button"
                        onClick={handleLoadMoreProducts}
                        disabled={loadingMoreProducts}
                        className="min-h-[44px] px-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {loadingMoreProducts
                          ? 'Loading more listings...'
                          : `Load more listings (${paginatedProducts.remaining} more)`}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* LOCATION & RADIUS PICKER MODAL                                      */}
      {/* =================================================================== */}
      {locationModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Marketplace Location"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Location &amp; Search Radius
              </h3>
              <button
                type="button"
                onClick={() => setLocationModalOpen(false)}
                aria-label="Close location picker"
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="marketplace-filter-country"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Country / Region
              </label>
              <select
                id="marketplace-filter-country"
                value={countryInput}
                onChange={(e) => setCountryInput(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="ALL">All Countries Worldwide</option>
                {COUNTRY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="marketplace-location-city-input"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                City or Neighborhood
              </label>
              <PlacesAddressAutocompleteInput
                id="marketplace-location-city-input"
                testId="marketplace-location-city-input"
                mode="city"
                regionCode={countryInput}
                value={locationInput}
                onChange={setLocationInput}
                onPlaceSelected={(parsed) => {
                  if (parsed.city) {
                    setLocationInput(parsed.city);
                  }
                  const matchedCountry =
                    resolveCountryOption(parsed.countryCode) ||
                    resolveCountryOption(parsed.countryName);
                  if (matchedCountry) {
                    setCountryInput(matchedCountry.code);
                  }
                }}
                placeholder="Enter city (e.g. Kade, Accra, San Francisco)"
                className="w-full min-h-[42px] px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Radius
              </label>
              <div className="flex flex-wrap gap-2">
                {RADIUS_OPTIONS_KM.map((km) => (
                  <button
                    key={km}
                    type="button"
                    onClick={() => setRadiusInput(km)}
                    className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold cursor-pointer tabular-nums ${
                      radiusInput === km
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {km} km
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLocationModalOpen(false)}
                className="min-h-[40px] px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setMarketLocation(locationInput.trim() || 'Local');
                  setSelectedCountry(countryInput);
                  setRadiusKm(radiusInput);
                  setLocationModalOpen(false);
                }}
                className="min-h-[40px] px-5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* FULLSCREEN GALLERY LIGHTBOX MODAL                                   */}
      {/* =================================================================== */}
      {lightboxIndex !== null && selectedProduct && (() => {
        const imgs = resolveListingImages(selectedProduct);
        if (imgs.length === 0) return null;
        const safeIdx = Math.max(0, Math.min(lightboxIndex, imgs.length - 1));
        return (
          <div
            className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Listing Photos"
          >
            <div className="flex items-center justify-between text-white">
              <span className="text-sm font-semibold tabular-nums">
                {safeIdx + 1} / {imgs.length}
              </span>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close photo viewer"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 flex items-center justify-center relative my-4">
              {imgs.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((safeIdx - 1 + imgs.length) % imgs.length)
                  }
                  aria-label="Previous photo"
                  className="absolute left-2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" aria-hidden="true" />
                </button>
              )}
              <img
                src={imgs[safeIdx]}
                alt={selectedProduct.title}
                referrerPolicy="no-referrer"
                className="max-h-[80vh] max-w-full object-contain rounded-lg"
              />
              {imgs.length > 1 && (
                <button
                  type="button"
                  onClick={() => setLightboxIndex((safeIdx + 1) % imgs.length)}
                  aria-label="Next photo"
                  className="absolute right-2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* =================================================================== */}
      {/* SHOPPING BAG PREVIEW SLIDE-OVER DRAWER                              */}
      {/* =================================================================== */}
      {bagOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Bag"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-950 h-full flex flex-col border-l border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                  Shopping Bag ({bagCount})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {bagItems[0]?.storeName || 'Direct storefront checkout'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                aria-label="Close shopping bag"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {bagItems.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <ShoppingBag className="w-10 h-10 mx-auto text-slate-400" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Your bag is empty
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                      Add products from any storefront to preview your order and proceed to checkout.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {bagItems.map((item) => (
                    <div key={item.productId} className="py-4 first:pt-0 flex items-start gap-3.5">
                      <div className="w-16 h-20 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 shrink-0 flex items-center justify-center">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Package className="w-5 h-5 text-slate-400" aria-hidden="true" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug line-clamp-2">
                            {item.title}
                          </p>
                          <span className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums shrink-0">
                            {formatCurrencyCents(item.priceCents * item.quantity, item.currency)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                            <button
                              type="button"
                              onClick={() => updateBagQuantity(item.productId, -1)}
                              aria-label={`Decrease ${item.title} quantity`}
                              className="w-8 h-8 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <span className="w-7 text-center text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateBagQuantity(item.productId, 1)}
                              aria-label={`Increase ${item.title} quantity`}
                              className="w-8 h-8 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setBagItems((prev) =>
                                prev.filter((i) => i.productId !== item.productId)
                              )
                            }
                            aria-label={`Remove ${item.title}`}
                            className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {bagItems.length > 0 && (
              <div className="px-6 py-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-4">
                <div className="space-y-1.5 text-sm tabular-nums">
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span>Subtotal</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {formatCurrencyCents(bagSubtotalCents, bagCurrency)}
                    </span>
                  </div>
                  {appliedCoupon && couponDiscountCents > 0 && (
                    <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 text-xs font-medium">
                      <span>Promo ({appliedCoupon.code})</span>
                      <span>-{formatCurrencyCents(couponDiscountCents, bagCurrency)}</span>
                    </div>
                  )}
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Shipping and promo codes calculated at checkout.
                  </p>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBagOpen(false);
                      setCheckoutError(null);
                      setConfirmedOrder(null);
                      navigateTo('checkout');
                    }}
                    className="w-full min-h-[48px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setBagOpen(false)}
                    className="w-full min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                  >
                    Continue shopping
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* IN-APP ORDER CANCEL / DELETE CONFIRMATION DIALOG                    */}
      {/* =================================================================== */}
      {pendingOrderAction && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={
            pendingOrderAction.type === 'cancel'
              ? 'Confirm order cancellation'
              : 'Confirm order deletion'
          }
          data-testid="order-action-confirm-modal"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {pendingOrderAction.type === 'cancel'
                  ? `Cancel Order #${pendingOrderAction.order.id.slice(-8).toUpperCase()}?`
                  : `Delete Order #${pendingOrderAction.order.id.slice(-8).toUpperCase()}?`}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {pendingOrderAction.type === 'cancel'
                  ? `This will cancel your order with ${pendingOrderAction.order.storeName} (${formatCurrencyCents(pendingOrderAction.order.totalCents, pendingOrderAction.order.currency)}) and notify the seller.`
                  : `This removes order #${pendingOrderAction.order.id.slice(-8).toUpperCase()} from your Marketplace order history. Seller, receipt, and refund records remain preserved.`}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={Boolean(orderActionSubmittingId)}
                onClick={() => setPendingOrderAction(null)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                Keep order
              </button>
              <button
                type="button"
                data-testid="confirm-order-action-btn"
                disabled={Boolean(orderActionSubmittingId)}
                onClick={() => void handleConfirmBuyerOrderAction()}
                className="min-h-[40px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {orderActionSubmittingId
                  ? 'Processing...'
                  : pendingOrderAction.type === 'cancel'
                    ? 'Yes, cancel order'
                    : 'Yes, delete order'}
              </button>
            </div>
          </div>
        </div>
      )}

      <OrderReceiptModal
        order={receiptOrder}
        store={receiptOrder ? storesById[receiptOrder.storeId] || null : null}
        onClose={() => setReceiptOrder(null)}
      />
    </div>
    </LoomaMapsProvider>
  );
}
