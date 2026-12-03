# Looma Pay Implementation in Looma

This document provides the complete technical reference for how **Looma Pay** (`loomapay`) is integrated across **Looma Marketplace**, **Looma Seller Studio**, **Looma Commerce API** (`looma-commerce-api`), and the **Looma Cloudflare Worker** (`looma`).

---

## 1. Architecture & Runtime Topology

```text
+-------------------------------------------------------------------------+
| Buyer / Seller Browser (Looma Marketplace & Seller Studio /seller)      |
+------------------------------------+------------------------------------+
                                     |
                                     | HTTPS (/api/commerce/*, /api/payments/*)
                                     v
+-------------------------------------------------------------------------+
| Looma Worker (`src/worker.ts` / `wrangler.jsonc`)                       |
| - Validates Firebase Auth & Business Profile context                    |
| - Enforces 5-min Order Idempotency (`X-Idempotency-Key`)                |
| - Forwards Looma Pay webhook headers (`X-Looma-Signature*`, etc.)       |
| - Routes to `looma-commerce-api` via `COMMERCE_SERVICE` binding         |
+------------------------------------+------------------------------------+
                                     |
                                     | Cloudflare Worker Service Binding (`COMMERCE_SERVICE`)
                                     v
+-------------------------------------------------------------------------+
| Looma Commerce API (`commerce/artifacts/api-server` /                   |
|                     `wrangler.commerce-api.jsonc`)                      |
| - `LoomaPayPaymentProvider` (`LoomaPayPaymentProvider.ts`)              |
| - `PaymentService` (`PaymentService.ts`)                                |
| - `fetchLoomaPay` Service Binding transport (`loomaPayService.ts`)      |
| - AES-256-GCM Credential Vault (`credentialVault.ts`)                   |
| - PostgreSQL (Hyperdrive / Neon) + Firestore Outbox Sync                |
+------------------------------------+------------------------------------+
                                     |
                                     | Cloudflare Worker Service Binding (`LOOMA_PAY_SERVICE`)
                                     | or HTTPS (`https://looma-pay.prigidcollection.workers.dev`)
                                     v
