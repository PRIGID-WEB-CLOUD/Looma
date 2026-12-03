import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  CreditCard,
  Lock,
  Minus,
  Package,
  Plus,
  Receipt,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import type {
  CartItem,
  CheckoutPaymentConfig,
  MarketplaceOrder,
  PaymentMethod,
  PaymentProviderId,
  PendingPaymentVerification,
} from '../types/marketplace';
import type { ValidatedCommerceCoupon } from '../services/commerce';
import { formatCurrencyCents } from '../services/marketplaceCatalogAssets';
import { COUNTRY_OPTIONS, resolveCountryOption } from '../utils/countries';
import { evaluateCodEligibility } from '../utils/paymentHardeningLogic';
import { LoomaMapsProvider, PlacesAddressAutocompleteInput } from './MarketplaceMaps';
import { VerifiedBadge } from './VerifiedBadge';

export interface ConfirmedCheckoutOrderSummary {
  id: string;
  totalCents: number;
  currency: string;
  storeName: string;
  paymentMethod?: PaymentMethod;
  paymentReference?: string;
  couponCode?: string;
  fullOrder?: MarketplaceOrder;
}

export interface MarketplaceCheckoutViewProps {
  storeName: string;
  storeLogoUrl?: string;
  storeVerified?: boolean;
  bagItems: CartItem[];
  bagCurrency: string;
  bagSubtotalCents: number;
  shippingCents: number;
  couponDiscountCents: number;
  bagTotalCents: number;
  shippingName: string;
  onShippingNameChange: (value: string) => void;
  customerEmail?: string;
  onCustomerEmailChange?: (value: string) => void;
  shippingPhone: string;
  onShippingPhoneChange: (value: string) => void;
  shippingAddress: string;
  onShippingAddressChange: (value: string) => void;
  shippingCity: string;
  onShippingCityChange: (value: string) => void;
  shippingCountry: string;
  onShippingCountryChange: (value: string) => void;
  shippingState: string;
  onShippingStateChange: (value: string) => void;
  shippingPostalCode: string;
  onShippingPostalCodeChange: (value: string) => void;
  orderNote: string;
  onOrderNoteChange: (value: string) => void;
  paymentMethod: PaymentMethod;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  checkoutConfig: CheckoutPaymentConfig | null;
  checkoutConfigLoading?: boolean;
  checkoutConfigError?: string | null;
  onRetryCheckoutConfig?: () => void;
  selectedProvider: PaymentProviderId | undefined;
  onSelectedProviderChange: (provider: PaymentProviderId) => void;
  upstreamConfigured: boolean;
  couponInput: string;
  onCouponInputChange: (value: string) => void;
  appliedCoupon: ValidatedCommerceCoupon | null;
  couponValidating: boolean;
  couponError: string | null;
  onApplyCoupon: () => void | Promise<void>;
  onRemoveCoupon: () => void;
  onUpdateQuantity?: (productId: string, delta: number) => void;
  onRemoveItem?: (productId: string) => void;
  submittingOrder: boolean;
  checkoutError: string | null;
  confirmedOrder: ConfirmedCheckoutOrderSummary | null;
  pendingVerification?: PendingPaymentVerification | null;
  retryingVerification?: boolean;
  onRetryVerification?: () => void | Promise<void>;
  onDismissVerification?: () => void;
  codConfirmed?: boolean;
  onCodConfirmedChange?: (confirmed: boolean) => void;
  onOpenReceipt?: () => void;
  onSubmitOrder: (e: FormEvent) => void | Promise<void>;
  onBack: () => void;
  onViewOrders?: () => void;
  onContinueShopping: () => void;
  accountEmail?: string | null;
  backLabel?: string;
}

const INPUT_CLASS =
  'w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors focus:outline-none focus:border-blue-600 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-600/15';

const LABEL_CLASS =
  'block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5';