+-------------------------------------------------------------------------+
| Looma Pay Platform (`looma-pay`)                                        |
| - OAuth 2.0 Connect (`/oauth/authorize`, `/oauth/token`, `/oauth/deauthorize`)
| - Account Details (`/api/connect/account`)                              |
| - Checkout Sessions (`/api/payments/initialize`, `/api/payments/verify/:ref`)
| - Refunds (`/api/payments/refund`)                                      |
| - Brand Assets (`/looma-logo.svg`, `/api/connect/icon.svg`)             |
+-------------------------------------------------------------------------+
```

### Cloudflare Worker Service Binding (`LOOMA_PAY_SERVICE`)
In Cloudflare Workers, calling another `*.workers.dev` Worker on the same Cloudflare account over public `fetch()` can fail at the edge. To guarantee zero-latency, reliable Worker-to-Worker RPC:
- `wrangler.commerce-api.jsonc` binds `{ "binding": "LOOMA_PAY_SERVICE", "service": "looma-pay" }`.
- `commerce/artifacts/api-server/src/worker.ts` wraps each request and cron execution in `runWithLoomaPayService(env.LOOMA_PAY_SERVICE, ...)`.
- `commerce/artifacts/api-server/src/lib/loomaPayService.ts` (`fetchLoomaPay`) intercepts requests targeting `*.workers.dev` or `looma-pay.internal`, attaches `X-Forwarded-Host` and `X-Forwarded-Proto`, and dispatches directly through `LOOMA_PAY_SERVICE.fetch(req)`.

---

## 2. Key Source Files

| Layer | File Path | Responsibility |
| :--- | :--- | :--- |
| **Provider Adapter** | `/commerce/artifacts/api-server/src/services/payments/LoomaPayPaymentProvider.ts` | Implements `IPaymentProvider` for `loomapay`: OAuth 2.0 Connect, token refresh, account lookup, checkout initialization, payment verification, refunds, webhook verification, and deauthorization. |
| **Service Binding Helper** | `/commerce/artifacts/api-server/src/lib/loomaPayService.ts` | `AsyncLocalStorage`-backed `fetchLoomaPay()` wrapper that routes calls over the `LOOMA_PAY_SERVICE` Cloudflare Service Binding when present. |
| **Payment Orchestrator** | `/commerce/artifacts/api-server/src/services/payments/PaymentService.ts` | Manages provider registration, encrypted credential storage, multi-provider checkout config, atomic inventory locking, double-entry financial ledger entries, refunds, and webhook idempotency. |
| **Webhook & Signature Security** | `/commerce/artifacts/api-server/src/services/payments/paymentSecurity.ts` | Implements `verifyLoomaPayWebhookSignature`, `validatePaymentVerificationInvariants`, `deriveDeterministicWebhookEventId`, and ledger fee calculations. |
| **Payment HTTP Routes** | `/commerce/artifacts/api-server/src/routes/payments.ts` | Express router mounted at `/api/payments` handling admin provider management, OAuth callbacks, public checkout config, payment initialization, verification, refunds, and webhooks. |
| **Credential Vault** | `/commerce/artifacts/api-server/src/services/credentialVault.ts` | Encrypts and decrypts merchant `accessToken`, `refreshToken`, `publishableKey`, and `webhookSecret` using AES-256-GCM (`CREDENTIAL_ENCRYPTION_KEY`). |
| **Seller Studio UI** | `/commerce/artifacts/luxe-boutique-admin/src/components/PaymentSettingsManager.tsx` | Merchant UI for connecting Looma Pay via 1-Click OAuth 2.0 or Manual API Keys, toggling active checkout gateways, viewing webhook URLs, and issuing refunds. |
| **Marketplace Client Service** | `/src/services/commerce.ts` | Client functions `fetchStoreCheckoutConfig`, `initializeMarketplaceOnlineCheckout`, `verifyMarketplaceOnlinePayment`, and `requestBuyerOrderRefund`. |
| **Marketplace Checkout UI** | `/src/components/MarketplaceCheckoutView.tsx` | Compact payment method dropdown (`Card & Mobile Money`, `Cash on Delivery`, `Direct Invoice & Wallet`), dynamic active gateway selector with Looma Pay branding, and redirect handling. |
| **Edge Proxy & CSP** | `/src/worker.ts` & `/index.html` | Forwards `/api/commerce/payments/*` and `/api/payments/*`, enforces 5-minute order idempotency, allows public `GET /api/commerce/payments/checkout-config`, and allowlists `https://looma-pay.prigidcollection.workers.dev` in CSP `img-src`. |

---

## 3. Environment Variables & Secrets

Configured in `wrangler.commerce-api.jsonc` and Cloudflare Worker Secrets on `looma-commerce-api`:

| Variable | Type | Description |
| :--- | :--- | :--- |
| `LOOMA_PAY_PROVIDER_NAME` | Variable | Display name (`"Looma Pay"`). |
| `LOOMA_PAY_BASE_URL` | Variable | Base URL (`"https://looma-pay.prigidcollection.workers.dev"`). Trailing `/business` or `/` is automatically normalized by `resolveLoomaPayBaseUrl()`. |
| `LOOMA_PAY_OAUTH_CLIENT_ID` | Variable | Platform OAuth 2.0 Client ID (`ca_lp_...`) used for 1-click merchant OAuth authorization and token exchange. |
| `LOOMA_PAY_PUBLISHABLE_KEY` | Variable | Default platform publishable key (`lp_pub_...`). |
| `LOOMA_PAY_SECRET_KEY` | Variable / Secret | Platform OAuth client secret (`lp_sec_...`) used **exclusively** for OAuth 2.0 token exchange (`/oauth/token`), token refresh, and deauthorization (`/oauth/deauthorize`). Never used as an unconnected fallback for store payments. |
| `LOOMA_PAY_WEBHOOK_SECRET` | Secret | Platform webhook signing secret fallback when not provided per-connection during OAuth exchange. |
| `CREDENTIAL_ENCRYPTION_KEY` | Secret | Master key used by `credentialVault.ts` to encrypt all stored merchant tokens at rest in PostgreSQL (`payment_provider_connections`). |

---

## 4. Brand & Icon Asset Binding

Looma binds Looma Pay and merchant custom logos across both **Seller Studio** and **Marketplace Checkout** using a 3-tier resolution strategy:

1. **Dynamic API Fields**:
   - **From `POST /oauth/token` and `GET /api/connect/account`**: `LoomaPayPaymentProvider` extracts `data.icon_url` / `data.iconUrl` and `data.account.logo_url` / `data.logoUrl` and persists them in `payment_provider_connections.metadata` as well as returning `iconUrl` and `logoUrl` on `GET /api/payments/providers` and `GET /api/payments/checkout-config`.
   - **From `POST /api/payments/initialize`**: Extracts `body.iconUrl` (`body.icon_url`) and `body.logoUrl` (`body.logo_url`) and returns them to the checkout client.
2. **Static Icon URL Fallback**:
   - When a merchant has not set a custom logo, `PaymentService.ts`, `PaymentSettingsManager.tsx`, `MarketplaceCheckoutView.tsx`, and `commerce.ts` default to:
     `https://looma-pay.prigidcollection.workers.dev/looma-logo.svg`
   - Any `<img />` element rendering a dynamic `logoUrl` or `iconUrl` includes an `onError` handler that falls back to `https://looma-pay.prigidcollection.workers.dev/looma-logo.svg`.
3. **Content-Security-Policy (CSP)**:
   - `/index.html` and `/src/worker.ts` allowlist `https://looma-pay.prigidcollection.workers.dev` and `data:` in `img-src`.

---

## 5. Merchant Onboarding Flows (Seller Studio)

Merchants connect Looma Pay in **Seller Studio → Payment Providers** (`PaymentSettingsManager.tsx`). Two connection modes are supported:

### 5.1. OAuth 2.0 Merchant Connect (1-Click Popup)
1. **Initiation (`POST /api/payments/providers/loomapay/connect`)**:
   - Generates a cryptographic `state` (24 random bytes, base64url) and `codeVerifier`, stored in `payment_oauth_states` with a 15-minute expiration.
   - Builds the authorization URL:
     ```text
     {LOOMA_PAY_BASE_URL}/oauth/authorize
       ?response_type=code
       &client_id={LOOMA_PAY_OAUTH_CLIENT_ID}
       &redirect_uri={ORIGIN}/api/payments/oauth/callback
       &scope=account:read payments:write payments:read refunds:write
       &state={STATE}
     ```
2. **Callback & Token Exchange (`GET /api/payments/oauth/callback`)**:
   - Validates `state` against `payment_oauth_states` (single-use, time-bounded).
   - Exchanges `code` via `POST {LOOMA_PAY_BASE_URL}/oauth/token` with `{ grant_type: "authorization_code", client_id, client_secret, code, redirect_uri }`.
   - Enriches merchant account details via `GET {LOOMA_PAY_BASE_URL}/api/connect/account` (`display_name`, `email`, `default_currency`, `icon_url`, `logo_url`).
   - Encrypts `accessToken`, `refreshToken`, `publishableKey`, and `webhookSecret` via AES-256-GCM and upserts into `payment_provider_connections` with `status = "CONNECTED"`, `isActive = true`.
   - Updates `stores.active_payment_provider = "loomapay"` if no primary active provider was set.
   - Emits a `window.opener.postMessage({ type: "OAUTH_AUTH_SUCCESS", provider: "loomapay" }, origin)` event to refresh Seller Studio and closes the popup.

### 5.2. Manual Direct API Keys (`POST /api/payments/providers/loomapay/manual-connect`)
- Merchants can directly supply:
  - `accessToken`: Looma Pay Secret Key (`lp_sec_live_...` or `lp_sec_test_...`) — **required**
  - `publishableKey`: Looma Pay Publishable Key (`lp_pub_...`) — optional
  - `webhookSecret`: Looma Pay Webhook Signing Secret (`whsec_...`) — optional
  - `accountId`: Looma Pay Merchant ID (`lp_acct_...`) — optional
  - `accountName` & `livemode`
- Credentials are encrypted with AES-256-GCM and stored in `payment_provider_connections`, and the connection is automatically activated for checkout.

### 5.3. Multi-Provider Activation (`POST /api/payments/providers/:provider/set-active`)
- Each connected provider (`loomapay`, `stripe`, `paystack`, `flutterwave`) can be toggled **Active** or **Inactive** independently (`payment_provider_connections.is_active`).
- Multiple gateways can be active simultaneously on a storefront; all active gateways are returned by `GET /api/commerce/payments/checkout-config` and displayed to buyers under **Card & Mobile Money**.

### 5.4. Token Refresh & Deauthorization
- **Refresh**: `LoomaPayPaymentProvider.refreshCredentials()` exchanges `refreshToken` at `POST {LOOMA_PAY_BASE_URL}/oauth/token` (`grant_type: "refresh_token"`).
- **Disconnect**: `POST /api/payments/providers/loomapay/disconnect` calls `POST {LOOMA_PAY_BASE_URL}/oauth/deauthorize` with `{ client_id, looma_user_id: connection.accountId }` and marks the connection `DISCONNECTED`.

---

## 6. Storefront Checkout & Payment Lifecycle

### 6.1. Discovering Active Payment Gateways
- **Endpoint**: `GET /api/commerce/payments/checkout-config?store={storeIdOrSlug}`
- **Access**: Public (accessible to both signed-in users and guests; unverified `X-Active-Profile-Id` headers are stripped at the Worker edge so public checkout config requests never fail with `401`).
- **Behavior**:
  - Queries `payment_provider_connections` for the store where `status = 'CONNECTED'`, `is_active = true`, and `encrypted_access_token IS NOT NULL`.
  - Returns `availableProviders` with `{ provider, displayName, publishableKey, accountCurrency, livemode, iconUrl, logoUrl }` alongside `activeProvider`, `storeCurrency`, and `codPolicy`.
  - Never hardcodes Stripe or any fallback gateway; only genuinely connected and active providers are returned.
- **Checkout UI (`MarketplaceCheckoutView.tsx`)**:
  - Compact payment method `<select>` dropdown offers:
    1. **Card & Mobile Money — Instant encrypted online payment**
    2. **Cash on Delivery** (when enabled by store COD policy)
    3. **Direct Invoice & Wallet** (when enabled by store policy)
  - When **Card & Mobile Money** is selected, renders compact selectable pills for each active gateway in `availableProviders` with its bound `logoUrl` / `iconUrl`.

### 6.2. Payment Initialization
- **Endpoint**: `POST /api/commerce/payments/initialize`
- **Idempotency**: Protected at the Looma Worker edge via `X-Idempotency-Key` (coalesces concurrent in-flight requests and caches successful initialization responses for 5 minutes).
- **Server-Side Pricing & Validation (`routes/payments.ts` & `PaymentService.ts`)**:
  - Re-computes item prices, variant adjustments, stock availability, coupon discounts, and shipping fees authoritatively from PostgreSQL (client-supplied totals are never trusted).
  - Resolves currency conversion rate via `getExchangeRate(finalCurrency, baseCurrency)` when the charged currency differs from the store's base currency.
  - Inserts a `PENDING` transaction record into `payment_transactions` with `expectedSettlementAmount`, `expectedSettlementCurrency`, `providerAccountId`, and full cart/customer/address snapshot in `metadata`.
- **Upstream Call (`POST {LOOMA_PAY_BASE_URL}/api/payments/initialize`)**:
  - Authenticates with the store's decrypted `accessToken` (`Authorization: Bearer <key>`, plus `X-Looma-Secret-Key: <key>` if `lp_sec_*`).
  - Sends structured payload:
    - `amount` (minor units / cents), `amountDecimal`, `currency`, `reference`
    - `customerName`, `customerEmail`, `customerPhone`, `shippingAddress`, `billingAddress`, `note`
    - `lineItems` (`name`, `quantity`, `unitAmountMinor`, `totalAmountMinor`, `productId`), `shippingMinor`, `discountMinor`
    - `checkoutSource: "looma_commerce"`, `skipCustomerForm: true`, `checkoutCustomerFields: []` (prevents duplicate customer form entry on Looma Pay hosted checkout since Looma already collected shipping & contact details)
    - `customerIdentity` (`model: "looma_account" | "guest_checkout"`, `loomaUserId`, `customerId`, `businessProfileId`)
    - `callbackUrl` (`...?reference=<ref>&provider=loomapay`) and `cancelUrl`
  - Normalizes the returned `checkoutUrl` / `authorizationUrl` / `checkoutPath` via `normalizeLoomaPayCheckoutUrl()` and returns `{ authorizationUrl, reference, provider: "loomapay", iconUrl, logoUrl }` to redirect the buyer.

### 6.3. Payment Verification & Atomic Order Finalization
- **Endpoint**: `GET /api/commerce/payments/verify/:reference?store={storeId}`
- **Upstream Verification (`GET {LOOMA_PAY_BASE_URL}/api/payments/verify/:reference`)**:
  - Calls Looma Pay using the store's decrypted merchant credentials.
  - Confirms `status === "paid"` (and `verified !== false`).
- **Invariant Validation (`validatePaymentVerificationInvariants` in `paymentSecurity.ts`)**:
  - Verifies 6 strict invariants before marking any payment as paid:
    1. Provider status is `paid` (`success === true`).
    2. Provider `reference` matches `payment_transactions.reference`.
    3. Provider `storeId` (if returned) matches `payment_transactions.store_id`.
    4. Provider `providerAccountId` matches `payment_transactions.provider_account_id`.
    5. Charged `amount` (minor units) matches `expectedSettlementAmount`.
    6. Charged `currency` matches `expectedSettlementCurrency`.
  - If any invariant fails, the transaction is marked `FAILED`, an `INVARIANT_MISMATCH` audit log is written, and HTTP `409` is returned.
- **Atomic Order Creation (`finalizeVerifiedOrder` in `PaymentService.ts`)**:
  - Acquires a PostgreSQL transaction lock on the `payment_transactions` row to prevent race conditions between browser callback verification and asynchronous webhooks.
  - Decrements product/variant stock atomically. If a concurrent checkout depleted stock in the meantime, triggers an **automated oversell refund** (`processRefund`) and logs `OVERSELL_AUTO_REFUNDED`.
  - Creates the order in `orders` and line items in `order_items` with `paymentStatus = "PAID"`, `status = "CONFIRMED"`, `paymentMethod = "loomapay"`.
  - Writes a double-entry `PAYMENT_CAPTURED` record in `financial_ledger_entries`.
  - Clears the buyer's server cart (`store_cart_items`), dispatches order confirmation emails/notifications, and enqueues a Firestore sync event (`ORDER_CREATED`).
- **Client Recovery**:
  - If the buyer's network drops during redirect return, `savePendingVerification()` in `src/utils/paymentHardeningLogic.ts` persists the reference in `sessionStorage` (24h TTL) and displays a banner allowing one-tap retry of `/api/commerce/payments/verify/:reference`.

---

## 7. Webhook Handling & Signature Verification

- **Endpoint**: `POST /api/payments/webhooks/loomapay` (or store-scoped `POST /api/payments/webhooks/loomapay?storeId={storeId}`)
- **Forwarded Headers** (allowlisted in `src/worker.ts`):
  - `x-looma-signature`
  - `x-looma-signature-256`
  - `x-webhook-signature`
  - `x-looma-event`
  - `x-looma-timestamp`
  - `looma-account` / `x-looma-account`
- **Signature Verification (`verifyLoomaPayWebhookSignature` in `paymentSecurity.ts`)**:
  - Supports two HMAC-SHA256 signing formats using constant-time `timingSafeEqual`:
    1. **Timestamped Header (`X-Looma-Signature: t=<unix_seconds>,v1=<hmac_sha256_hex>`)**:
       - Enforces a replay-protection tolerance window (`DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300` seconds).
       - Computes `HMAC_SHA256(webhookSecret, "${timestamp}.${rawBody}")`.
    2. **Raw-Body Header (`X-Looma-Signature-256` or `X-Webhook-Signature`)**:
       - Accepts optional `sha256=` prefix and computes `HMAC_SHA256(webhookSecret, rawBody)`.
- **Account Isolation & Idempotency**:
  - Validates that the webhook payload's `looma_merchant_id` / `account` matches the store connection's `accountId`.
  - Derives a deterministic event ID via `deriveDeterministicWebhookEventId("loomapay", eventType, payload.id, rawBody)` and records it in `payment_webhook_events` to guarantee idempotent single processing.
- **Handled Events**:
  - `payment.succeeded` / `status === "paid"` → Verifies invariants, finalizes order, records `PAYMENT_CAPTURED` ledger entry.
  - `payment.failed` / `status === "failed"` → Marks transaction `FAILED`.
  - `payment.refunded` / `status === "refunded"` → Marks transaction and order `REFUNDED`, restores inventory, and records `PAYMENT_REFUNDED` ledger entry.

---

## 8. Refunds (Seller & Buyer Flows)

- **Seller Refund Endpoint**: `POST /api/payments/refund` (Owner-only via `requireAdmin`, rate-limited).
- **Buyer Refund Endpoint**: `POST /api/marketplace/orders/:id/refund` (authenticated buyer for eligible paid online orders prior to shipment).
- **Upstream Call (`POST {LOOMA_PAY_BASE_URL}/api/payments/refund`)**:
  - Sends `{ reference, transactionId, amount, reason }` authenticated with the store's decrypted Looma Pay credentials.
- **Database & Ledger Updates**:
  - Inserts a `SUCCEEDED` record into `payment_refunds`.
  - Updates `payment_transactions.status` (`REFUNDED` or `PARTIALLY_REFUNDED`) and `orders.payment_status = "REFUNDED"`, `orders.status = "CANCELLED"` (on full refund).
  - Restores product/variant inventory via `restoreOrderInventoryTx`.
  - Appends a negative `PAYMENT_REFUNDED` entry in `financial_ledger_entries` (`computeRefundLedgerBreakdown`).
  - Enqueues an `ORDER_UPDATED` event to notify the buyer and seller in real time.

---

## 9. Database Schema Summary (`@workspace/db`)

| Table | Purpose in Looma Pay Integration |
| :--- | :--- |
| `payment_provider_connections` | Stores per-store `loomapay` connections, encrypted credentials (`encrypted_access_token`, `encrypted_refresh_token`, `encrypted_publishable_key`, `encrypted_webhook_secret`), `account_id`, `account_name`, `account_currency`, `is_active`, `livemode`, and branding `metadata` (`icon_url`, `logo_url`). |
| `payment_oauth_states` | Short-lived (15 min) CSRF/PKCE state tokens for OAuth 2.0 popup flows. |
| `payment_transactions` | Lifecycle of every checkout session (`PENDING`, `PROCESSING`, `PAID`, `FAILED`, `EXPIRED`, `REFUNDED`, `PARTIALLY_REFUNDED`, `DISPUTED`), settlement invariants, and cart snapshot. |
| `payment_refunds` | Full and partial refund records linked to `payment_transactions`. |
| `payment_webhook_events` | Idempotency log of processed Looma Pay webhook events (`event_id`, `event_type`, `status`, `payload`). |
| `financial_ledger_entries` | Immutable double-entry financial ledger (`PAYMENT_CAPTURED`, `PAYMENT_REFUNDED`, `DISPUTE_DEBIT`) tracking gross amount, commission, provider fee, and net vendor payable amount. |
| `payment_audit_logs` | Security and compliance audit trail (`OAUTH_INITIATED`, `CONNECTED`, `SET_ACTIVE`, `PAYMENT_INITIALIZED`, `PAYMENT_VERIFIED`, `REFUND_ISSUED`, `INVARIANT_MISMATCH`). |