export function MarketplaceCheckoutView({
  storeName,
  storeLogoUrl,
  storeVerified = false,
  bagItems,
  bagCurrency,
  bagSubtotalCents,
  shippingCents,
  couponDiscountCents,
  bagTotalCents,
  shippingName,
  onShippingNameChange,
  customerEmail,
  onCustomerEmailChange,
  shippingPhone,
  onShippingPhoneChange,
  shippingAddress,
  onShippingAddressChange,
  shippingCity,
  onShippingCityChange,
  shippingCountry,
  onShippingCountryChange,
  shippingState,
  onShippingStateChange,
  shippingPostalCode,
  onShippingPostalCodeChange,
  orderNote,
  onOrderNoteChange,
  paymentMethod,
  onPaymentMethodChange,
  checkoutConfig,
  checkoutConfigLoading = false,
  checkoutConfigError = null,
  onRetryCheckoutConfig,
  selectedProvider,
  onSelectedProviderChange,
  upstreamConfigured,
  couponInput,
  onCouponInputChange,
  appliedCoupon,
  couponValidating,
  couponError,
  onApplyCoupon,
  onRemoveCoupon,
  onUpdateQuantity,
  onRemoveItem,
  submittingOrder,
  checkoutError,
  confirmedOrder,
  pendingVerification = null,
  retryingVerification = false,
  onRetryVerification,
  onDismissVerification,
  codConfirmed = false,
  onCodConfirmedChange,
  onOpenReceipt,
  onSubmitOrder,
  onBack,
  onViewOrders,
  onContinueShopping,
  accountEmail,
  backLabel = 'Back to Marketplace',
}: MarketplaceCheckoutViewProps) {
  const [copiedRecoveryRef, setCopiedRecoveryRef] = useState(false);
  const [paymentDropdownOpen, setPaymentDropdownOpen] = useState(false);
  const itemCount = bagItems.reduce((sum, item) => sum + item.quantity, 0);
  const activeProviders = checkoutConfig?.activeProviders || [];
  const canPayOnline = upstreamConfigured && activeProviders.length > 0;
  const effectiveProvider =
    selectedProvider ||
    checkoutConfig?.activeProvider ||
    activeProviders[0]?.provider ||
    undefined;

  const codEligibility = evaluateCodEligibility({
    totalCents: bagTotalCents,
    currency: bagCurrency,
    countryCode: shippingCountry,
    shippingPhone,
    codConfirmed,
    codPolicy: checkoutConfig?.codPolicy,
  });

  const paymentOptions: Array<{
    id: PaymentMethod;
    title: string;
    subtitle: string;
    available: boolean;
    disabledReason?: string | null;
    icon: typeof CreditCard;
  }> = [
    {
      id: 'card',
      title: 'Card & Mobile Money',
      subtitle: 'Instant encrypted online payment',
      available: true,
      icon: CreditCard,
    },
    {
      id: 'cod',
      title: 'Cash on Delivery',
      subtitle: `Pay ${formatCurrencyCents(bagTotalCents, bagCurrency)} upon delivery${
        shippingCents === 0 ? ' · Free shipping applied' : ''
      }`,
      available: codEligibility.codAvailable,
      disabledReason: !codEligibility.codAvailable ? codEligibility.reason : null,
      icon: Banknote,
    },
    {
      id: 'wallet',
      title: 'Direct Invoice & Wallet',
      subtitle: 'Receive a verified storefront invoice and settle directly with the seller',
      available: codEligibility.walletAvailable,
      icon: Wallet,
    },
  ];

  const availablePaymentOptions = paymentOptions.filter((opt) => opt.available);
  const selectedPaymentOption =
    availablePaymentOptions.find((opt) => opt.id === paymentMethod) ||
    availablePaymentOptions[0] ||
    paymentOptions[0];
  const SelectedPaymentIcon = selectedPaymentOption.icon;
  const codDisabledReason = !codEligibility.codAvailable ? codEligibility.reason : null;
  const submitBlockedByCod =
    (paymentMethod === 'cod' && (!codEligibility.codAvailable || !codEligibility.canSubmitCod)) ||
    (paymentMethod === 'card' && !canPayOnline);

  return (
    <LoomaMapsProvider regionCode={shippingCountry}>
      <div
        data-testid="marketplace-checkout-page"
        className="w-full flex-1 bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
      >
      {/* Top Checkout Header */}
      <div className="border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] px-2 -ml-2 rounded-lg inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{backLabel}</span>
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            {storeLogoUrl ? (
              <img
                src={storeLogoUrl}
                alt={storeName}
                referrerPolicy="no-referrer"
                className="w-6 h-6 rounded-full object-cover bg-slate-100 dark:bg-slate-800 shrink-0"
              />
            ) : (
              <Store className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
            )}
            <span className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
              {storeName}
            </span>
            {storeVerified && <VerifiedBadge size={14} />}
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
            <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>Secure checkout</span>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {pendingVerification && !confirmedOrder ? (
          /* ============================================================= */
          /* PAYMENT VERIFICATION RECOVERY VIEW                            */
          /* ============================================================= */
          <div
            data-testid="payment-verify-recovery"
            className="max-w-xl mx-auto rounded-2xl border border-amber-300/90 dark:border-amber-800 bg-white dark:bg-slate-900 p-7 sm:p-9 space-y-6 shadow-sm"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 flex items-center justify-center shrink-0">
                <AlertTriangle
                  className="w-6 h-6 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
              </div>
              <div className="space-y-1.5 min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
                  Payment Confirmation Delayed
                </p>
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  We could not verify your payment yet
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Please <span className="font-semibold text-slate-900 dark:text-white">do not pay again</span> for this order to avoid being charged twice. Your payment may already be settled with the gateway and awaiting sync.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400 shrink-0">Payment Reference</span>
                <div className="flex items-center justify-between sm:justify-end gap-2 min-w-0">
                  <span
                    data-testid="payment-verify-reference"
                    className="font-mono font-bold text-slate-900 dark:text-white break-all"
                  >
                    {pendingVerification.reference}
                  </span>
                  <button
                    type="button"
                    data-testid="copy-verify-reference-btn"
                    onClick={() => {
                      navigator.clipboard?.writeText(pendingVerification.reference).catch(() => {});
                      setCopiedRecoveryRef(true);
                      window.setTimeout(() => setCopiedRecoveryRef(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                  >
                    {copiedRecoveryRef ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" aria-hidden="true" />
                        Copy Reference
                      </>
                    )}
                  </button>
                </div>
              </div>
              {pendingVerification.storeName && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500 dark:text-slate-400">Storefront</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {pendingVerification.storeName}
                  </span>
                </div>
              )}
              {pendingVerification.lastError && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-rose-700 dark:text-rose-300 font-medium">
                  Details: {pendingVerification.lastError}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {onRetryVerification && (
                <button
                  type="button"
                  data-testid="retry-verify-payment-btn"
                  disabled={retryingVerification}
                  onClick={() => void onRetryVerification()}
                  className="flex-1 min-h-[46px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${retryingVerification ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{retryingVerification ? 'Checking payment...' : 'Retry Verification'}</span>
                </button>
              )}
              {onViewOrders && (
                <button
                  type="button"
                  onClick={onViewOrders}
                  className="flex-1 min-h-[46px] px-5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  View My Orders
                </button>
              )}
            </div>

            {onDismissVerification && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={onDismissVerification}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 underline cursor-pointer"
                >
                  Dismiss notice (keep reference saved for support)
                </button>
              </div>
            )}
          </div>
        ) : confirmedOrder ? (
          /* ============================================================= */
          /* ORDER CONFIRMED RECEIPT VIEW                                  */
          /* ============================================================= */
          <div
            data-testid="checkout-order-confirmed"
            className="max-w-xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 sm:p-10 space-y-6 shadow-xs"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-900 flex items-center justify-center shrink-0">
                <CheckCircle2
                  className="w-6 h-6 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Order confirmed · Preparing shipment
                </p>
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Order #{confirmedOrder.id.slice(-8).toUpperCase()}
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Your order with <span className="font-semibold text-slate-900 dark:text-white">{confirmedOrder.storeName}</span> has been recorded and sent to their fulfillment queue.
                </p>
              </div>
            </div>

            <div className="border-t border-b border-slate-100 dark:border-slate-800 py-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Storefront</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {confirmedOrder.storeName}
                </span>
              </div>
              {confirmedOrder.paymentMethod && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Payment</span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {confirmedOrder.paymentMethod === 'cod'
                      ? 'Cash on Delivery'
                      : confirmedOrder.paymentMethod === 'wallet'
                        ? 'Direct Invoice & Wallet'
                        : 'Online Payment'}
                  </span>
                </div>
              )}
              {confirmedOrder.paymentReference && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Reference</span>
                  <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {confirmedOrder.paymentReference}
                  </span>
                </div>
              )}
              {confirmedOrder.couponCode && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Promo applied</span>
                  <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {confirmedOrder.couponCode}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="font-semibold text-slate-900 dark:text-white">Total</span>
                <span className="font-display text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatCurrencyCents(confirmedOrder.totalCents, confirmedOrder.currency)}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
              {onOpenReceipt && (
                <button
                  type="button"
                  data-testid="checkout-view-receipt-btn"
                  onClick={onOpenReceipt}
                  className="flex-1 min-h-[46px] px-5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-2"
                >
                  <Receipt className="w-4 h-4" aria-hidden="true" />
                  <span>View Receipt</span>
                </button>
              )}
              {onViewOrders && (
                <button
                  type="button"
                  onClick={onViewOrders}
                  className="flex-1 min-h-[46px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  View My Orders
                </button>
              )}
              <button
                type="button"
                onClick={onContinueShopping}
                className="flex-1 min-h-[46px] px-5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        ) : bagItems.length === 0 ? (
          /* ============================================================= */
          /* EMPTY BAG FALLBACK                                            */
          /* ============================================================= */
          <div className="max-w-md mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-4">
            <ShoppingBag className="w-10 h-10 mx-auto text-slate-400" aria-hidden="true" />
            <div className="space-y-1">
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Your checkout bag is empty
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Add items from any storefront to proceed with checkout.
              </p>
            </div>
            <button
              type="button"
              onClick={onContinueShopping}
              className="min-h-[44px] px-6 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold transition-colors cursor-pointer"
            >
              Browse Marketplace
            </button>
          </div>
        ) : (
          /* ============================================================= */
          /* 2-COLUMN SPLIT-SCREEN CHECKOUT                                */
          /* ============================================================= */
          <div className="space-y-6">
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Checkout
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
                <span className="mx-1.5" aria-hidden="true">·</span>
                Fulfilled by {storeName}
                {accountEmail ? (
                  <>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    Receipt sent to {accountEmail}
                  </>
                ) : null}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              {/* LEFT COLUMN: Delivery + Payment Form */}
              <form
                id="marketplace-checkout-form"
                onSubmit={(e) => {
                  if (submittingOrder || confirmedOrder) {
                    e.preventDefault();
                    return;
                  }
                  void onSubmitOrder(e);
                }}
                className="lg:col-span-7 space-y-6 order-2 lg:order-1"
              >
                {/* Section 01: Contact & Delivery */}
                <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 space-y-5">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                        01. Contact &amp; Delivery
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Where {storeName} should deliver your order
                      </p>
                    </div>
                    <Truck className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="checkout-shipping-name" className={LABEL_CLASS}>
                        Recipient full name
                      </label>
                      <input
                        id="checkout-shipping-name"
                        type="text"
                        required
                        autoComplete="name"
                        value={shippingName}
                        onChange={(e) => onShippingNameChange(e.target.value)}
                        placeholder="Ama Mensah"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="checkout-shipping-phone" className={LABEL_CLASS}>
                        Phone number
                      </label>
                      <input
                        id="checkout-shipping-phone"
                        type="tel"
                        required
                        autoComplete="tel"
                        value={shippingPhone}
                        onChange={(e) => onShippingPhoneChange(e.target.value)}
                        placeholder="+233 24 000 0000"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  {onCustomerEmailChange ? (
                    <div>
                      <label htmlFor="checkout-customer-email" className={LABEL_CLASS}>
                        Email address (for receipts &amp; payment confirmation)
                      </label>
                      <input
                        id="checkout-customer-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={customerEmail ?? accountEmail ?? ''}
                        onChange={(e) => onCustomerEmailChange(e.target.value)}
                        placeholder="you@domain.com"
                        className={INPUT_CLASS}
                      />
                    </div>
                  ) : null}

                  <div>
                    <label htmlFor="checkout-shipping-address" className={LABEL_CLASS}>
                      Street address &amp; apartment
                    </label>
                    <PlacesAddressAutocompleteInput
                      id="checkout-shipping-address"
                      testId="checkout-shipping-address-input"
                      required
                      autoComplete="street-address"
                      mode="address"
                      regionCode={shippingCountry}
                      value={shippingAddress}
                      onChange={onShippingAddressChange}
                      onPlaceSelected={(parsed) => {
                        if (parsed.streetAddress) {
                          onShippingAddressChange(parsed.streetAddress);
                        }
                        if (parsed.city) {
                          onShippingCityChange(parsed.city);
                        }
                        if (parsed.state) {
                          onShippingStateChange(parsed.state);
                        }
                        if (parsed.postalCode) {
                          onShippingPostalCodeChange(parsed.postalCode);
                        }
                        const matchedCountry =
                          resolveCountryOption(parsed.countryCode) ||
                          resolveCountryOption(parsed.countryName);
                        if (matchedCountry) {
                          onShippingCountryChange(matchedCountry.code);
                        }
                      }}
                      placeholder="14 Independence Ave, Suite 3B"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="checkout-shipping-city" className={LABEL_CLASS}>
                        City or town
                      </label>
                      <input
                        id="checkout-shipping-city"
                        type="text"
                        required
                        autoComplete="address-level2"
                        value={shippingCity}
                        onChange={(e) => onShippingCityChange(e.target.value)}
                        placeholder="Accra"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="checkout-shipping-country" className={LABEL_CLASS}>
                        Country or region
                      </label>
                      <select
                        id="checkout-shipping-country"
                        value={shippingCountry}
                        onChange={(e) => onShippingCountryChange(e.target.value)}
                        required
                        className={INPUT_CLASS}
                      >
                        {COUNTRY_OPTIONS.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name} ({c.code})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="checkout-shipping-state" className={LABEL_CLASS}>
                        State or region (optional)
                      </label>
                      <input
                        id="checkout-shipping-state"
                        type="text"
                        autoComplete="address-level1"
                        value={shippingState}
                        onChange={(e) => onShippingStateChange(e.target.value)}
                        placeholder="Greater Accra"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="checkout-shipping-postal" className={LABEL_CLASS}>
                        Postal or ZIP code (optional)
                      </label>
                      <input
                        id="checkout-shipping-postal"
                        type="text"
                        autoComplete="postal-code"
                        value={shippingPostalCode}
                        onChange={(e) => onShippingPostalCodeChange(e.target.value)}
                        placeholder="GA-183-9021"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="checkout-order-note" className={LABEL_CLASS}>
                      Delivery instructions (optional)
                    </label>
                    <textarea
                      id="checkout-order-note"
                      rows={2}
                      value={orderNote}
                      onChange={(e) => onOrderNoteChange(e.target.value)}
                      placeholder="Gate code, preferred drop-off window, or sizing notes"
                      className="w-full p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors focus:outline-none focus:border-blue-600 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-600/15 resize-none"
                    />
                  </div>
                </section>

                {/* Section 02: Payment Method */}
                <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <h2 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                        02. Payment Method
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Choose how you would like to settle this order
                      </p>
                    </div>
                    <ShieldCheck
                      className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                      aria-hidden="true"
                    />
                  </div>

                  {/* Small Dropdown Select for Payment Methods */}
                  <div className="relative">
                    <button
                      type="button"
                      data-testid="payment-method-dropdown-trigger"
                      aria-haspopup="listbox"
                      aria-expanded={paymentDropdownOpen}
                      aria-label="Payment method"
                      onClick={() => setPaymentDropdownOpen((prev) => !prev)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-400 dark:hover:border-slate-600 text-left transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <SelectedPaymentIcon
                          className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {selectedPaymentOption.title}
                        </span>
                        <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          · {selectedPaymentOption.subtitle}
                        </span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                          paymentDropdownOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {paymentDropdownOpen && (
                      <div
                        role="listbox"
                        aria-label="Payment method options"
                        className="absolute z-20 mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1 divide-y divide-slate-100 dark:divide-slate-800"
                      >
                        {availablePaymentOptions.map((option) => {
                          const Icon = option.icon;
                          const isSelected = paymentMethod === option.id;
                          return (
                            <button
                              key={option.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              data-testid={`payment-method-option-${option.id}`}
                              onClick={() => {
                                onPaymentMethodChange(option.id);
                                if (option.id === 'card' && !effectiveProvider && activeProviders[0]) {
                                  onSelectedProviderChange(activeProviders[0].provider);
                                }
                                setPaymentDropdownOpen(false);
                              }}
                              className={`w-full px-3 py-2 text-left transition-colors cursor-pointer flex items-center justify-between gap-2.5 ${
                                isSelected
                                  ? 'bg-blue-50/70 dark:bg-blue-950/40'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                              }`}
                            >
                              <span className="inline-flex items-center gap-2.5 min-w-0">
                                <Icon
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    isSelected
                                      ? 'text-blue-600 dark:text-blue-400'
                                      : 'text-slate-400 dark:text-slate-500'
                                  }`}
                                  aria-hidden="true"
                                />
                                <span className="min-w-0">
                                  <span className="block text-xs font-semibold text-slate-900 dark:text-white truncate">
                                    {option.title}
                                  </span>
                                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                    {option.subtitle}
                                  </span>
                                </span>
                              </span>
                              {isSelected && (
                                <Check
                                  className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Active Payment Gateways when Card & Mobile Money is selected */}
                  {paymentMethod === 'card' && activeProviders.length > 0 && (
                    <div
                      data-testid="active-payment-gateways-panel"
                      className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          Active payment {activeProviders.length === 1 ? 'gateway' : 'gateways'}
                        </p>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500">
                          {activeProviders.length} {activeProviders.length === 1 ? 'gateway' : 'gateways'}
                        </span>
                      </div>
                      <div
                        role="radiogroup"
                        aria-label="Select payment processor"
                        className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5"
                      >
                        {activeProviders.map((prov) => {
                          const provSelected = effectiveProvider === prov.provider;
                          const provIconSrc = (prov.iconUrl || prov.logoUrl || '').trim();
                          return (
                            <button
                              key={prov.provider}
                              type="button"
                              role="radio"
                              aria-checked={provSelected}
                              data-testid={`checkout-provider-${prov.provider}`}
                              onClick={() => onSelectedProviderChange(prov.provider)}
                              className={`h-8 px-2 rounded-lg border text-left transition-all cursor-pointer flex items-center justify-between gap-1.5 ${
                                provSelected
                                  ? 'border-blue-600 dark:border-blue-400 bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs ring-1 ring-blue-600/20 dark:ring-blue-400/20'
                                  : 'border-slate-200/90 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                              }`}
                            >
                              <span className="inline-flex items-center gap-1.5 min-w-0">
                                <span className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 flex items-center justify-center shrink-0 overflow-hidden p-0.5">
                                  {provIconSrc ? (
                                    <img
                                      src={provIconSrc}
                                      alt={prov.name}
                                      className="w-full h-full object-contain"
                                    />
                                  ) : (
                                    <CreditCard className="w-3 h-3 text-slate-500" aria-hidden="true" />
                                  )}
                                </span>
                                <span className="text-[11px] font-semibold truncate">
                                  {prov.name}
                                </span>
                              </span>
                              <span
                                className={`w-3 h-3 rounded-full border flex items-center justify-center shrink-0 ${
                                  provSelected
                                    ? 'border-blue-600 dark:border-blue-400 bg-blue-600 dark:bg-blue-400'
                                    : 'border-slate-300 dark:border-slate-600'
                                }`}
                                aria-hidden="true"
                              >
                                {provSelected && (
                                  <Check className="w-2 h-2 text-white dark:text-slate-950 stroke-[3]" />
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'card' && checkoutConfigLoading && !checkoutConfig && upstreamConfigured && (
                    <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 px-3 py-2 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                      <span>Loading active payment gateways for {storeName}...</span>
                    </div>
                  )}

                  {paymentMethod === 'card' && !checkoutConfigLoading && !checkoutConfig && upstreamConfigured && (
                    <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2.5">
                      <span>
                        {checkoutConfigError || `Unable to load active payment gateways for ${storeName}.`}
                      </span>
                      {onRetryCheckoutConfig && (
                        <button
                          type="button"
                          onClick={onRetryCheckoutConfig}
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 text-[11px] font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100/60 dark:hover:bg-amber-950/60 transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" aria-hidden="true" />
                          <span>Retry</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* COD Confirmation Commitment Checkbox */}
                  {paymentMethod === 'cod' && onCodConfirmedChange && (
                    <div className="rounded-xl border border-blue-200/70 dark:border-blue-900/50 bg-blue-50/30 dark:bg-blue-950/20 px-3.5 py-2.5">
                      <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer leading-relaxed">
                        <input
                          type="checkbox"
                          data-testid="cod-confirm-checkbox"
                          checked={codConfirmed}
                          onChange={(e) => onCodConfirmedChange(e.target.checked)}
                          className="mt-0.5 w-4 h-4 rounded accent-blue-600 shrink-0"
                        />
                        <span>
                          I confirm this Cash on Delivery order ({formatCurrencyCents(bagTotalCents, bagCurrency)}) and agree to be reachable by phone and ready to pay upon delivery.
                        </span>
                      </label>
                    </div>
                  )}

                  {codDisabledReason && (
                    <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl px-3.5 py-2.5">
                      {codDisabledReason}
                    </p>
                  )}

                  {paymentMethod === 'card' &&
                    checkoutConfig &&
                    checkoutConfig.activeProviders.length === 0 && (
                      <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl px-3.5 py-2.5">
                        This storefront has not activated an online payment gateway yet. Select Cash on Delivery or Direct Invoice instead.
                      </p>
                    )}
                </section>

                {checkoutError && (
                  checkoutError.toLowerCase().includes('checkout url') ||
                  checkoutError.toLowerCase().includes('payment gateway') ||
                  checkoutError.toLowerCase().includes('payment method') ? (
                    <div
                      role="alert"
                      className="rounded-2xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs space-y-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <p className="font-semibold text-amber-900 dark:text-amber-200">
                            {checkoutError}
                          </p>
                          <p className="text-[11px] text-amber-800/90 dark:text-amber-300/80 leading-relaxed">
                            Online card payments are currently unavailable for this store. You can easily complete your purchase using Cash on Delivery (COD).
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            onPaymentMethodChange('cod');
                            onCodConfirmedChange?.(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
                        >
                          <Banknote className="w-3.5 h-3.5" />
                          <span>Switch to Cash on Delivery (COD)</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-300"
                    >
                      {checkoutError}
                    </div>
                  )
                )}

                {/* Primary Place Order Action */}
                <div className="space-y-3">
                  <button
                    type="submit"
                    data-testid="checkout-submit-btn"
                    disabled={submittingOrder || submitBlockedByCod}
                    className="w-full min-h-[52px] px-6 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-xs"
                  >
                    <Lock className="w-4 h-4" aria-hidden="true" />
                    <span className="tabular-nums">
                      {submittingOrder
                        ? 'Processing Order...'
                        : `Complete Order · ${formatCurrencyCents(bagTotalCents, bagCurrency)}`}
                    </span>
                  </button>
                  {submitBlockedByCod && codEligibility.reason && (
                    <p className="text-xs text-center text-amber-700 dark:text-amber-300 font-medium">
                      {codEligibility.reason}
                    </p>
                  )}
                  <p className="text-xs text-center text-slate-500 dark:text-slate-400">
                    Inventory and totals are verified server-side with {storeName} before your order is finalized.
                  </p>
                </div>
              </form>

              {/* RIGHT COLUMN: Sticky Order Summary */}
              <aside className="lg:col-span-5 lg:sticky lg:top-6 space-y-5 order-1 lg:order-2">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Order Summary
                    </h2>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                      {itemCount} {itemCount === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  {/* Line Items */}
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[320px] overflow-y-auto pr-1">
                    {bagItems.map((item) => (
                      <div
                        key={`${item.productId}_${item.variantId || ''}`}
                        className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3.5"
                      >
                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-800 shrink-0 flex items-center justify-center">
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

                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug line-clamp-2">
                              {item.title}
                            </p>
                            <span className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums shrink-0">
                              {formatCurrencyCents(item.priceCents * item.quantity, item.currency)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              {formatCurrencyCents(item.priceCents, item.currency)} each
                            </span>

                            {onUpdateQuantity && (
                              <div className="flex items-center gap-1">
                                <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQuantity(item.productId, -1)}
                                    aria-label={`Decrease ${item.title} quantity`}
                                    className="w-7 h-7 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white cursor-pointer"
                                  >
                                    <Minus className="w-3 h-3" aria-hidden="true" />
                                  </button>
                                  <span className="w-6 text-center text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQuantity(item.productId, 1)}
                                    aria-label={`Increase ${item.title} quantity`}
                                    className="w-7 h-7 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" aria-hidden="true" />
                                  </button>
                                </div>
                                {onRemoveItem && (
                                  <button
                                    type="button"
                                    onClick={() => onRemoveItem(item.productId)}
                                    aria-label={`Remove ${item.title}`}
                                    className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Promo Code Block */}
                  {upstreamConfigured && (
                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                      <label
                        htmlFor="marketplace-promo-code"
                        className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        <Tag className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        <span>Promo code</span>
                      </label>

                      {appliedCoupon ? (
                        <div className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <CheckCircle2
                              className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <p className="font-mono text-xs font-semibold text-emerald-800 dark:text-emerald-200 truncate">
                                {appliedCoupon.code}
                              </p>
                              <p className="text-xs text-emerald-700 dark:text-emerald-300 truncate">
                                {appliedCoupon.description ||
                                  `Saving ${formatCurrencyCents(couponDiscountCents, bagCurrency)}`}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={onRemoveCoupon}
                            aria-label={`Remove promo code ${appliedCoupon.code}`}
                            className="w-8 h-8 rounded-lg text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <input
                            id="marketplace-promo-code"
                            type="text"
                            value={couponInput}
                            onChange={(e) => onCouponInputChange(e.target.value.toUpperCase())}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                void onApplyCoupon();
                              }
                            }}
                            placeholder="Enter store code"
                            autoComplete="off"
                            className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono text-xs uppercase tracking-wide text-slate-900 dark:text-white placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-600/15"
                          />
                          <button
                            type="button"
                            onClick={() => void onApplyCoupon()}
                            disabled={couponValidating || !couponInput.trim()}
                            className="min-h-[42px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer shrink-0 whitespace-nowrap transition-colors"
                          >
                            {couponValidating ? 'Checking…' : 'Apply'}
                          </button>
                        </div>
                      )}

                      {couponError && (
                        <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                          {couponError}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Pricing Breakdown */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-sm tabular-nums">
                    <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                      <span>Subtotal</span>
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {formatCurrencyCents(bagSubtotalCents, bagCurrency)}
                      </span>
                    </div>

                    {appliedCoupon && couponDiscountCents > 0 && (
                      <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 font-medium">
                        <span>Promo ({appliedCoupon.code})</span>
                        <span>-{formatCurrencyCents(couponDiscountCents, bagCurrency)}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                      <span>Shipping</span>
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {shippingCents === 0
                          ? 'Free'
                          : formatCurrencyCents(shippingCents, bagCurrency)}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between pt-3.5 border-t border-slate-200 dark:border-slate-800">
                      <span className="font-display text-base font-semibold text-slate-900 dark:text-white">
                        Total
                      </span>
                      <span className="font-display text-xl font-bold text-slate-900 dark:text-white">
                        {formatCurrencyCents(bagTotalCents, bagCurrency)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Compact Trust Footer inside Summary Column */}
                <div className="px-1 flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  <ShieldCheck
                    className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Direct storefront fulfillment with verified stock reservation and encrypted order tracking.
                  </span>
                </div>
              </aside>
            </div>
          </div>
        )}
      </div>
      </div>
    </LoomaMapsProvider>
  );
}
