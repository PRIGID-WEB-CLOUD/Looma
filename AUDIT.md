# LOOMA MONOREPO & COMMERCE — SECURITY AUDIT & MASTER REMEDIATION REPORT

- **Repository**: `PRIGID-WEB-CLOUD/Looma-`
- **Target Branch**: `integration/commerce-monorepo`
- **Audit & Remediation Scope**: Full repository — Looma Social App & Edge Worker (`src/worker.ts`, `server.ts`), Root & Commerce Firestore Security Rules (`/firestore.rules`, `/commerce/firestore.rules`), Admin Console (`/admin`), Landing Page, and Looma Commerce multi-tenant sub-repository (`/commerce`)
- **Document Structure**:
  - **Part I (Sections A–N)**: Original Read-Only Full-Repository Security Audit Baseline (**Verdict at Baseline: NOT PRODUCTION READY — FAIL**)
  - **Part II (Deliverables A–F)**: Master Security Remediation, Immutable Financial Ledger, Live Neon PostgreSQL Migration & 30-Scenario Test Evidence, and Live Production Deployment Report (**Current Verdict: DEPLOYED LIVE & SMOKE-VERIFIED** — remaining operational hygiene: rotate chat-shared Cloudflare token & Neon password, set `DHL_WEBHOOK_SECRET`/`TIKTOK_WEBHOOK_SECRET`, and deploy `/commerce/firestore.rules` if Commerce uses a separate Firebase project)

---

## A. Executive Security Assessment

An independent, line-by-line source code audit of the entire Looma monorepo—re-verifying prior audit claims against real handlers, middleware, database schemas, Firestore rules, and executable test suites—confirms that **Looma Commerce is NOT production-ready for multi-tenant vendor payments or strict tenant isolation**, and several **Critical** and **High** vulnerabilities also exist across the broader repository.

### Verified Finding Counts
| Severity | Count | Key Themes |
| :--- | :---: | :--- |
| **Critical** | **12** | Silent fallback to global platform payment credentials & disconnected gateways; global-only webhook secrets; broken webhook idempotency (non-unique index); webhook never creates orders or deducts stock when customer closes browser; broken payment verification (no amount/currency/account/reference checks + Stripe `status === "complete"` bug); unauthenticated public write to `/mail/{mailId}` email queue; plaintext platform OAuth secret leakage & plaintext secret storage; reflected XSS & open redirect in OAuth callbacks; unsigned Google OAuth state & Business Profile ownership bypasses; stored XSS via same-origin SVG upload; unauthenticated Meta/DHL/TikTok webhooks; hardcoded production encryption key fallback |
| **High** | **9** | Missing composite tenant FKs & severe Drizzle migration drift; client-controlled shipping fees, coupon over-redemption & concurrent verify race; Business Profile re-verification gap in `requireAdmin` & `marketplace.ts`; Firestore rules flaws (`commerceStoreId` client overwrite, spoofable BP notifications, post counter inflation); SSRF via redirect-following in `/api/link-preview`; path traversal prefix bypass in root `/server.ts`; stack trace disclosure in production 500s; tenant resolution precedence edge cases; unvalidated mass-input admin routes & repo hygiene debt |
| **Medium** | **3** | Host-header reflection in `robots.txt`/`sitemap.xml`; orphaned `usersTable` & sessions on `DELETE /team/:id`; checked-in JSON fallback DBs, duplicate admin app directory, and stray patch scripts |

### Explicit Retractions of Earlier Audit Claims
Prior audit passes over-classified several areas as `PASS` based on helper names or partial guards rather than full request-to-database lifecycle traces. Those conclusions are formally corrected here:

1. **Per-Store Payment Gateway Isolation**: Previously overstated; verified as **FAIL**. `PaymentService.getDecryptedConnection()` (`PaymentService.ts:731-828`) selects `DISCONNECTED`/`REVOKED` rows and synthesizes a virtual `"CONNECTED"` connection from global platform env vars (`STRIPE_SECRET_KEY`, `PAYSTACK_SECRET_KEY`, `FLUTTERWAVE_SECRET_KEY`). All three providers also fall back via `connection.accessToken || this.getPlatformSecretKey()`.
2. **Store-Specific Webhook Verification**: Previously overstated; verified as **FAIL**. `handleIncomingWebhook()` (`PaymentService.ts:1158`) calls `provider.handleWebhook()` with no `secretOverride` before resolving `storeId`. Per-store `encryptedWebhookSecret` is never read.
3. **Webhook Idempotency**: Previously overstated; verified as **FAIL**. `payment_webhook_events` (`schema/index.ts:732`) defines a **non-unique** `index()` on `(provider, event_id)`, and `handleIncomingWebhook()` inserts a fresh `randomUUID()` with `.onConflictDoNothing()`, which never conflicts and never short-circuits duplicate processing.
4. **Webhook Order Finalization (Browser-Close Resilience)**: Verified as **FAIL**. `handleIncomingWebhook()` (`PaymentService.ts:1208`) only updates `ordersTable` if `existingTx.orderId` is already non-null. Because `initializeCheckout()` creates `payment_transactions` with `orderId: null`, closing the browser after payment causes the webhook to mark the transaction `"paid"` without ever creating an order or deducting inventory.
5. **Payment Verification (Amount / Currency / Account / Reference Integrity)**: Verified as **FAIL**. `verifyCheckout()` ignores `params.storeId` on lookup, never validates returned `amount`, `currency`, `reference`, or Stripe connected `account`, and `StripePaymentProvider.verifyPayment()` (`363`) treats `session.status === "complete"` as paid even when `payment_status !== "paid"`.
6. **Database Tenant Integrity**: Verified as **FAIL**. Zero composite tenant foreign keys exist across child tables, `payment_refunds.transaction_id` has no FK at all, `0000_old_paladin.sql` is an obsolete single-tenant migration, and `PaymentService.ts` executes runtime `CREATE TABLE IF NOT EXISTS` DDL with `DEFAULT 'store-main'`.
7. **Test Verification Status**: Root tests (`npm run test`) pass **160/160**, and two isolated Commerce utility tests pass (`2/2`, `3/3`). However, `commerce/` workspace tests (`sso.test.ts`, `audit-regression.test.ts`) could **not** execute in this read-only environment because `commerce/` has uninstalled pnpm workspace dependencies (`ERR_MODULE_NOT_FOUND: @workspace/db`, `express`), and static inspection confirms those tests run against a JSON fallback file rather than PostgreSQL and contain **zero** tests for payment isolation, webhooks, concurrency, or DB constraints.

---

## B. Store Isolation & Tenant Resolution Audit

**Inspected Files**:
- `/commerce/artifacts/api-server/src/middleware/tenantContext.ts` (lines 1–322)
- `/src/worker.ts` (Commerce proxy & header sanitization, lines 2390–2465)

### Direct Answers to All 8 Tenant Resolution Questions

1. **Does the old default-store fallback (`store-001`, `luxe-boutique`, `allStores[0]`) still exist in `tenantContext.ts`?**
   - **No.** It has been removed from `tenantContext.ts`. Repository-wide grep confirms `store-001` only remains in `/commerce/lib/db/src/seed.ts:20,86` and test fixtures (`/src/utils/commerceProxyLogic.test.ts`).

2. **Under what exact conditions does any fallback execute?**
   - `tenantContext.ts` executes an explicit 8-step ordered resolution pipeline (`lines 169–268`):
     - **Guard (`169-180`)**: On seller/admin paths (`isSellerAdminPath(checkPath)`), if an authenticated non-`PLATFORM_ADMIN` session exists and client supplies an `X-Store-Id`/`?storeId=` that disagrees with `sessionBoundStoreId`, it **rejects with HTTP `403 TENANT_SESSION_MISMATCH`**.
     - **Step 1 (`183-188`)**: On admin paths, `/api/auth/me`, and `/api/auth/logout`, binds `storeRecord` from `sessionBoundStoreId` (or `storeIdHeader` for `PLATFORM_ADMIN`).
     - **Step 2 (`191-196`)**: Unauthenticated `/api/auth/me` fails closed with `401`.
     - **Step 3 (`199-202`)**: Explicit `X-Store-Id` header or `?storeId=` query param.
     - **Step 4 (`205-212`)**: Explicit `X-Publishable-Key` / `?publishableKey=` header/query.
     - **Step 5 (`215-224`)**: `?store=<slug>` query param or hostname subdomain slug (`tenantInfo.type === "subdomain"`).
     - **Step 6 (`227-243`)**: Custom domain (`tenantInfo.type === "custom_domain"`), matching both normalized (`www.`-stripped) and raw host.
     - **Step 7 (`246-253`)**: Authenticated `BUSINESS`/`BUSINESS_OWNER`/`PLATFORM_ADMIN` session fallback on neutral API hosts when no explicit storefront tenant was specified.
     - **Step 8 (`255-268`)**: On `/api/payments/verify/:reference`, if no store was resolved yet, performs a global lookup on `payment_transactions.reference` to infer `storeId`.

3. **Can an unknown store ID resolve to another store?**
   - **Generally no**, if no secondary identifier (host subdomain/custom domain) is present: Step 3 queries `WHERE stores.id = storeIdHeader`, gets `undefined`, and if no subsequent step matches, line `277` fails closed with `404 TENANT_RESOLUTION_FAILED`.
   - **Edge case**: Because `if (!storeRecord && ...)` cascades sequentially, an unknown `X-Store-Id` header sent to a valid store's subdomain or custom domain will silently fall through Step 3 to Step 5/6 and resolve to the host's store instead of rejecting the invalid `X-Store-Id` with `404`.

4. **Can a request without a valid tenant resolve to a default store?**
   - **No** for unauthenticated requests to tenant-bound routes (`270-282` returns `401` on `/api/auth/*` or `404 TENANT_RESOLUTION_FAILED` elsewhere).
   - **Exception**: Authenticated merchant sessions on neutral hosts fall back to their own `sessionBoundStoreId` (Step 7, lines `246-253`), and `/api/payments/verify/:reference` resolves globally by `reference` (Step 8, lines `255-268`).

5. **Does an authenticated session override an untrusted client-supplied store ID?**
   - **Yes on admin paths (`isSellerAdminPath`)**: Lines `169-188` reject mismatches with `403` and bind from `sessionBoundStoreId` (`requireAdmin.ts:286` repeats this check).
   - **Note on public storefront paths**: If a logged-in merchant visits a public storefront path (e.g., `/api/products`) with another store's `?storeId=`, Step 1 does not run and Step 3 resolves the public storefront, which is appropriate for browsing another public store, while admin routes remain locked to `sessionBoundStoreId`.
   - **Gap in `verifyCheckout`**: `PaymentService.verifyCheckout()` (`PaymentService.ts:1000-1007`) queries `payment_transactions` by `reference` alone and overwrites `storeId = transaction.storeId || params.storeId`, bypassing `req.storeId` isolation at the service layer.

6. **Can a public customer select a store without gaining access to merchant administration?**
   - **Yes for admin APIs guarded by `requireAdmin` / `requireSuperAdmin`**: Public store selection sets `req.storeId`, but merchant routes require a valid session cookie/bearer token whose `session.storeId === req.storeId`, a `BUSINESS`/`BUSINESS_OWNER`/`PLATFORM_ADMIN` role, and an active `team_members` row (`requireAdmin.ts:271-316`).
   - **However**, see Section C regarding authentication and team-invite bypasses that can mint merchant accounts outside Looma Business Profile ownership.

7. **Do custom domains and publishable keys resolve to the correct store?**
   - **Publishable keys (`205-212`)**: Resolve by `stores.publishableKey` (`unique()`).
   - **Custom domains (`227-243`)**: Resolve by `stores.customDomain` (`unique()`).
   - **Precedence bug**: Because Step 3 (`X-Store-Id`/`?storeId=`) and Step 4 (`publishableKey`) execute **before** Step 5 (subdomain) and Step 6 (custom domain), an unauthenticated request to `store-a.example.com/api/products?storeId=<store-b-id>` resolves to **Store B** on Store A's custom domain.

8. **Does every tenant-dependent route fail closed when resolution fails?**
   - **Mostly yes**, with notable exclusions mounted **before** `tenantContextMiddleware` (`app.ts:224-272`):
     - `/api/webhooks/*` (`webhooks.ts`) — Meta webhooks resolve tenant from unverified payload `recipientId` / `pageId` (Critical F-11).
     - `/api/payments/webhooks/:provider` (`payments.ts`) — relies on global platform webhook secrets rather than tenant secrets (Critical F-02).
     - `/api/channels/dhl/webhook` (`dhl.ts`) — accepts attacker-supplied `storeSlug`/`storeId` without signature verification (Critical F-11).
     - `/api/auth/google/callback` (`auth.ts`) — trusts unsigned base64url `state.storeId` (Critical F-09).
     - `/api/uploads/*` (`src/worker.ts:2435`) — proxied without tenant check or auth, serving uploaded SVGs same-origin (Critical F-10).

---

## C. Looma Business Profile Ownership Audit

### Proven Identity & Ownership Chain

```
Firebase Auth (UID)
   │
   ▼ (Firestore: /businessProfiles/{bpId})
Business Profile  ── fields: ownerUid, status ('ACTIVE'), commerceStoreId, commerceStoreSlug
   │
   ▼ (Firestore: /businessMemberships/{bpId}_{uid})
Business Membership ── fields: businessProfileId, userId, role (OWNER|ADMIN|EDITOR|VIEWER), status ('ACTIVE')
   │
   ▼ (Looma Worker: src/worker.ts -> verifyBusinessMembershipServer())
Internal Signed Bridge (HMAC/Secret headers: x-internal-secret)
   │
   ▼ (Commerce PostgreSQL: stores, users, team_members, sessions, commerce_sso_codes)
Commerce Store ── stores.businessProfileId (UNIQUE), stores.ownerFirebaseUid
                  sessions.businessProfileId, users.firebaseUid
```

### Where Ownership IS Enforced (Verified Positive Controls)
- **Looma Edge Worker (`/src/worker.ts:1760-1861`)**: `verifyBusinessMembershipServer(env, uid, bpId, allowedRoles)` fetches `/businessProfiles/{bpId}` and `/businessMemberships/{bpId}_{uid}` directly from Firestore via service account, requiring `businessProfile.status === 'ACTIVE'`, `membership.status === 'ACTIVE'`, and an allowed role (`OWNER`/`ADMIN`/etc.) before calling:
  - `POST /api/internal/stores/provision` (`worker.ts:1864-1989`)
  - `POST /api/internal/stores/sync` (`worker.ts:1991-2069`)
  - `POST /api/internal/sso/issue-code` (`worker.ts:2071-2167`)
  - `POST /api/internal/sessions/revoke` (`worker.ts:2169-2232`)
- **Commerce Internal SSO/Provision (`/commerce/artifacts/api-server/src/routes/sso.ts`)**:
  - `storesTable.businessProfileId` (`schema/index.ts:31`) is a persistent `UNIQUE` column linking a Commerce store 1:1 to a Looma Business Profile.
  - `/api/internal/stores/sync` (`sso.ts:363`) safely looks up the store by `businessProfileId` rather than trusting client-supplied `storeId`.
  - `/api/sso/exchange` (`sso.ts:231-320`) atomically consumes a single-use hashed code from `commerce_sso_codes` and binds `sessions.businessProfileId` and `sessions.storeId`.

### Where Business Profile Ownership IS Bypassed or Incomplete (FAIL / PARTIAL)
1. **Direct Commerce Auth Bypasses (`routes/auth.ts:127-152, 216-356`)**:
   - `POST /api/auth/firebase` and `GET /api/auth/google/callback` authenticate `BUSINESS`/`BUSINESS_OWNER` users solely from Commerce's local `usersTable` without checking Firestore `businessProfiles/{bpId}` status or `businessMemberships/{bpId}_{uid}` active status. A user removed from a Looma Business Profile can still sign in directly via Firebase/Google into Commerce if their local row remains.
2. **Team Invite/Accept Bypasses Business Memberships (`routes/store.ts:1517, 1740-1780`)**:
   - `POST /api/team/invite` and unauthenticated `POST /api/team/accept` create `BUSINESS_OWNER`/`BUSINESS` users and `team_members` rows locally in Commerce PostgreSQL without creating or checking a Looma `businessMemberships/{bpId}_{uid}` document.
3. **No Per-Request BP Ownership Verification in `requireAdmin` (`middleware/requireAdmin.ts:112-115, 290-309`)**:
   - `requireAdmin` validates `session.storeId === req.storeId` and local `team_members.status === "active"`, but **never verifies** that `req.store.businessProfileId === session.businessProfileId` or that the Looma Business Profile / Membership is still `ACTIVE`.
   - Retains a legacy fallback (`lines 112-115`): `if (systemRole === "BUSINESS_OWNER") return "Owner";` even when no `team_members` row exists!
4. **Marketplace Merchant Checks Ignore Delegated BP Roles (`routes/marketplace.ts:657, 969`)**:
   - Checks only `store.ownerFirebaseUid === uid || store.ownerId === uid`, ignoring active Looma `ADMIN`/`EDITOR` memberships and never verifying BP active status.
5. **Firestore Rule Allows Client Overwrite of `commerceStoreId` (`/firestore.rules:2107-2110`)**:
   - Business Profile Owners/Admins can directly mutate `commerceStoreId` and `commerceStoreSlug` from the browser client, which can desynchronize or hijack client-side store bindings checked in `src/worker.ts:1911, 2102`.

---

## D. Payment Gateway Isolation & Routing Policy Audit

**Inspected Files**:
- `/commerce/artifacts/api-server/src/services/payments/PaymentService.ts` (lines 711–997)
- `/commerce/artifacts/api-server/src/services/payments/StripePaymentProvider.ts` (lines 226, 338, 408)
- `/commerce/artifacts/api-server/src/services/payments/PaystackPaymentProvider.ts` (lines 182, 306, 336)
- `/commerce/artifacts/api-server/src/services/payments/FlutterwavePaymentProvider.ts` (lines 157, 218, 249)

### Exact Provider Selection Decision Tree (Verified in Code)

| Connection State for `(storeId, provider)` | Actual Runtime Behavior (`PaymentService.ts`) | Expected Safe Policy | Verdict |
| :--- | :--- | :--- | :---: |
| **1. Vendor-Connected (`isActive=true, status='CONNECTED'`)** | Step 1 (`713-719`) selects the store's row and decrypts `encryptedAccessToken`. If `accessToken` is unexpectedly null/empty, all 3 providers still execute `connection.accessToken \|\| this.getPlatformSecretKey()`! | Use ONLY store's decrypted credential; fail closed if missing/undecryptable. | **PARTIAL** |
| **2. Vendor Connected but `isActive=false`** | Step 2 (`722-729`) still selects it. | Only select active connected gateway unless explicitly specified for historical refund/verify. | **PARTIAL** |
| **3. Disconnected / Revoked (`status='DISCONNECTED'` or `'REVOKED'`)** | **Steps 3 & 4 (`731-748`) DROP the `status === "CONNECTED"` filter** and return the disconnected row! For `initializeCheckout` (`953`), `connection.status !== "CONNECTED"` blocks checkout *only if* the row exists; however, `verifyCheckout` (`1014`) and `processRefund` (`1064`) do NOT check `status`, and if `encryptedAccessToken` was nulled on disconnect, providers silently fall back to `this.getPlatformSecretKey()`. | Never return `DISCONNECTED`/`REVOKED` rows for checkout initialization; never fall back to platform keys. | **FAIL** |
| **4. Missing Gateway Connection (No DB Row)** | Lines `750-828` check `app_settings` (`${provider}_secret_key`), `provider_plugins`, and then **global `process.env.STRIPE_SECRET_KEY` / `PAYSTACK_SECRET_KEY` / `FLUTTERWAVE_SECRET_KEY`**, returning a synthetic `{ id: "virtual_...", status: "CONNECTED", isActive: true, accessToken: legacyKey }`! Additionally, `getActiveCheckoutConfig()` (`901-906`) injects every `isPlatformConfigured()` provider into every store's public checkout config. | Return `null` / `NOT_CONNECTED` and fail checkout with `503 Payment gateway not configured for this store`. | **FAIL** |
| **5. Failed Provider Initialization** | `initializeCheckout()` (`958-978`) inserts a `payment_transactions` row with `status: "pending"` BEFORE calling `provider.initializePayment()`, leaving orphaned pending records on provider failure and exposing `err.stack` in `routes/payments.ts:642`. | Mark transaction `failed` on provider error and return sanitized error without stack trace. | **FAIL** |

### Store A vs. Store B Isolation Trace
- **Store A connected to Stripe Account A; Store B has NO Stripe connection (or disconnected Stripe)**:
  - When a customer checks out at **Store B**, `getActiveCheckoutConfig(storeB)` (`901-906`) sees `process.env.STRIPE_SECRET_KEY` via `provider.isPlatformConfigured()` and advertises Stripe as an active gateway for Store B.
  - `initializeCheckout({ storeId: storeB, provider: "stripe" })` calls `getDecryptedConnection(storeB, "stripe")`, which synthesizes `virtual_stripe` using Looma's global `STRIPE_SECRET_KEY` (`793, 808-827`), silently routing Store B's customer funds into **Looma's platform Stripe account**!
- **Store A connected vs. Store B connected**:
  - Separate `payment_provider_connections` rows filtered by `eq(storeId, ...)` prevent Store A from reading Store B's DB credentials directly, **except** if Store A's `encryptedAccessToken` is null/empty (e.g., partial OAuth or after disconnect), in which case `connection.accessToken || this.getPlatformSecretKey()` silently falls back to platform credentials.

---

## E. Payment Verification & Checkout Attribution Audit

### Provider-by-Provider Verification Check Matrix

| Required Verification Check | Stripe (`StripePaymentProvider.ts:337-405` + `PaymentService.ts:999-1047`) | Paystack (`PaystackPaymentProvider.ts:305-333` + `PaymentService.ts:999-1047`) | Flutterwave (`FlutterwavePaymentProvider.ts:217-246` + `PaymentService.ts:999-1047`) |
| :--- | :---: | :---: | :---: |
| **Transaction reference matches** | **FAIL** — Uses `params.queryParams?.session_id` (`351`) without verifying `session.client_reference_id === params.reference`! | **PARTIAL** — Queries Paystack by `params.reference`, but `verifyCheckout` does not assert `verification.reference === transaction.reference`. | **PARTIAL** — Queries by `tx_ref=params.reference`, but `verifyCheckout` does not assert `verification.reference === transaction.reference`. |
| **Store ID matches** | **FAIL** — `verifyCheckout` (`1000-1007`) queries `payment_transactions` by `reference` ONLY (ignoring `params.storeId`), and neither provider nor `verifyCheckout` verifies `session.metadata.storeId === transaction.storeId`. | **FAIL** — Same `verifyCheckout` lookup omits `storeId`; never checks `data.metadata?.storeId === transaction.storeId`. | **FAIL** — Same `verifyCheckout` lookup omits `storeId`; never checks `data.meta?.storeId === transaction.storeId`. |
| **Provider account identity matches** | **FAIL** — Does not check Stripe `account` / connected account match; sets `Stripe-Account` header only if `!connection.accessToken` (`346`). | **FAIL** — No merchant/account ID verification against `connection.accountId`. | **FAIL** — No merchant/account ID verification against `connection.accountId`. |
| **Expected vs. Actual amount matches** | **FAIL** — Never compared! Worse: `StripePaymentProvider.initializePayment` (`242-261`) converts `params.amount` via live FX into `targetCurrency`, whereas `payment_transactions.amount` stores pre-conversion amount. | **FAIL** — `verification.amount` returned from Paystack is logged (`1043`) and **never compared** against `transaction.amount`. | **FAIL** — `verification.amount` is **never compared** against `transaction.amount`. |
| **Expected vs. Actual currency matches** | **FAIL** — `verification.currency` is **never compared** against `transaction.currency`. | **FAIL** — `verification.currency` is **never compared** against `transaction.currency`. | **FAIL** — `verification.currency` is **never compared** against `transaction.currency`. |
| **Successful payment status only** | **FAIL** — Line `363` & `389`: `const isPaid = session.payment_status === "paid" \|\| session.status === "complete";` — treats async/unpaid completed sessions as `"paid"`! | **PASS** — Line `320`: `data.status === "success"`. | **PASS** — Line `233`: `data.status === "successful"`. |

### Additional Checkout Attribution & Inventory Concurrency Defects
1. **Client-Controlled Shipping Fee (`payments.ts:67, 587`, `marketplace.ts:701, 839`)**: Checkout accepts `shippingCents` directly from the client request body; a buyer can submit `shippingCents: 0` to eliminate shipping charges.
2. **Concurrent `/verify/:reference` Race (`payments.ts:665-775`)**: The transaction reads `payment_transactions` without `SELECT ... FOR UPDATE`. Two concurrent browser/callback requests both see `transaction.orderId === null`, both deduct product/variant stock, and the second collides on `orders.payment_reference` unique index, rolling back with HTTP `500` instead of returning the idempotent existing order.
3. **Unchecked Coupon Over-Redemption (`payments.ts:724-730`)**: Checks `coupon.usedCount < coupon.maxUses` in JS, then runs `UPDATE coupons SET used_count = used_count + 1` without `AND (max_uses IS NULL OR used_count < max_uses)` in the SQL `WHERE` clause, permitting concurrent checkouts to exceed `maxUses`.
4. **Offline Orders Allowed on Unpublished Stores (`marketplace.ts:743-745`)**: `POST /api/marketplace/orders/offline` checks only `!isStoreSuspended(store)` and does not reject `DRAFT`/unpublished stores.

---

## F. Webhook Security, Idempotency & Order Finalization Audit

### 1. Exact `payment_webhook_events` Schema & Missing Unique Constraint
From `/commerce/lib/db/src/schema/index.ts:720-733`:
```ts
export const paymentWebhookEventsTable = pgTable("payment_webhook_events", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  provider:  text("provider").notNull(),
  eventId:   text("event_id").notNull(),
  eventType: text("event_type").notNull(),
  signature: text("signature"),
  payload:   jsonb("payload").$type<Record<string, unknown>>().notNull(),
  status:    text("status").notNull().default("PROCESSED"),
  error:     text("error"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("payment_webhook_provider_event_idx").on(table.provider, table.eventId), // <-- NON-UNIQUE INDEX!
]);
```
- **SQL Indexes**: Only `PRIMARY KEY (id)` and a **non-unique** B-tree index `payment_webhook_provider_event_idx (provider, event_id)`. There is **NO `UNIQUE` constraint** on `(provider, event_id)` or `(store_id, provider, event_id)`.
- **Provider Event ID Extraction**:
  - Stripe (`StripePaymentProvider.ts:497`): `event.id` (`evt_...`).
  - Paystack (`PaystackPaymentProvider.ts:409`): `String(d.id || \`pstk_evt_${Date.now()}\`)` — falls back to millisecond timestamp if `d.id` is absent, and uses transaction `d.id` rather than a composite `(event_type, d.id)`, so `charge.success` and `refund.processed` for the same transaction collide on `eventId` once a unique index is added.
  - Flutterwave (`FlutterwavePaymentProvider.ts:326`): `String(d.id || \`flw_evt_${Date.now()}\`)` — same flaw.

### 2. Trace of 5 Simultaneous Deliveries of the Same Webhook Event
In `PaymentService.handleIncomingWebhook()` (`PaymentService.ts:1181-1195`):
```ts
try {
  await db.insert(paymentWebhookEventsTable).values({
    id: randomUUID(),
    storeId: resolvedStoreId,
    provider: providerName,
    eventId: eventResult.eventId,
    ...
  }).onConflictDoNothing();
} catch {
  // Non-blocking duplicate suppression
}
```
When 5 simultaneous deliveries of the same event arrive:
1. All 5 generate distinct `randomUUID()` primary keys (`id`).
2. Because `(provider, event_id)` is a **non-unique** index, `.onConflictDoNothing()` **never triggers a conflict**. All 5 rows are inserted into `payment_webhook_events`.
3. Even if a unique constraint existed, the code does **not** use `.returning()` or check row count to early-return—execution unconditionally falls through to lines `1197-1259`.
4. All 5 concurrent deliveries execute the transaction update and `logAudit` (`1261`), and if order finalization is later added here without an atomic claim (`INSERT ... ON CONFLICT DO NOTHING RETURNING id`) plus row lock on `payment_transactions`, 5 simultaneous deliveries will race on order creation and inventory deduction.
5. **Retry / Failure Recovery Defect (`1256-1258`)**: If the DB transaction throws an error, `catch (dbErr)` logs and swallows it, returning `eventResult` so `routes/payments.ts:880` responds `HTTP 200 { received: true }`. Stripe/Paystack treat `200` as acknowledged and **never retry**, permanently losing state transitions on transient DB errors.

### 3. Store-Specific Webhook Signature Verification — FAIL
- `PaymentService.handleIncomingWebhook()` (`1158`) calls `provider.handleWebhook(rawBody, signature, headers)` **without passing `secretOverride`** and before resolving `storeId`.
- **Stripe (`StripePaymentProvider.ts:465-494`)**: Uses global `process.env.STRIPE_WEBHOOK_SECRET`. Validates HMAC-SHA256 with `timingSafeEqual`, but **does NOT check timestamp `t` tolerance** (replayed historical signed webhooks are accepted indefinitely) and **does NOT validate `event.account`** against the store's connected Stripe account.
- **Paystack (`PaystackPaymentProvider.ts:374-387`)**: Uses global `process.env.PAYSTACK_SECRET_KEY`. Any vendor store using its own Paystack account fails verification against Looma's platform key.
- **Flutterwave (`FlutterwavePaymentProvider.ts:293-304`)**: Uses global `process.env.FLUTTERWAVE_WEBHOOK_SECRET` and compares with non-constant-time `receivedHash !== secretHash` (`302`).

### 4. Browser-Close Order Finalization Trace — FAIL
Tracing a successful payment when the customer closes the browser immediately after completing payment on Stripe/Paystack:
1. `POST /api/payments/initialize` (`payments.ts:615` → `PaymentService.ts:958`) inserts a `payment_transactions` row with **`orderId: null`** and checkout items/shipping/customer details stored inside `payment_transactions.metadata`.
2. Customer completes payment at Stripe/Paystack and closes the browser—`GET /api/payments/verify/:reference` is **never called**.
3. Provider delivers `checkout.session.completed` / `charge.success` webhook to `POST /api/payments/webhooks/:provider` → `PaymentService.handleIncomingWebhook()`.
4. `handleIncomingWebhook()` (`1200-1206`) sets `payment_transactions.status = "paid"`.
5. Line `1208` checks `if (existingTx.orderId)` → **`existingTx.orderId` is `null`!**
6. **Result**:
   - `ordersTable` row created? **NO.**
   - `order_items` rows created? **NO.**
   - Inventory deducted? **NO.**
   - Vendor attribution / Firestore outbox synced? **NO.**
   - Revenue ledger / customer & merchant notification triggered? **NO.**
   - **Customer was charged real money, yet no order exists anywhere in the system.**

---

## G. Complete Database Schema, Migration Drift & Tenant Integrity Audit

**Inspected Files**:
- `/commerce/lib/db/src/schema/index.ts` (lines 1–911)
- `/commerce/lib/db/drizzle/0000_old_paladin.sql` (lines 1–410)
- `/commerce/artifacts/api-server/src/services/payments/PaymentService.ts` (lines 85–155)

### Schema Foreign Keys, Unique Constraints & Indexes Audit
| Table | `store_id` FK | Child FKs | Unique Constraints / Indexes | Tenant Integrity Defects |
| :--- | :--- | :--- | :--- | :--- |
| `stores` | PK `id` | None | `slug` (UNIQUE), `custom_domain` (UNIQUE), `publishable_key` (UNIQUE), `business_profile_id` (UNIQUE) | Good 1:1 BP constraint (`business_profile_id`). |
| `users` | `store_id -> stores.id` (CASCADE) | None | `users_store_email_idx` UNIQUE `(store_id, email)`, `users_store_firebase_uid_idx` UNIQUE `(store_id, firebase_uid)` | Allows NULL `firebase_uid` duplicates (expected for email users). |
| `sessions` | `store_id -> stores.id` (CASCADE) | `user_id -> users.id` (CASCADE) | `token` (UNIQUE) | **Missing composite FK** `(store_id, user_id) -> users(store_id, id)`—DB allows a session whose `store_id` differs from its user's `store_id`. |
| `products` | `store_id -> stores.id` (CASCADE) | None | `products_store_slug_idx` UNIQUE `(store_id, slug)` | No DB `CHECK (stock >= 0)` constraint. |
| `product_variants` | `store_id -> stores.id` (CASCADE) | `product_id -> products.id` (CASCADE) | None | **Missing composite FK** `(store_id, product_id) -> products(store_id, id)`; no `CHECK (stock >= 0)`. |
| `orders` | `store_id -> stores.id` (CASCADE) | `customer_id -> users.id` (SET NULL) | `orders_payment_reference_idx` UNIQUE `(payment_reference)` | Global-only unique index on `payment_reference` instead of `(store_id, payment_reference)`. **Missing composite FK** for `customer_id`. |
| `order_items` | `store_id -> stores.id` (CASCADE) | `order_id -> orders.id` (CASCADE), `product_id -> products.id` (RESTRICT), `variant_id -> product_variants.id` (SET NULL) | Indexes only | **Missing composite FKs** `(store_id, order_id)` and `(store_id, product_id)`—DB does not prevent attaching Store B's product to Store A's order. |
| `payment_provider_connections` | `store_id -> stores.id` (CASCADE) | None | `payment_conn_store_provider_account_idx` UNIQUE `(store_id, provider, account_id)` | In PostgreSQL, `NULL != NULL` in standard unique indexes, allowing multiple rows for `(store_id, provider, NULL)`! No partial unique index enforcing one active connection per `(store_id, provider)`. |
| `payment_transactions` | `store_id -> stores.id` (CASCADE) | `order_id -> orders.id` (SET NULL) | `reference` (UNIQUE) | **Missing composite FK** `(store_id, order_id) -> orders(store_id, id)`. Global unique on `reference`. |
| `payment_refunds` | `store_id -> stores.id` (CASCADE) | `order_id -> orders.id` (SET NULL) | Indexes only | **`transaction_id` (`schema/index.ts:703`) has NO foreign key constraint at all!** Missing composite FK `(store_id, order_id)`. |
| `payment_webhook_events` | `store_id -> stores.id` (CASCADE) | None | **NONE** (only non-unique `index(provider, event_id)`) | **CRITICAL**: Allows unlimited duplicate deliveries of the same `(provider, event_id)`. |
| `coupons` | `store_id -> stores.id` (CASCADE) | None | `coupons_store_code_idx` UNIQUE `(store_id, code)` | No `CHECK (max_uses IS NULL OR used_count <= max_uses)`. |
| `commerce_sso_codes` | `store_id -> stores.id` (CASCADE) | None | `code_hash` (UNIQUE) | Properly tracks `expires_at` and `used_at`. |
| `firestore_sync_outbox` | `store_id -> stores.id` (CASCADE) | None | Indexes only | OK. |

### Migration Drift & Runtime DDL Defects
1. **Obsolete Migration (`/commerce/lib/db/drizzle/0000_old_paladin.sql`)**: Only 410 lines; completely predates multi-tenancy—lacks `stores`, all `store_id` columns, `payment_provider_connections`, `payment_transactions`, `payment_refunds`, `payment_webhook_events`, `order_items`, `commerce_sso_codes`, and `firestore_sync_outbox`. Running Drizzle migrations on a fresh PostgreSQL database will fail to match `schema/index.ts`.
2. **Runtime DDL with Hardcoded Default Tenant (`PaymentService.ts:92, 103, 126`)**: Executes raw `CREATE TABLE IF NOT EXISTS` at runtime with `store_id TEXT NOT NULL DEFAULT 'store-main'`—contradicting the fail-closed multi-tenant schema and bypassing migration discipline.

---

## H. Full-Repository Findings (Beyond Commerce Core)

1. **Public Unauthenticated Write to Outbound Email Queue (`/commerce/firestore.rules:12-19`)** — **CRITICAL**: Anyone on the internet can create documents in `/mail/{mailId}` without authentication, turning Firebase Trigger Email into an open spam/phishing relay.
2. **Root Firestore Rules Flaws (`/firestore.rules`)** — **HIGH**:
   - `businessProfiles/{bpId}` (`lines 2107-2110`) lets Owners/Admins overwrite `commerceStoreId` and `commerceStoreSlug` directly from client SDKs.
   - `marketplaceStores` (`1930-1934`) and `marketplaceProducts` (`1995-1999`) allow mutating `businessProfileId` without verifying membership in the destination Business Profile.
   - `businessProfiles/{bpId}/notifications/{id}` (`2142-2148`) allows any verified user to inject fake `order`, `payment`, `team`, or `system` notifications into any business's inbox.
   - `posts/{postId}` (`1195-1217`) allows any verified user to arbitrarily change `commentsCount` by ±1 without creating/deleting a comment, and `likesCount` / `businessProfiles.followersCount` (`2113-2122`) omit `!exists(...)` pre-conditions, enabling unlimited counter inflation.
3. **SSRF via Redirect Following & DNS Rebinding (`/src/worker.ts:2485-2530`)** — **HIGH**: `GET /api/link-preview` checks `isSafePublicUrl(rawUrl)` before calling `fetch(canonicalUrl, { redirect: 'follow' })`. A public URL responding with `302` to `http://169.254.169.254/...` or `http://127.0.0.1:...` is fetched *before* `finalUrl` is inspected.
4. **Path Traversal Prefix Bypass (`/server.ts:79-99`)** — **HIGH**: Uses `!targetPath.startsWith(distDir)` / `commerceDistDir` / `publicDir` without appending `path.sep`. Sibling directories sharing the prefix (`dist-admin`, `dist-landing`, `dist-commerce`) bypass the containment check.
5. **Same-Origin Stored XSS via SVG Upload (`routes/upload.ts:28`, `lib/objectStorage.ts:148-149`, `src/worker.ts:2435-2437`)** — **CRITICAL**: Commerce permits `image/svg+xml` uploads without sanitization and serves them as `image/svg+xml`, which `src/worker.ts` proxies same-origin with upstream `Content-Type` and no `Content-Disposition: attachment` or restrictive CSP.
6. **Repository Hygiene & Duplicate Codebase Debt** — **MEDIUM**:
   - Duplicate admin frontend directory at `/artifacts/luxe-boutique-admin/` alongside `/commerce/artifacts/luxe-boutique-admin/`.
   - Checked-in JSON fallback database snapshots (`/artifacts/db-fallback/db.json` 176KB; `/commerce/artifacts/api-server/artifacts/db-fallback/db.json` 67KB).
   - 12 stray root patch/migration scripts inside `/commerce/` (`patch_*.cjs`, `update_script*.cjs`, `list_connected_meta.ts`, `update_users.ts`).

---

## I. Detailed Findings Register (10-Point Format)

### F-01: Silent Fallback to Global Platform Payment Credentials & Selection of Disconnected Gateways
1. **Finding Title**: Silent Fallback to Global Platform Payment Credentials and Disconnected Gateway Selection
2. **Severity**: **Critical**
3. **Exact File Path**:
   - `/commerce/artifacts/api-server/src/services/payments/PaymentService.ts`
   - `/commerce/artifacts/api-server/src/services/payments/StripePaymentProvider.ts`
   - `/commerce/artifacts/api-server/src/services/payments/PaystackPaymentProvider.ts`
   - `/commerce/artifacts/api-server/src/services/payments/FlutterwavePaymentProvider.ts`
4. **Exact Function or Endpoint**: `PaymentService.getDecryptedConnection()`, `PaymentService.getActiveCheckoutConfig()`, `PaymentService.initializeCheckout()`, `StripePaymentProvider.{initializePayment,verifyPayment,processRefund}()`, `PaystackPaymentProvider.{initializePayment,verifyPayment,processRefund}()`, `FlutterwavePaymentProvider.{initializePayment,verifyPayment,processRefund}()`
5. **Relevant Code Excerpt**:
```ts
// PaymentService.ts:731-748 & 788-827
// 3. Look for active connection without status check
if (!row) {
  [row] = await db.select().from(paymentProviderConnectionsTable)
    .where(and(eq(...storeId, storeId), eq(...provider, providerName), eq(...isActive, true))).limit(1);
}
// 4. Fallback to any connection record
if (!row) {
  [row] = await db.select().from(paymentProviderConnectionsTable)
    .where(and(eq(...storeId, storeId), eq(...provider, providerName))).limit(1);
}
...
if (!legacyKey) {
  if (providerName === "paystack") legacyKey = process.env.PAYSTACK_SECRET_KEY || ...
  else if (providerName === "stripe") legacyKey = process.env.STRIPE_SECRET_KEY || ...
}
if (legacyKey) {
  return { id: `virtual_${providerName}`, storeId, provider: providerName, status: "CONNECTED", accessToken: legacyKey, isActive: true, ... };
}
// StripePaymentProvider.ts:226, 338, 408 (same in Paystack:182,306,336 & Flutterwave:157,218,249)
const authKey = connection.accessToken || this.getPlatformSecretKey();
```
6. **Current Implementation**: Selects `DISCONNECTED`/`REVOKED` rows in steps 3–4; when no DB row exists, synthesizes a `"CONNECTED"` virtual connection from global platform env vars; `getActiveCheckoutConfig()` exposes platform-configured providers to every store; every provider falls back to `this.getPlatformSecretKey()`.
7. **Why Unsafe**: Destroys multi-tenant financial isolation. Vendor stores without a connected gateway (or after disconnecting) silently process customer charges and refunds against Looma's own platform merchant account.
8. **Conceptual Attack / Failure Scenario**: Vendor B creates a store and publishes products without connecting Stripe (or disconnects Stripe). Because `STRIPE_SECRET_KEY` is set on the server, Store B's checkout still offers Stripe and charges customers into Looma's platform account, creating commingled funds, chargeback liability for Looma, and misattributed payouts.
9. **Required Correction**: Remove steps 3–4 and the global env-var fallback from `getDecryptedConnection()`; require `status === "CONNECTED"` and `isActive === true` for checkout initialization; remove `isPlatformConfigured()` injection from `getActiveCheckoutConfig()`; remove `|| this.getPlatformSecretKey()` from all three provider classes so missing vendor credentials fail closed with `503`.
10. **Test Proves Correction?**: **No** (zero tests exist for gateway isolation or platform fallback).

---

### F-02: Payment Webhook Verification Uses Global Platform Secrets, Never Store-Specific Secrets
1. **Finding Title**: Payment Webhook Signature Verification Ignores Per-Store Secrets, Stripe Replay Window & Connected Account
2. **Severity**: **Critical**
3. **Exact File Path**:
   - `/commerce/artifacts/api-server/src/services/payments/PaymentService.ts` (lines 1151–1158)
   - `/commerce/artifacts/api-server/src/services/payments/StripePaymentProvider.ts` (lines 459–505)
   - `/commerce/artifacts/api-server/src/services/payments/PaystackPaymentProvider.ts` (lines 368–388)
   - `/commerce/artifacts/api-server/src/services/payments/FlutterwavePaymentProvider.ts` (lines 287–305)
4. **Exact Function or Endpoint**: `POST /api/payments/webhooks/:provider` → `PaymentService.handleIncomingWebhook()`, `provider.handleWebhook()`
5. **Relevant Code Excerpt**:
```ts
// PaymentService.ts:1157-1158
const provider = this.getProvider(providerName);
const eventResult = await provider.handleWebhook(rawBody, signature, headers);

// StripePaymentProvider.ts:465, 480-494 (no timestamp tolerance check on `t`)
const webhookSecret = secretOverride || this.getWebhookSecret();
...
const signedPayload = `${timestamp}.${rawBody}`;

// FlutterwavePaymentProvider.ts:302 (non-constant-time comparison)
if (receivedHash !== secretHash) {
  throw new Error("Invalid Flutterwave webhook signature hash.");
}
```
6. **Current Implementation**: Verifies webhooks using global env secrets (`STRIPE_WEBHOOK_SECRET`, `PAYSTACK_SECRET_KEY`, `FLUTTERWAVE_WEBHOOK_SECRET`) before resolving `storeId`. `paymentProviderConnectionsTable.encryptedWebhookSecret` is never read. Stripe lacks timestamp drift tolerance and `event.account` validation; Flutterwave uses `!==`.
7. **Why Unsafe**: Vendor-specific webhooks cannot be verified with per-store secrets; compromised or shared platform webhook secrets enable cross-tenant webhook spoofing; Stripe webhooks lack replay-window protection; Flutterwave is vulnerable to timing leaks.
8. **Conceptual Attack / Failure Scenario**: Store A connects its own Paystack account; legitimate webhooks signed with Store A's Paystack secret are rejected because verification checks Looma's platform key. Conversely, any event signed with the global secret can claim any `metadata.storeId` and mutate another tenant's transaction.
9. **Required Correction**: Route vendor webhooks via store-scoped endpoint `/api/payments/webhooks/:provider/:storeId` (or resolve `storeId` securely from verified Stripe Connect `event.account` / store-specific webhook endpoint token), load and decrypt `connection.encryptedWebhookSecret` for that store, enforce Stripe timestamp tolerance (±300s) and `event.account === connection.accountId`, and use `timingSafeEqual` for Flutterwave.
10. **Test Proves Correction?**: **No**.

---

### F-03: Webhook Idempotency Is Completely Broken (Non-Unique Index + Swallowed Errors)
1. **Finding Title**: Missing Unique Constraint on `payment_webhook_events`, Non-Atomic Duplicate Handling, and Swallowed Processing Errors
2. **Severity**: **Critical**
3. **Exact File Path**:
   - `/commerce/lib/db/src/schema/index.ts` (lines 720–733)
   - `/commerce/artifacts/api-server/src/services/payments/PaymentService.ts` (lines 1180–1195, 1256–1258)
   - `/commerce/artifacts/api-server/src/services/payments/PaystackPaymentProvider.ts` (line 409)
   - `/commerce/artifacts/api-server/src/services/payments/FlutterwavePaymentProvider.ts` (line 326)
4. **Exact Function or Endpoint**: `PaymentService.handleIncomingWebhook()`
5. **Relevant Code Excerpt**:
```ts
// schema/index.ts:732
index("payment_webhook_provider_event_idx").on(table.provider, table.eventId),

// PaymentService.ts:1181-1194 & 1256-1258
try {
  await db.insert(paymentWebhookEventsTable).values({
    id: randomUUID(), storeId: resolvedStoreId, provider: providerName, eventId: eventResult.eventId, ...
  }).onConflictDoNothing();
} catch { /* Non-blocking duplicate suppression */ }
...
} catch (dbErr) {
  console.error(`[Payment] Failed to update order/transaction from webhook:`, dbErr);
}
```
6. **Current Implementation**: Uses a non-unique index on `(provider, event_id)`, inserts a fresh UUID PK with `.onConflictDoNothing()` without checking whether a row was inserted, falls back to `Date.now()` for missing Paystack/Flutterwave event IDs, and swallows DB errors while still returning HTTP 200.
7. **Why Unsafe**: Duplicate or concurrent webhook deliveries are never deduplicated; transient DB errors are permanently dropped because HTTP 200 prevents provider retry.
8. **Conceptual Attack / Failure Scenario**: Stripe/Paystack delivers 5 simultaneous or retried `charge.success` / `refund.processed` events. All 5 insert duplicate audit/webhook rows and execute side effects concurrently; alternatively, a momentary DB outage causes the handler to catch the error and return `200 OK`, permanently losing the payment confirmation.
9. **Required Correction**: Add `uniqueIndex("payment_webhook_provider_event_uidx").on(table.storeId, table.provider, table.eventId)`; derive deterministic `eventId` (e.g. `${eventType}:${d.id}` when provider lacks top-level event ID); claim atomically inside a DB transaction using `INSERT ... ON CONFLICT DO NOTHING RETURNING id` and return immediately if empty; propagate processing errors as HTTP 500 (updating status to `FAILED` so retries can re-claim).
10. **Test Proves Correction?**: **No**.

---

### F-04: Webhook Never Creates Orders or Deducts Inventory When Customer Closes Browser
1. **Finding Title**: Missing Webhook-Driven Order Creation and Inventory Finalization on Browser Abandonment
2. **Severity**: **Critical**
3. **Exact File Path**:
   - `/commerce/artifacts/api-server/src/services/payments/PaymentService.ts` (lines 1197–1259)
   - `/commerce/artifacts/api-server/src/routes/payments.ts` (lines 648–864)
4. **Exact Function or Endpoint**: `PaymentService.handleIncomingWebhook()`, `GET /api/payments/verify/:reference`
5. **Relevant Code Excerpt**:
```ts
// PaymentService.ts:1208
if (existingTx.orderId) {
  const [existingOrder] = await tx.select().from(ordersTable)
    .where(and(eq(ordersTable.id, existingTx.orderId), eq(ordersTable.storeId, resolvedStoreId!))).limit(1);
  ...
}
// When existingTx.orderId is null (all checkouts from /api/payments/initialize), nothing else runs!
```
6. **Current Implementation**: `initializeCheckout()` inserts `payment_transactions` with `orderId: null`. Order creation, `order_items` insertion, stock deduction, and Firestore outbox syncing exist only inside `GET /api/payments/verify/:reference`. `handleIncomingWebhook()` only updates an existing order if `existingTx.orderId` is non-null.
7. **Why Unsafe**: Relies on client browser redirect to materialize paid orders. Any customer who closes the tab, loses connectivity, or uses an in-app browser after paying is charged without receiving an order.
8. **Conceptual Attack / Failure Scenario**: Customer completes Stripe/Paystack payment on mobile and closes the browser before redirect completes. Webhook arrives and marks `payment_transactions.status = "paid"`, but `orderId` remains `null`: no order is created, stock is never decremented (causing overselling), and neither merchant nor customer is notified.
9. **Required Correction**: Extract an idempotent, transactional `finalizePaidTransactionTx(tx, storeId, transactionReference)` service function (using `SELECT ... FOR UPDATE` on `payment_transactions`) and invoke it from BOTH `handleIncomingWebhook()` (on `status === "paid"`) and `GET /api/payments/verify/:reference`.
10. **Test Proves Correction?**: **No**.

---

### F-05: Broken Payment Verification (No Amount/Currency/StoreId/Account/Reference Check + Stripe `status === "complete"` Bug)
1. **Finding Title**: Incomplete Provider Payment Verification Allows Underpayment, Currency Mismatch, Cross-Tenant Verification & Unpaid Stripe Session Acceptance
2. **Severity**: **Critical**
3. **Exact File Path**:
   - `/commerce/artifacts/api-server/src/services/payments/PaymentService.ts` (lines 999–1047)
   - `/commerce/artifacts/api-server/src/services/payments/StripePaymentProvider.ts` (lines 242–261, 351–402)
   - `/commerce/artifacts/api-server/src/routes/payments.ts` (lines 648–662)
4. **Exact Function or Endpoint**: `GET /api/payments/verify/:reference` → `PaymentService.verifyCheckout()`, `StripePaymentProvider.verifyPayment()`
5. **Relevant Code Excerpt**:
```ts
// PaymentService.ts:1000-1007
const [transaction] = await db.select().from(paymentTransactionsTable)
  .where(eq(paymentTransactionsTable.reference, params.reference)).limit(1);
...
const storeId = transaction.storeId || params.storeId;

// StripePaymentProvider.ts:351, 363
const sessionId = params.providerTransactionId || params.queryParams?.session_id;
...
const isPaid = session.payment_status === "paid" || session.status === "complete";
```
6. **Current Implementation**: `verifyCheckout` looks up `payment_transactions` without filtering by `params.storeId`; never compares returned `amount`, `currency`, `reference`, or connected `account` against the stored transaction; Stripe converts amounts via live FX during init while storing pre-conversion values in `payment_transactions`; Stripe marks `session.status === "complete"` as paid regardless of `payment_status`.
7. **Why Unsafe**: An unpaid async Stripe Checkout session (`status: "complete", payment_status: "unpaid"`), a mismatched `session_id` query parameter (when `providerTransactionId` is null), or a lower-amount/different-currency payment can finalize a full-value order as `"PAID"`.
8. **Conceptual Attack / Failure Scenario**: (a) Buyer pays via an asynchronous payment method on Stripe where Checkout completes with `payment_status: "unpaid"` — order is immediately finalized and marked `"PAID"`. (b) If `providerTransactionId` wasn't saved, attacker passes `?session_id=cs_...` from a $1 session to verify a $1,000 transaction reference; neither `client_reference_id`, `amount`, nor `currency` is checked.
9. **Required Correction**: Query `payment_transactions` with `and(eq(reference, ...), eq(storeId, params.storeId))`; store exact settlement amount & settlement currency at init; verify strictly `session.payment_status === "paid"` (never `status === "complete"`), `verification.reference === transaction.reference`, `verification.amount === transaction.expectedSettlementAmount`, `verification.currency === transaction.expectedSettlementCurrency`, `metadata.storeId === storeId`, and provider account match.
10. **Test Proves Correction?**: **No**.

---

### F-06: Public Unauthenticated Write to Outbound Email Queue (`/commerce/firestore.rules`)
1. **Finding Title**: Unauthenticated Public Create Access on Firestore `/mail/{mailId}` Email Queue
2. **Severity**: **Critical**
3. **Exact File Path**: `/commerce/firestore.rules` (lines 12–19)
4. **Exact Function or Endpoint**: Firestore rule `match /mail/{mailId}`
5. **Relevant Code Excerpt**:
```javascript
match /mail/{mailId} {
  allow create: if request.resource.data.to is string
    && request.resource.data.to.size() <= 320
    && (!('storeId' in request.resource.data) || (request.resource.data.storeId is string && request.resource.data.storeId.size() <= 64))
    && request.resource.data.message is map
    && request.resource.data.delivery is map;
  allow read, update, delete: if false;
}
```
6. **Current Implementation**: Permits any unauthenticated Firestore client to create documents in `/mail/{mailId}` as long as `to`, `message`, and `delivery` match basic types.
7. **Why Unsafe**: Firebase Trigger Email extension monitors `/mail` and sends emails from Looma's verified domain/SMTP credentials. Zero authentication means open spam/phishing relay.
8. **Conceptual Attack / Failure Scenario**: An unauthenticated attacker uses the public Firebase web API key to write thousands of phishing documents into `/mail`, sending spoofed emails from Looma's trusted domain and exhausting mail quota/reputation.
9. **Required Correction**: Change `allow create: if false;` in `/commerce/firestore.rules` and write to `/mail` exclusively from the backend server using the Firebase Admin SDK (which bypasses client rules).
10. **Test Proves Correction?**: **No**.

---

### F-07: Plaintext Platform OAuth Secret Leakage & Plaintext Storage of Third-Party Secrets
1. **Finding Title**: Leakage of Global `GOOGLE_CLIENT_SECRET` via API & Plaintext Storage/Exposure of PayPal, DHL, and TikTok Secrets
2. **Severity**: **Critical**
3. **Exact File Path**:
   - `/commerce/artifacts/api-server/src/routes/settings.ts` (lines 28, 189–198)
   - `/commerce/artifacts/api-server/src/routes/paypal.ts` (lines 69–71)
   - `/commerce/artifacts/api-server/src/routes/dhl.ts` (line 109)
   - `/commerce/artifacts/api-server/src/routes/tiktok.ts` (line 92)
4. **Exact Function or Endpoint**: `GET /api/settings/google-config`, `GET /api/settings`, `POST /api/paypal/config`, `POST /api/channels/dhl/config`, `POST /api/channels/tiktok/config`
5. **Relevant Code Excerpt**:
```ts
// settings.ts:189-198
const secret = settingMap.get("google_client_secret") || process.env.GOOGLE_CLIENT_SECRET || "";
res.json({ clientId, clientSecret: secret, ... });

// settings.ts:28 (masks "paypal_secret", NOT "paypal_client_secret" stored by paypal.ts:69)
```
6. **Current Implementation**: `GET /api/settings/google-config` returns Looma's global `process.env.GOOGLE_CLIENT_SECRET` in plaintext to any store admin; `paypal.ts` stores `paypal_client_secret` unencrypted and `settings.ts` fails to mask it in `GET /api/settings`; `dhl.ts` and `tiktok.ts` store `dhl_api_secret` and `tiktok_app_secret` unencrypted in `app_settings`.
7. **Why Unsafe**: Any single store admin can extract Looma's global Google OAuth client secret; DB compromise or `GET /api/settings` exposes vendor PayPal, DHL, and TikTok secrets in plaintext.
8. **Conceptual Attack / Failure Scenario**: Any merchant calls `GET /api/settings/google-config` on a new store and receives Looma's platform-wide `GOOGLE_CLIENT_SECRET`. Similarly, a `Viewer`-level team member or settings API consumer reads plaintext `paypal_client_secret`.
9. **Required Correction**: Never return `clientSecret` or any platform env secret from `GET /api/settings/*` (return only `{ hasClientSecret: boolean }`); encrypt `paypal_client_secret`, `dhl_api_secret`, `tiktok_app_secret`, and `google_client_secret` via `encryptCredential()` and mask all `*_secret*` / `*_key*` / `*_token*` keys generically.
10. **Test Proves Correction?**: **No**.

---

### F-08: Reflected XSS, Wildcard `postMessage('*')`, and Open Redirect in OAuth Callbacks
1. **Finding Title**: Unescaped HTML Reflection (XSS), Wildcard `postMessage('*')`, and Open Redirect in Payment & Twitter OAuth Callbacks
2. **Severity**: **Critical**
3. **Exact File Path**:
   - `/commerce/artifacts/api-server/src/routes/payments.ts` (lines 323–438)
   - `/commerce/artifacts/api-server/src/routes/twitter.ts` (lines 524, 609, 622)
4. **Exact Function or Endpoint**: `ALL /api/payments/oauth/callback(/:provider)`, `GET /api/channels/twitter/callback`
5. **Relevant Code Excerpt**:
```ts
// payments.ts:337, 348, 352, 424
const targetUrl = cleanPath.startsWith("http") ? new URL(cleanPath) : new URL(cleanPath, adminOrigin);
...
<p style="color: red; font-weight: bold;">Authentication Error: ${error}</p>
window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', error: ${JSON.stringify(error)} }, '*');
```
6. **Current Implementation**: Interpolates raw `req.query.error`, `callbackErr`, and `oauthError` directly into HTML responses without escaping; posts OAuth results using `'*'` targetOrigin; `buildRedirect` permits any external `http(s)://` URL from `returnUrl`.
7. **Why Unsafe**: Enables Reflected XSS on the Commerce origin (capable of calling authenticated merchant endpoints via cookies) and open redirection to phishing domains.
8. **Conceptual Attack / Failure Scenario**: A merchant clicks a crafted `/api/payments/oauth/callback?error=...` link; unescaped markup executes JavaScript in the merchant's authenticated Commerce origin, allowing unauthorized admin API actions.
9. **Required Correction**: HTML-escape all interpolated strings (and escape `</script>` in JSON script blocks); restrict `postMessage` targetOrigin to the exact validated `adminOrigin`; validate `returnUrl` to relative `/seller/...` paths only (rejecting external origins and `//` protocol-relative URLs).
10. **Test Proves Correction?**: **No**.

---

### F-09: Unsigned Google OAuth `state`, Open Redirect, & Business Profile Ownership Bypass in Commerce Auth & Team Invites
1. **Finding Title**: Unsigned Google OAuth State, Missing Email Verification, Non-Idle-Expiring Admin Session, & Local Bypass of Looma Business Profile Ownership
2. **Severity**: **Critical**
3. **Exact File Path**:
   - `/commerce/artifacts/api-server/src/routes/auth.ts` (lines 127–152, 216–356)
   - `/commerce/artifacts/api-server/src/routes/store.ts` (lines 1517, 1740–1780)
4. **Exact Function or Endpoint**: `POST /api/auth/firebase`, `GET /api/auth/google`, `GET /api/auth/google/callback`, `POST /api/team/invite`, `POST /api/team/accept`
5. **Relevant Code Excerpt**:
```ts
// auth.ts:216-356 (summary of verified lines)
// state = base64url(JSON.stringify({ storeId, returnUrl })) — unsigned!
// createSession(...) at line 347 omits `isAdminSession: true`
// res.redirect(returnUrl) at line 351 — unvalidated redirect
```
6. **Current Implementation**: Google OAuth `state` is unsigned JSON (CSRF/login fixation + arbitrary `storeId` + open redirect), lacks `verified_email === true` verification, omits `isAdminSession: true` (creating 7-day non-idle-expiring admin sessions), and authenticates merchant accounts without checking Firestore Looma Business Profile membership. Meanwhile, `/api/team/invite` + `/api/team/accept` mint `BUSINESS`/`BUSINESS_OWNER` users directly in Commerce without Looma Business Memberships.
7. **Why Unsafe**: Breaks the single-source-of-truth Business Profile ownership model, enables OAuth CSRF and open redirect, and lets revoked Looma Business Profile members retain or regain Commerce admin access.
8. **Conceptual Attack / Failure Scenario**: (a) A former employee revoked from a Looma Business Profile logs directly into Commerce via `/api/auth/firebase` or `/api/auth/google` and retains full merchant admin access. (b) An attacker crafts a Google OAuth callback with forged unsigned `state` pointing `returnUrl` to an external phishing site.
9. **Required Correction**: Sign and store single-use OAuth `state` with short TTL (bound to browser cookie nonce); require `verified_email === true`; restrict `returnUrl` to relative paths; pass `isAdminSession: true` for merchant roles; require Looma SSO (or live Firestore `businessMemberships` verification) for all `BUSINESS`/`BUSINESS_OWNER` logins and route team membership management exclusively through Looma Business Profiles.
10. **Test Proves Correction?**: **No**.

---

### F-10: Stored XSS via Unsanitized SVG Upload Served Same-Origin
1. **Finding Title**: Unsanitized `image/svg+xml` Uploads Served Inline Same-Origin via Worker Proxy
2. **Severity**: **Critical**
3. **Exact File Path**:
   - `/commerce/artifacts/api-server/src/routes/upload.ts` (line 28)
   - `/commerce/artifacts/api-server/src/lib/objectStorage.ts` (lines 148–149)
   - `/src/worker.ts` (lines 2435–2437)
4. **Exact Function or Endpoint**: `POST /api/upload`, `GET /api/uploads/*`
5. **Relevant Code Excerpt**:
```ts
// upload.ts:28
"image/svg+xml", // permitted MIME type without sanitization
// objectStorage.ts:148-149
if (ext === ".svg") contentType = "image/svg+xml";
// src/worker.ts:2435-2437 proxies /api/uploads/* same-origin without Content-Disposition: attachment or restrictive CSP
```
6. **Current Implementation**: Accepts raw SVG uploads, stores them, and serves them with `Content-Type: image/svg+xml` on the main application origin.
7. **Why Unsafe**: SVG files can contain embedded `<script>` or event-handler JavaScript that executes in the context of the serving origin when opened directly in a browser.
8. **Conceptual Attack / Failure Scenario**: An attacker or compromised store editor uploads a malicious `.svg` product/brand asset and shares the `/api/uploads/...svg` URL with a Platform Admin or Store Owner; opening the image executes JavaScript same-origin with access to authenticated APIs.
9. **Required Correction**: Disallow `image/svg+xml` uploads (or strictly sanitize and serve all user uploads from a dedicated sandboxed media domain with `Content-Security-Policy: sandbox; default-src 'none'`, `X-Content-Type-Options: nosniff`, and `Content-Disposition: attachment` for non-raster formats).
10. **Test Proves Correction?**: **No**.

---

### F-11: Unauthenticated Spoofing of Meta (WhatsApp/FB/IG), DHL, and TikTok Webhooks
1. **Finding Title**: Missing Cryptographic Signature Verification on Meta, DHL, and TikTok Webhook Endpoints
2. **Severity**: **Critical**
3. **Exact File Path**:
   - `/commerce/artifacts/api-server/src/routes/webhooks.ts` (lines 317–448)
   - `/commerce/artifacts/api-server/src/routes/dhl.ts` (lines 12–70)
   - `/commerce/artifacts/api-server/src/routes/tiktok.ts` (lines 12–41)
4. **Exact Function or Endpoint**: 6 Meta `POST /api/webhooks/*` routes, `POST /api/channels/dhl/webhook`, `POST /api/channels/tiktok/webhook`
5. **Relevant Code Excerpt**:
```ts
// webhooks.ts:317-448 — parses req.body directly with zero X-Hub-Signature-256 HMAC check
// dhl.ts:12-70 — reads storeSlug/storeId directly from unverified webhook payload/query
```
6. **Current Implementation**: Processes incoming POST webhooks without verifying `X-Hub-Signature-256` (Meta), DHL webhook secrets/signatures, or TikTok webhook signatures.
7. **Why Unsafe**: Any unauthenticated internet actor can forge inbound social messages, comments, shipping status events, and audit logs for arbitrary tenants.
8. **Conceptual Attack / Failure Scenario**: An attacker sends forged POST requests to `/api/channels/dhl/webhook` specifying any victim store's `storeSlug` or to `/api/webhooks/whatsapp` specifying a store's `phoneNumberId`, injecting fake customer messages or shipping updates into the victim's database.
9. **Required Correction**: Verify `X-Hub-Signature-256` against the raw request body using `timingSafeEqual` and the Meta app secret; require cryptographic signature/token verification on DHL and TikTok webhooks; fail closed with `401` when secrets are unconfigured or signatures fail.
10. **Test Proves Correction?**: **No**.

---

### F-12: Hardcoded Production Fallback Encryption Key in Channel Vault
1. **Finding Title**: Static Hardcoded AES Encryption Key Fallback in Channel Credential Vault (Production & Dev)
2. **Severity**: **Critical**
3. **Exact File Path**:
   - `/commerce/artifacts/api-server/src/routes/channels.ts` (lines 48–51)
   - `/commerce/artifacts/api-server/src/services/credentialVault.ts` (line 11)
4. **Exact Function or Endpoint**: `channels.ts` encryption helper; `credentialVault.ts` `getEncryptionKey()`
5. **Relevant Code Excerpt**:
```ts
// channels.ts:48-51
const rawKey = process.env.CREDENTIAL_ENCRYPTION_KEY || "luxe-boutique-default-secret-key-32b";
// credentialVault.ts:11
// Falls back to "looma_commerce_vault_dev_fallback_seed" when NODE_ENV !== "production"
```
6. **Current Implementation**: `channels.ts` silently falls back to a hardcoded 32-byte literal in ALL environments (including production) whenever `CREDENTIAL_ENCRYPTION_KEY` is unset. `credentialVault.ts` uses a hardcoded fallback in non-production.
7. **Why Unsafe**: Anyone reading the source repository can decrypt all stored channel OAuth tokens and API secrets if `CREDENTIAL_ENCRYPTION_KEY` is missing.
8. **Conceptual Attack / Failure Scenario**: Production deployment omits `CREDENTIAL_ENCRYPTION_KEY` (or sets a different env var name). All social channel tokens are encrypted with `"luxe-boutique-default-secret-key-32b"`, rendering encryption-at-rest useless upon DB leak.
9. **Required Correction**: Consolidate all encryption into `credentialVault.ts`, remove all hardcoded fallback keys in `channels.ts`, and fail fast on server startup if `CREDENTIAL_ENCRYPTION_KEY` (32+ bytes high-entropy) is missing.
10. **Test Proves Correction?**: **No**.

---

### F-13: Database Schema Tenant Integrity Gaps & Severe Migration Drift
1. **Finding Title**: Missing Composite Tenant Foreign Keys, Missing FK on `payment_refunds.transaction_id`, Obsolete SQL Migration & Runtime DDL
2. **Severity**: **High**
3. **Exact File Path**:
   - `/commerce/lib/db/src/schema/index.ts` (lines 674–765 and related child tables)
   - `/commerce/lib/db/drizzle/0000_old_paladin.sql` (lines 1–410)
   - `/commerce/artifacts/api-server/src/services/payments/PaymentService.ts` (lines 85–155)
4. **Exact Function or Endpoint**: PostgreSQL schema & `PaymentService.ensureTables()`
5. **Relevant Code Excerpt**:
```ts
// schema/index.ts:703
transactionId: text("transaction_id").notNull(), // NO .references() FK!
// PaymentService.ts:92
store_id TEXT NOT NULL DEFAULT 'store-main'
```
6. **Current Implementation**: Child tables (`order_items`, `payment_transactions`, `payment_refunds`, `product_variants`, `sessions`, `reviews`) lack composite FKs `(store_id, parent_id)`; `payment_refunds.transaction_id` has no FK; `payment_provider_connections` unique index allows duplicate NULL `account_id` rows; `0000_old_paladin.sql` is obsolete; runtime DDL uses `DEFAULT 'store-main'`.
7. **Why Unsafe**: Database engine cannot enforce cross-tenant referential integrity; any bug in application queries can link Store A's order to Store B's product/transaction; fresh DB deployments fail migration parity.
8. **Conceptual Attack / Failure Scenario**: A buggy query or service call inserts an `order_items` row referencing Store A's `order_id` and Store B's `product_id`, or inserts a refund referencing a non-existent/foreign `transaction_id` — PostgreSQL accepts the write without error.
9. **Required Correction**: Add unique constraints on parent `(store_id, id)` and composite foreign keys on all child tables; add FK on `payment_refunds(store_id, transaction_id)`; add `UNIQUE NULLS NOT DISTINCT` / partial unique indexes on `payment_provider_connections` and `payment_webhook_events`; remove runtime DDL from `PaymentService.ts`; generate clean Drizzle SQL migrations.
10. **Test Proves Correction?**: **No**.

---

### F-14: Client-Controlled `shippingCents`, Coupon Over-Redemption & Concurrent Finalization Race
1. **Finding Title**: Trusting Client-Supplied Shipping Fees, Non-Atomic Coupon Limit Enforcement & Missing Row Lock in Checkout Verification
2. **Severity**: **High**
3. **Exact File Path**:
   - `/commerce/artifacts/api-server/src/routes/payments.ts` (lines 67, 587, 665–732)
   - `/commerce/artifacts/api-server/src/routes/marketplace.ts` (lines 701, 743–745, 839)
4. **Exact Function or Endpoint**: `POST /api/payments/initialize`, `GET /api/payments/verify/:reference`, `POST /api/marketplace/orders/offline`
5. **Relevant Code Excerpt**:
```ts
// payments.ts:729-730 (no maxUses predicate in SQL WHERE)
await tx.update(couponsTable).set({ usedCount: sql`${couponsTable.usedCount} + 1`, updatedAt: new Date() })
  .where(and(eq(couponsTable.id, coupon.id), eq(couponsTable.storeId, storeId)));
```
6. **Current Implementation**: Accepts `shippingCents` directly from client payload; `GET /verify/:reference` reads `payment_transactions` without `FOR UPDATE`; coupon increment omits `maxUses` check in SQL `WHERE`; offline marketplace order allows ordering from unpublished stores.
7. **Why Unsafe**: Buyers can zero out shipping fees, redeem single-use coupons multiple times concurrently, trigger 500 errors on double-clicks/parallel callbacks, and place offline orders against draft stores.
8. **Conceptual Attack / Failure Scenario**: Buyer modifies checkout payload to send `shippingCents: 0` (saving shipping cost) or submits two simultaneous checkouts with a `maxUses = 1` coupon so both succeed.
9. **Required Correction**: Compute shipping fees server-side from authoritative store shipping zones/rules; lock `payment_transactions` row with `FOR UPDATE`; enforce `or(isNull(couponsTable.maxUses), lt(couponsTable.usedCount, couponsTable.maxUses))` in SQL `WHERE` + `.returning()`; enforce `store.publishStatus === "PUBLISHED"` on offline orders.
10. **Test Proves Correction?**: **No**.

---

### F-15: Business Profile Ownership Re-Verification Gap in `requireAdmin` & `marketplace.ts`
1. **Finding Title**: Missing Business Profile Binding Check & Legacy `BUSINESS_OWNER` Fallback in `requireAdmin`; Owner-Only Check in `marketplace.ts`
2. **Severity**: **High**
3. **Exact File Path**:
   - `/commerce/artifacts/api-server/src/middleware/requireAdmin.ts` (lines 112–115, 290–309)
   - `/commerce/artifacts/api-server/src/routes/marketplace.ts` (lines 657, 969)
4. **Exact Function or Endpoint**: `requireAdmin()`, `resolveTeamRole()`, `marketplace.ts` seller endpoints
5. **Relevant Code Excerpt**:
```ts
// requireAdmin.ts:112-115
if (systemRole === "BUSINESS_OWNER") {
  return "Owner";
}
```
6. **Current Implementation**: `requireAdmin` never verifies `req.store.businessProfileId === session.businessProfileId` or live BP/membership status, and grants `"Owner"` to any `BUSINESS_OWNER` even if their `team_members` row was deleted. `marketplace.ts` checks only `ownerFirebaseUid`/`ownerId`, excluding delegated BP Admins/Editors.
7. **Why Unsafe**: Deleting a `team_members` row does not revoke `BUSINESS_OWNER` access, and store-to-BP ownership drift is undetected on sensitive merchant routes.
8. **Conceptual Attack / Failure Scenario**: A merchant's team membership is removed or their Business Profile is suspended, yet an existing Commerce session continues calling payment-config and refund endpoints because `requireAdmin` never checks BP status or binding.
9. **Required Correction**: Remove the legacy `BUSINESS_OWNER` fallback without active membership; enforce `session.businessProfileId === req.store.businessProfileId` on every merchant route; sync revocation/suspension from Looma to Commerce sessions and re-verify BP membership on sensitive financial actions (connect/disconnect gateway, refunds, payouts).
10. **Test Proves Correction?**: **No**.

---

### F-16: Root Firestore Security Rules Vulnerabilities
1. **Finding Title**: Client-Writable `commerceStoreId`, Unverified `businessProfileId` Reassignment, Spoofable BP Notifications & Counter Inflation
2. **Severity**: **High**
3. **Exact File Path**: `/firestore.rules` (lines 1195–1217, 1930–1934, 1995–1999, 2107–2122, 2142–2148)
4. **Exact Function or Endpoint**: Firestore rules for `businessProfiles`, `businessProfiles/notifications`, `marketplaceStores`, `marketplaceProducts`, `posts`
5. **Relevant Code Excerpt**:
```javascript
// firestore.rules:2107-2110 — allows BP owner/admin to directly overwrite commerceStoreId & commerceStoreSlug
// firestore.rules:2142-2148 — allows any verified user to create businessProfiles/{bpId}/notifications/{id}
// firestore.rules:1195-1217 — allows arbitrary ±1 commentsCount mutation and repeated likesCount inflation
```
6. **Current Implementation**: Allows client-side mutation of server-managed `commerceStoreId`/`commerceStoreSlug`; allows updating `businessProfileId` on marketplace docs without checking target BP membership; allows any authenticated user to write arbitrary notification types into any Business Profile; lacks `!exists` pre-conditions on like/follow counters and comment existence checks on `commentsCount`.
7. **Why Unsafe**: Enables spoofing of official payment/order alerts to merchants, hijacking or corrupting store bindings, and manipulating engagement metrics.
8. **Conceptual Attack / Failure Scenario**: Any regular user creates a `type: "payment"` notification inside a merchant's `businessProfiles/{bpId}/notifications` collection claiming a bogus order was paid, tricking the merchant into shipping goods.
9. **Required Correction**: Make `commerceStoreId`, `commerceStoreSlug`, and `businessProfileId` immutable from client writes (server-only via Admin SDK); restrict `businessProfiles/{bpId}/notifications` creation to server/Cloud Functions (or strictly non-financial user-originated types validated against `request.auth.uid`); add `!exists(...)` / `exists(...)` guards on like/follower counter rules and move `commentsCount` updates to batched transactions or Cloud Functions.
10. **Test Proves Correction?**: **No**.

---

### F-17: SSRF via HTTP Redirect Following & DNS Rebinding in Link Preview
1. **Finding Title**: Server-Side Request Forgery (SSRF) via Unchecked Redirects in `GET /api/link-preview`
2. **Severity**: **High**
3. **Exact File Path**: `/src/worker.ts` (lines 2485–2530)
4. **Exact Function or Endpoint**: `GET /api/link-preview`
5. **Relevant Code Excerpt**:
```ts
// src/worker.ts:2485-2530
// Validates rawUrl via isSafePublicUrl(rawUrl), then executes fetch(canonicalUrl, { redirect: 'follow' })
// Only checks finalUrl AFTER fetch has already completed!
```
6. **Current Implementation**: Validates the initial URL string but lets `fetch` automatically follow HTTP 30x redirects before checking `response.url`.
7. **Why Unsafe**: Allows an external attacker-controlled URL to redirect the Worker/Node server to internal services, localhost ports, or cloud metadata endpoints.
8. **Conceptual Attack / Failure Scenario**: Attacker submits `https://attacker.example/r` which responds with `302 Location: http://169.254.169.254/latest/meta-data/`. The server follows the redirect and retrieves the internal endpoint before `finalUrl` is inspected.
9. **Required Correction**: Use `redirect: 'manual'`, validate each hop's `Location` URL (up to max 3 hops) against `isSafePublicUrl` and resolved IP blocklists (rejecting RFC1918, loopback, link-local, and IPv6 ULA/mapped ranges).
10. **Test Proves Correction?**: **No**.

---

### F-18: Path Traversal Prefix Bypass in Root Node Server
1. **Finding Title**: Incomplete Directory Containment Check (`startsWith` Without Path Separator) in Static File Server
2. **Severity**: **High**
3. **Exact File Path**: `/server.ts` (lines 79–99)
4. **Exact Function or Endpoint**: `serveDistAsset()`
5. **Relevant Code Excerpt**:
```ts
// server.ts:79-80, 96-98
if (!targetPath.startsWith(commerceDistDir) || ...)
if (!targetPath.startsWith(distDir) || ...)
if (cleanRel && publicFallback.startsWith(publicDir) && ...)
```
6. **Current Implementation**: Checks `targetPath.startsWith(distDir)` without ensuring `targetPath === distDir || targetPath.startsWith(distDir + path.sep)`.
7. **Why Unsafe**: Any sibling directory whose name starts with `dist` (e.g., `dist-admin`, `dist-landing`, `dist-commerce`) or `public` satisfies `.startsWith(distDir)`.
8. **Conceptual Attack / Failure Scenario**: A crafted path containing `..` segments resolves to `/app/applet/dist-admin/...` or another `dist*` sibling directory, bypassing the intended `dist/` boundary.
9. **Required Correction**: Use `const isInside = (base: string, target: string) => target === base || target.startsWith(base + path.sep);` after `path.resolve()`, and reject requests containing null bytes or invalid URI encodings with `400`.
10. **Test Proves Correction?**: **No**.

---

### F-19: Stack Trace Disclosure in Production Error Responses
1. **Finding Title**: Raw `error.stack` Returned in HTTP 500 JSON Responses
2. **Severity**: **High**
3. **Exact File Path**:
   - `/commerce/artifacts/api-server/src/app.ts` (line 304)
   - `/commerce/artifacts/api-server/src/routes/payments.ts` (line 642)
4. **Exact Function or Endpoint**: Express global error handler (`app.ts:304`), `POST /api/payments/initialize` (`payments.ts:642`)
5. **Relevant Code Excerpt**:
```ts
// payments.ts:642
return res.status(err.statusCode || 500).json({ error: err.message || "Failed to initialize payment gateway.", details: err.stack });
```
6. **Current Implementation**: Serializes internal stack traces directly to HTTP clients unconditionally (including in production).
7. **Why Unsafe**: Leaks internal filesystem layout, dependency versions, SQL/provider internals, and error paths to attackers.
8. **Conceptual Attack / Failure Scenario**: Triggering any malformed payment initialization or server error returns full server paths and stack frames in the JSON response.
9. **Required Correction**: Log `err.stack` server-side only; return generic sanitized messages and a correlation `requestId` in production responses.
10. **Test Proves Correction?**: **No**.

---

### F-20: Tenant Resolution Host-Override Precedence on Public Storefront Routes
1. **Finding Title**: `X-Store-Id` / `?storeId=` Overrides Subdomain and Custom Domain Resolution on Public Storefront Routes
2. **Severity**: **High**
3. **Exact File Path**: `/commerce/artifacts/api-server/src/middleware/tenantContext.ts` (lines 198–243)
4. **Exact Function or Endpoint**: `tenantContextMiddleware()`
5. **Relevant Code Excerpt**:
```ts
// tenantContext.ts:199-202 runs BEFORE subdomain (215-224) and custom_domain (227-243)
if (!storeRecord && storeIdHeader) {
  const [found] = await db.select().from(storesTable).where(eq(storesTable.id, storeIdHeader)).limit(1);
  storeRecord = found;
}
```
6. **Current Implementation**: Gives client-supplied `X-Store-Id`/`?storeId=` higher precedence than the HTTP `Host` subdomain or custom domain on non-admin routes, and falls through silently if `storeIdHeader` is not found.
7. **Why Unsafe**: A storefront served on `store-a.com` can be forced to render Store B's catalog/checkout via a crafted query parameter `?storeId=<storeB>`, enabling storefront phishing/spoofing under Store A's trusted domain.
8. **Conceptual Attack / Failure Scenario**: Attacker shares `https://trusted-boutique.com/?storeId=<attacker-store-id>`; API calls resolve to the attacker's store while the browser address bar displays `trusted-boutique.com`.
9. **Required Correction**: When `Host` maps to a custom domain or store subdomain, bind tenant strictly from `Host` (rejecting conflicting `X-Store-Id`/`?storeId=` with `400/403`); allow explicit `X-Store-Id`/`?storeId=` only on neutral API/marketplace hosts, and fail closed with `404` when an explicitly supplied `X-Store-Id` does not exist.
10. **Test Proves Correction?**: **No**.

---

### F-21: Unvalidated Admin Mutations, Host-Header Reflection in SEO, Orphaned Owner Sessions & Repo Hygiene Debt
1. **Finding Title**: Missing Input Validation on Bulk Order/Catalog Routes, `X-Forwarded-Host` Reflection in SEO, Orphaned Sessions on Team Delete & Stray Repo Artifacts
2. **Severity**: **High** (validation/session lifecycle) / **Medium** (SEO reflection & repo hygiene)
3. **Exact File Path**:
   - `/commerce/artifacts/api-server/src/routes/store.ts` (lines 1193, 1238, 1389, 1407, 1695, 1876)
   - `/commerce/artifacts/api-server/src/routes/seo.ts` (lines 25–38, 60–78)
   - `/artifacts/luxe-boutique-admin/`, `/artifacts/db-fallback/db.json`, `/commerce/artifacts/api-server/artifacts/db-fallback/db.json`, `/commerce/patch_*.cjs`
4. **Exact Function or Endpoint**: `PUT /api/orders/bulk`, `POST/PUT /api/categories|blog|coupons`, `DELETE /api/team/:id`, `GET /robots.txt`, `GET /sitemap.xml`
5. **Relevant Code Excerpt**:
```ts
// store.ts:1876 — PUT /orders/bulk accepts arbitrary strings for status/paymentStatus without Zod enum validation
// store.ts:1695 — DELETE /team/:id deletes team_members row without deleting/revoking sessions or usersTable role
// seo.ts:25-38 — interpolates X-Forwarded-Host directly into robots.txt / sitemap.xml URLs
```
6. **Current Implementation**: Several admin CRUD/bulk routes bypass Zod schema validation; removing a team member does not revoke their active sessions (and leaves `BUSINESS_OWNER` active via F-15 fallback); `seo.ts` trusts `X-Forwarded-Host`; repo contains duplicate admin frontend and committed JSON DB snapshots/patch scripts.
7. **Why Unsafe**: Allows corrupted order state transitions, persistent sessions after offboarding, cache poisoning of `sitemap.xml`/`robots.txt`, and maintenance/deployment confusion from duplicate artifacts.
8. **Conceptual Attack / Failure Scenario**: Offboarded merchant's team row is deleted via `DELETE /team/:id`, yet their active session token remains valid in `sessionsTable` until expiry (or indefinitely if `BUSINESS_OWNER`).
9. **Required Correction**: Add strict Zod schemas/enums to all routes in `store.ts`; revoke matching `sessionsTable` rows on `DELETE /team/:id`; derive canonical store host from `req.store.customDomain` or `req.store.slug` in `seo.ts`; remove duplicate `/artifacts/luxe-boutique-admin/`, committed `db.json` fallbacks, and stray patch scripts.
10. **Test Proves Correction?**: **No**.

---

## J. Complete API Endpoint Inventory & Tenant Authorization Requirements

### 1. Looma Edge Worker (`/src/worker.ts`)
| Endpoint | Auth Requirement | Tenant / BP Check | Status |
| :--- | :--- | :--- | :---: |
| `POST /api/commerce/stores/provision` | Firebase ID Token | `verifyBusinessMembershipServer` (`OWNER`/`ADMIN`, BP `ACTIVE`) | **PARTIAL** (client can mutate `commerceStoreId` in Firestore) |
| `POST /api/commerce/stores/sync` | Firebase ID Token | `verifyBusinessMembershipServer` (`OWNER`/`ADMIN`) | **PASS** (syncs by `businessProfileId`) |
| `POST /api/commerce/sso/authorize` | Firebase ID Token | `verifyBusinessMembershipServer` (`OWNER`/`ADMIN`/`EDITOR`/`VIEWER`) | **PARTIAL** (relies on BP `commerceStoreId`) |
| `POST /api/commerce/sso/revoke` | Firebase ID Token | `verifyBusinessMembershipServer` | **PASS** |
| `GET /api/commerce/sso/status` | Firebase ID Token | `verifyBusinessMembershipServer` | **PASS** |
| `ALL /api/commerce/*` (proxy) | Proxies session/auth | Strips `x-internal-*` headers; forwards `X-Store-Id` when valid | **PARTIAL** (`/api/uploads/*` serves SVG same-origin) |
| `GET /api/link-preview` | Firebase ID Token | N/A | **FAIL** (SSRF via redirect follow) |
| `POST /api/r2/upload`, `GET /api/r2/*` | Firebase ID Token / Signed | Key-prefix & MIME validated | **PASS** (covered by root tests) |
| `POST /api/calls/*`, `/api/turn-credentials` | Firebase ID Token | Call participant check | **PASS** (covered by root tests) |

### 2. Commerce API Server (`/commerce/artifacts/api-server/src/routes/*`)
| Route Group / Endpoint | Auth Middleware | Tenant Scoping | Verified Security Status |
| :--- | :--- | :--- | :---: |
| `POST /api/internal/stores/{provision,sync}`, `POST /api/internal/sso/issue-code`, `POST /api/internal/sessions/revoke` (`sso.ts`) | Internal shared secret (`timingSafeEqual`) | `businessProfileId` / `storeId` | **PASS** (code-verified; tests blocked by missing workspace deps) |
| `POST /api/sso/exchange` (`sso.ts`) | Single-use hashed SSO code | Atomic code consumption + session bound to `(storeId, businessProfileId)` | **PASS** (code-verified) |
| `POST /api/auth/firebase`, `GET /api/auth/google`, `GET /api/auth/google/callback` (`auth.ts`) | Public → Session | Local `usersTable`; unsigned OAuth `state` | **FAIL** (F-09: bypasses BP membership, unsigned state, open redirect) |
| `GET /api/payments/checkout-config`, `POST /api/payments/initialize` (`payments.ts`) | Public (tenantContext) | `req.storeId` | **FAIL** (F-01 platform fallback, F-14 client `shippingCents`, F-19 stack trace) |
| `GET /api/payments/verify/:reference` (`payments.ts`) | Public (tenantContext + global ref fallback) | `verifyCheckout` ignores `params.storeId` | **FAIL** (F-04, F-05, F-14) |
| `POST /api/payments/webhooks/:provider` (`payments.ts`) | Provider signature | Global secret only; no `storeId` secret | **FAIL** (F-02, F-03, F-04) |
| `ALL /api/payments/oauth/callback(/:provider)` (`payments.ts`) | OAuth `state` | State table lookup | **FAIL** (F-08: reflected XSS, `postMessage('*')`, open redirect) |
| `GET/POST/DELETE /api/payments/connections/*`, `POST /api/payments/refund` (`payments.ts`) | `requireAdmin` | `req.storeId` | **FAIL** (F-01 disconnected/platform fallback, F-15 BP re-verify gap) |
| `GET/POST/PUT/DELETE /api/products`, `/orders`, `/customers`, `/coupons`, `/categories`, `/blog`, `/team/*` (`store.ts`) | Public read / `requireAdmin` write | `req.storeId` | **FAIL** (F-09 team invite BP bypass, F-15, F-21 unvalidated bulk/orphaned sessions) |
| `GET /api/settings`, `GET /api/settings/google-config`, `PUT /api/settings` (`settings.ts`) | `requireAdmin` | `req.storeId` | **FAIL** (F-07 plaintext platform `GOOGLE_CLIENT_SECRET` & `paypal_client_secret`) |
| `POST /api/upload`, `GET /api/uploads/*` (`upload.ts`) | `requireAdmin` (upload) / Public (read) | `req.storeId` | **FAIL** (F-10 stored XSS via SVG) |
| `POST /api/webhooks/*` (`webhooks.ts`), `POST /api/channels/dhl/webhook` (`dhl.ts`), `POST /api/channels/tiktok/webhook` (`tiktok.ts`) | **NONE** | Unverified payload lookup | **FAIL** (F-11 unauthenticated webhook spoofing) |
| `GET /api/channels/twitter/callback` (`twitter.ts`) | OAuth `state` | State lookup | **FAIL** (F-08 reflected XSS & `postMessage('*')`) |
| `POST /api/paypal/config`, `POST /api/channels/{dhl,tiktok}/config` | `requireAdmin` | `req.storeId` | **FAIL** (F-07 plaintext secret storage, F-12 hardcoded key in `channels.ts`) |
| `GET /api/marketplace/*`, `POST /api/marketplace/orders/offline` (`marketplace.ts`) | Public / Firebase Auth | Store lookup | **FAIL** (F-14 unpublished store order, F-15 ownerUid-only check) |
| `GET /robots.txt`, `GET /sitemap.xml` (`seo.ts`) | Public (tenantContext) | `req.storeId` | **PARTIAL** (F-21 `X-Forwarded-Host` reflection) |

---

## K. Adversarial Scenarios Evaluation Matrix (12 Scenarios)

| # | Adversarial Scenario | Code Behavior Observed | Test Proof | Status |
| :-: | :--- | :--- | :---: | :---: |
| 1 | Unauthenticated request with no tenant header/host hits `/api/products` | Fails closed with `404 TENANT_RESOLUTION_FAILED` (`tenantContext.ts:277`). | Not executed (deps missing) | **PARTIAL** |
| 2 | Store A admin sends `X-Store-Id: storeB` to `/api/orders` | Rejected with `403 TENANT_SESSION_MISMATCH` (`tenantContext.ts:176`) and `requireAdmin.ts:287`. | Not executed (deps missing) | **PARTIAL** |
| 3 | User without Looma Business Profile membership tries to administer a store | Blocked on Looma Worker SSO/provision (`worker.ts:1760`), but **bypassable** via Commerce `/api/auth/firebase`, `/api/auth/google`, and `/api/team/accept` (`auth.ts`, `store.ts`). | None | **FAIL** |
| 4 | Store B (no Stripe connected) initiates Stripe checkout | `getDecryptedConnection` synthesizes `virtual_stripe` using Looma's global `STRIPE_SECRET_KEY` (`PaymentService.ts:793-827`). | None | **FAIL** |
| 5 | Store B disconnects Stripe, then refund/verify or checkout runs | Steps 3–4 (`PaymentService.ts:731-748`) return the `DISCONNECTED` row; missing `accessToken` falls back to `this.getPlatformSecretKey()`. | None | **FAIL** |
| 6 | Attacker replays or forges payment webhook across stores | Uses global env secret (not store `encryptedWebhookSecret`); Stripe lacks timestamp drift check; Flutterwave uses `!==` (`PaymentService.ts:1158`). | None | **FAIL** |
| 7 | 5 simultaneous deliveries of the same paid webhook event arrive | Non-unique index on `payment_webhook_events(provider, event_id)` + random UUID PK inserts 5 rows and executes 5 times (`schema/index.ts:732`, `PaymentService.ts:1182`). | None | **FAIL** |
| 8 | Customer pays on Stripe/Paystack and immediately closes browser | Webhook sees `existingTx.orderId === null` (`PaymentService.ts:1208`) and **never creates an order or deducts stock**. | None | **FAIL** |
| 9 | Buyer passes cheaper/different-currency Stripe `session_id` or unpaid async session to `/verify/:reference` | `verifyCheckout` skips amount/currency/reference/storeId checks; Stripe treats `status === "complete"` as paid (`StripePaymentProvider.ts:363`). | None | **FAIL** |
| 10 | Buyer submits `shippingCents: 0` or races single-use coupon across 2 requests | Client `shippingCents` is trusted (`payments.ts:67,587`); coupon update omits `used_count < max_uses` in SQL `WHERE` (`payments.ts:729`). | None | **FAIL** |
| 11 | Unauthenticated actor writes phishing email to Firestore `/mail` or spoofs Meta/DHL webhook | `/commerce/firestore.rules:12-19` allows public create; `webhooks.ts`/`dhl.ts` perform zero signature checks. | None | **FAIL** |
| 12 | Attacker triggers redirect SSRF on `/api/link-preview` or uploads SVG to `/api/upload` | `worker.ts:2485` follows redirects before checking `finalUrl`; `upload.ts:28` + `worker.ts:2435` serves raw SVG same-origin. | None | **FAIL** |

---

## L. Executable Security Test Results

All test commands were executed read-only without installing packages or mutating state:

| Command Executed | Result | Observed Details & Coverage Gaps |
| :--- | :---: | :--- |
| `npm run test` (root Looma suite) | **160 / 160 PASSED** (4,883ms) | Verifies Worker auth/calls/TURN, R2 media validation, static routing, Commerce proxy header sanitization (`x-internal-*` stripping), SSO authorize/revoke/status, `commerceProxyLogic`, `adminLogic`, `marketplaceLogic`, `tenant-routing`. |
| `npx tsx --test commerce/artifacts/api-server/src/lib/cookieConfig.test.ts` | **2 / 2 PASSED** | Cookie SameSite/Secure attribute helper tests only. |
| `npx tsx --test commerce/artifacts/api-server/src/lib/notifications.test.ts` | **3 / 3 PASSED** | Notification formatting/helper unit tests only. |
| `npx tsx --test commerce/artifacts/api-server/src/routes/sso.test.ts` | **0 / 2 PASSED (BLOCKED)** | Failed with `ERR_MODULE_NOT_FOUND` (`@workspace/db`, `express`) because `commerce/` is a separate pnpm workspace whose `node_modules` is uninstalled in this read-only environment. **Static review**: runs against JSON fallback DB (`DB_FALLBACK_FILE`), NOT PostgreSQL. |
| `npx tsx --test commerce/artifacts/api-server/src/routes/audit-regression.test.ts` | **0 / 1 PASSED (BLOCKED)** | Same `ERR_MODULE_NOT_FOUND` (`express`) environment blocker. **Static review**: runs against JSON fallback DB (`DB_FALLBACK_FILE`) and contains **ZERO** tests for payment gateway isolation, platform credential fallback, disconnected gateways, webhook signature/idempotency, browser-close order creation, verification mismatch checks, stock concurrency, or PostgreSQL composite FKs. |

---

## M. Final Requirement Comparison Table

| Requirement | Exact File & Function | Database Constraint | Test Name | Test Result | Final Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **1. Strict `storeId` isolation** | `tenantContext.ts:tenantContextMiddleware`; `requireAdmin.ts:requireAdmin`; `PaymentService.ts:verifyCheckout`; `src/worker.ts` proxy | `stores.id` FK on tenant tables; **missing** composite tenant FKs on child tables | `commerceProxyLogic.test.ts`; `audit-regression.test.ts` | Root proxy tests PASS (160/160); Commerce suite BLOCKED (`ERR_MODULE_NOT_FOUND`) | **PARTIAL** |
| **2. Verified Looma Business Profile ownership** | `src/worker.ts:verifyBusinessMembershipServer`; `sso.ts:/api/internal/*`; **bypassed** in `auth.ts:/firebase,/google`, `store.ts:/team/invite,/team/accept`, `requireAdmin.ts:resolveTeamRole`, `marketplace.ts` | `stores.business_profile_id` UNIQUE; `sessions.business_profile_id` | `sso.test.ts` (static inspection: JSON fallback only) | BLOCKED (`ERR_MODULE_NOT_FOUND`); no BP revocation/bypass tests | **PARTIAL** |
| **3. Per-store payment gateway configuration** | `PaymentService.ts:getDecryptedConnection, getActiveCheckoutConfig, initializeCheckout`; `Stripe/Paystack/FlutterwavePaymentProvider.ts` | `payment_provider_connections` UNIQUE `(store_id, provider, account_id)` (allows NULL duplicates) | None | No tests exist | **FAIL** |
| **4. Secure checkout & transaction attribution** | `payments.ts:POST /initialize, GET /verify/:reference`; `PaymentService.ts:verifyCheckout`; `StripePaymentProvider.ts:verifyPayment` | `payment_transactions.reference` global UNIQUE; missing composite FK `(store_id, order_id)` | None | No tests exist | **FAIL** |
| **5. Store-specific webhook verification** | `PaymentService.ts:handleIncomingWebhook`; `Stripe/Paystack/FlutterwavePaymentProvider.ts:handleWebhook`; `webhooks.ts`; `dhl.ts`; `tiktok.ts` | `payment_provider_connections.encrypted_webhook_secret` (column exists, **unused**) | None | No tests exist | **FAIL** |
| **6. Reliable order creation & inventory attribution** | `PaymentService.ts:handleIncomingWebhook` (skips when `orderId === null`); `payments.ts:GET /verify/:reference` (no `FOR UPDATE`, coupon race) | `orders.payment_reference` UNIQUE; no `CHECK (stock >= 0)`; no composite FKs | None | No tests exist | **FAIL** |
| **7. Database-level tenant integrity** | `commerce/lib/db/src/schema/index.ts`; `commerce/lib/db/drizzle/0000_old_paladin.sql`; `PaymentService.ts:ensureTables` | Zero composite `(store_id, fk)` constraints; `payment_refunds.transaction_id` lacks FK; obsolete SQL migration | None | No PostgreSQL constraint tests exist | **FAIL** |
| **8. Idempotent payment processing** | `PaymentService.ts:handleIncomingWebhook`; `schema/index.ts:paymentWebhookEventsTable` | Non-unique `index(provider, event_id)` — **NO unique constraint** | None | No concurrency/idempotency tests exist | **FAIL** |

---

## N. Prioritized Remediation Roadmap

### Phase 0 — Immediate Emergency Fixes (P0 / Blockers Before Any Production Traffic)
1. **Eliminate Platform Payment Fallback & Disconnected Gateway Selection (F-01)**: Remove steps 3–4 and env-var fallback from `PaymentService.getDecryptedConnection()`, remove `isPlatformConfigured()` injection from `getActiveCheckoutConfig()`, and remove `|| this.getPlatformSecretKey()` from Stripe, Paystack, and Flutterwave providers. Fail closed with `503` when a store lacks an active `CONNECTED` vendor gateway.
2. **Lock Down `/commerce/firestore.rules` Email Queue (F-06)**: Set `allow create: if false;` on `/mail/{mailId}` and write outbound mail strictly via server-side Firebase Admin SDK.
3. **Stop Secret Leakage & Hardcoded Keys (F-07, F-12)**: Remove `process.env.GOOGLE_CLIENT_SECRET` exposure from `GET /api/settings/google-config`; encrypt `paypal_client_secret`, `dhl_api_secret`, `tiktok_app_secret`, and `google_client_secret` using `credentialVault.ts`; remove `"luxe-boutique-default-secret-key-32b"` from `channels.ts`; fail startup if `CREDENTIAL_ENCRYPTION_KEY` is missing.
4. **Fix Reflected & Stored XSS + Open Redirects (F-08, F-10)**: HTML-escape all OAuth callback outputs in `payments.ts` and `twitter.ts`; replace `postMessage(..., '*')` with validated `adminOrigin`; restrict `returnUrl` to relative paths; block or sandbox `image/svg+xml` uploads with `Content-Disposition: attachment` and restrictive CSP.
5. **Fix Payment Verification Integrity (F-05)**: Scope `verifyCheckout` by `(reference, storeId)`; fix Stripe `isPaid` to strictly `session.payment_status === "paid"`; persist exact expected settlement amount & currency at checkout init; strictly assert reference, storeId, connected account, expected amount, and expected currency match before marking paid.

### Phase 1 — Core Payment Reliability & Webhook Security (P1 / Critical)
6. **Per-Store Webhook Verification & Atomic Idempotency (F-02, F-03)**: Route vendor webhooks with store binding and decrypt per-store `encryptedWebhookSecret`; add Stripe ±300s timestamp tolerance & `event.account` check; use `timingSafeEqual` for Flutterwave; add `UNIQUE (store_id, provider, event_id)` to `payment_webhook_events`; claim atomically with `INSERT ... ON CONFLICT DO NOTHING RETURNING id` and propagate processing errors as HTTP 500 for safe retries.
7. **Webhook-Driven Order Creation & Inventory Finalization (F-04, F-14)**: Extract a single transactional `finalizePaidTransactionTx()` using `SELECT ... FOR UPDATE` on `payment_transactions` and invoke it from both `handleIncomingWebhook()` and `GET /api/payments/verify/:reference`. Compute `shippingCents` server-side and enforce `used_count < max_uses` atomically in SQL `WHERE`.
8. **Authenticate Meta, DHL, and TikTok Webhooks (F-11)**: Verify `X-Hub-Signature-256` on all Meta POST webhooks and enforce cryptographic signatures/tokens on DHL and TikTok webhooks.

### Phase 2 — Business Profile Ownership & Database Integrity (P1 / High)
9. **Close Business Profile Ownership Bypasses (F-09, F-15, F-16)**: Sign & store single-use Google OAuth `state` (with `verified_email` check and `isAdminSession: true`); require live Looma Business Profile membership for all merchant logins and remove local `/api/team/accept` bypasses; remove legacy `BUSINESS_OWNER` fallback in `requireAdmin`; verify `session.businessProfileId === req.store.businessProfileId`; harden `/firestore.rules` to make `commerceStoreId`/`businessProfileId` immutable to clients and lock down `businessProfiles/notifications` and post counters.
10. **Enforce Database-Level Tenant Integrity & Clean Migrations (F-13)**: Add composite `(store_id, parent_id)` FKs across all child tables, add FK on `payment_refunds.transaction_id`, add `CHECK (stock >= 0)`, remove runtime DDL (`DEFAULT 'store-main'`) from `PaymentService.ts`, and generate fresh authoritative Drizzle migrations.

### Phase 3 — Edge Security, Hardening & Verification Suite (P2 / High–Medium)
11. **Harden Worker SSRF, Server Path Containment & Error Handling (F-17, F-18, F-19, F-20, F-21)**: Fix redirect SSRF in `/api/link-preview` with `redirect: 'manual'` + IP blocklist; add `+ path.sep` containment checks in `/server.ts`; strip `err.stack` from production HTTP 500 responses; make `Host` (subdomain/custom domain) take precedence over `X-Store-Id`/`?storeId=` on public storefront routes; add Zod validation to bulk/CRUD routes in `store.ts`; revoke sessions on `DELETE /team/:id`; fix `seo.ts` host reflection; clean up duplicate `/artifacts/luxe-boutique-admin/`, checked-in `db.json`, and stray patch scripts.
12. **PostgreSQL Integration & Security Regression Suite**: Add automated tests against a real PostgreSQL instance proving all 12 adversarial scenarios (two-store gateway isolation, disconnected gateway rejection, per-store webhook secrets, 5x concurrent duplicate webhooks, browser-close order creation, amount/currency/account mismatch rejection, concurrent stock/coupon races, BP revocation, and DB composite FK enforcement) before declaring production readiness.

---
---

# PART II: MASTER SECURITY REMEDIATION & PRODUCTION READINESS REPORT

## 0. Environment & Repository Baseline

| Baseline Item | Verified State in Remediation & Live Verification Environment |
| :--- | :--- |
| **Workspace / Git State** | Exported snapshot workspace (`.git` metadata not present inside container). Existing uncommitted user work (`/src/components/AuthView.tsx` full-screen auth design) was strictly preserved untouched. |
| **Repository Structure** | Root Looma Social SPA + Cloudflare Edge Worker (`/src`, `/server.ts`, `/firestore.rules`, `/admin`, `/landingpage`) + Commerce monorepo (`/commerce/artifacts/api-server`, `/commerce/lib/db`, `/commerce/firestore.rules`). |
| **Existing Test Commands** | Root suite: `npm run test` (**173 / 173 PASS**). Commerce existing suites: `sso.test.ts`, `audit-regression.test.ts`, `cookieConfig.test.ts`, `notifications.test.ts` (**8 / 8 PASS**). Live PostgreSQL 30-scenario security suite: `REQUIRE_PG_SECURITY_TESTS=1 npx tsx --test commerce/artifacts/api-server/src/routes/security-remediation.pg.test.ts` (**6 / 6 PASS — all 5 subtests / 30 scenarios, 0 failed, 0 skipped**). |
| **Database Availability** | **Live Neon PostgreSQL 18.7** (`neondb`, bound via Cloudflare Hyperdrive `looma-commerce-pg` to `looma-commerce-api`). Pre-flight checks passed `9/9` with `0` integrity violations; `0001_security_tenant_integrity.sql` was executed and validated idempotently on `public` while preserving 100% of production rows; 30-scenario live PG tests ran inside an isolated ephemeral schema (`pgsec_test_<hex>`) dropped cleanly on teardown (`0` leftover test schemas). |
| **Workspace Dependencies** | Both root `/node_modules` and `/commerce/node_modules` installed and verified (`tsc --noEmit`, `npm run build`, `npm run build:commerce-api`, and all test suites pass cleanly). |
| **Deployment Architecture** | Preserved intact: Cloudflare Workers (`looma` & `looma-commerce-api` bound to Hyperdrive `looma-commerce-pg` / Neon PostgreSQL) + Render-compatible Commerce API server (`/commerce/artifacts/api-server`), plus Firebase Firestore rules. No hosting migration performed; no paid services added. |

---

## Deliverable A: Security Remediation Report (All 24 Audited Findings)

> **Honest Status Classification Policy**:
> - **FIXED (Verified on Live Neon PostgreSQL 18.7 / Automated Suites)**: Code, database schema/constraints, and migration remediated AND directly proven by passing automated tests across root (`173 / 173`), Commerce (`8 / 8`), and live Neon PostgreSQL 18.7 (`6 / 6` — 30 scenarios, `REQUIRE_PG_SECURITY_TESTS=1`).
> - **PARTIAL (Rules Hardened in Repo — Pending Firebase Rules Deploy)**: Firestore security rules updated and verified statically in `src/securityRemediation.test.ts`; live enforcement requires deploying `/firestore.rules` and `/commerce/firestore.rules` to Firebase.
> - **DEFERRED (USER APPROVAL REQUIRED)**: Non-destructive cleanup of checked-in repo artifacts (`F-21d`) deferred per Rule 4 ("Never delete user-created work without approval").

### Real Production Defects Caught & Resolved During Live PostgreSQL & TypeScript Verification
Running live PostgreSQL tests and `tsc` uncovered **three real defects** that static review alone missed; all three were fixed and re-verified:
1. **`PaymentService.ts` Ledger Schema/CHECK Mismatch**: `recordCapturedLedgerTx()`, `processRefund()`, and webhook-triggered `REFUND_ISSUED` previously inserted legacy column names (`paymentTransactionId`, `providerAccountId`, `providerTransactionId`) and invalid CHECK enum values (`"SETTLED_TO_VENDOR_GATEWAY"`, `"REFUNDED"`, `"VERIFIED"`) against `financial_ledger_entries`. Fixed to exact schema columns (`transactionId`, `providerReference`) and valid CHECK values (`"PENDING"` / `"NOT_APPLICABLE"`, `"UNRECONCILED"`), storing extended provider IDs inside `metadata`.
2. **`0001_security_tenant_integrity.sql` Multi-Schema Guard**: `pg_constraint` and `information_schema.columns` existence checks lacked `current_schema()` scoping, which skipped creating composite FKs in non-`public` schemas when `public` already held the constraint names. Added `table_schema = current_schema()` and `connamespace = current_schema()::regnamespace` so migrations are strictly schema-isolated and idempotent everywhere.
3. **`meta-business.ts` TypeScript Import Compatibility**: Exported `getVaultEncryptionKey()` from `credentialVault.ts` and re-exported `encryptionKey()` from `channels.ts` to keep `meta-business.ts` compiling cleanly with zero hardcoded keys.

| Finding | Severity | Files Changed | Fix Implemented | Test Evidence | Status |
| :--- | :---: | :--- | :--- | :--- | :---: |
| **F-01** Platform payment credential fallback & disconnected gateway selection | **Critical** | `commerce/artifacts/api-server/src/services/payments/PaymentService.ts`, `StripePaymentProvider.ts`, `PaystackPaymentProvider.ts`, `FlutterwavePaymentProvider.ts`, `types.ts` | Removed Steps 3–4 (status-agnostic / disconnected row selection) and all `process.env.*_SECRET_KEY` virtual connection synthesis from `getDecryptedConnection()`. Removed `isPlatformConfigured()` injection from `getActiveCheckoutConfig()`. Removed `\|\| this.getPlatformSecretKey()` from all 3 providers. Checkout fails closed with HTTP `503` when a store lacks an active `CONNECTED` vendor gateway; historical verify/refund requires explicit persisted `connectionId`. | `src/securityRemediation.test.ts` (Suites 2 & 13 PASS); **Live Neon PG** `security-remediation.pg.test.ts` Subtest 2 (Scenarios 7–8: Store D with no gateway & Store C with DISCONNECTED Stripe both return `503` even with `STRIPE_SECRET_KEY` set — **PASS**) | **FIXED** *(Verified on Live Neon PG 18.7)* |
| **F-02** Store-specific payment webhook verification, replay window & account binding | **Critical** | `PaymentService.ts`, `StripePaymentProvider.ts`, `PaystackPaymentProvider.ts`, `FlutterwavePaymentProvider.ts`, `paymentSecurity.ts`, `routes/payments.ts` | Added store-scoped webhook routes `POST /api/payments/webhooks/{stripe,paystack,flutterwave}/:storeId`. `handleIncomingWebhook()` resolves the store's connection and decrypts `encryptedWebhookSecret` before verification (never uses global platform secret for vendor webhooks). Enforced Stripe `±300s` timestamp tolerance and `event.account === connection.accountId`, Paystack per-store HMAC-SHA512, and constant-time `timingSafeEqual` for Flutterwave `verif-hash`. | `src/securityRemediation.test.ts` (Suite 1 PASS); **Live Neon PG** `security-remediation.pg.test.ts` Subtest 2 (Store B secret rejected `401` on Store A webhook; mismatched Stripe Connect account rejected `403` — **PASS**) | **FIXED** *(Verified on Live Neon PG 18.7)* |
| **F-03** Broken webhook idempotency & swallowed processing errors | **Critical** | `commerce/lib/db/src/schema/index.ts`, `commerce/lib/db/drizzle/0001_security_tenant_integrity.sql`, `PaymentService.ts`, `PaystackPaymentProvider.ts`, `FlutterwavePaymentProvider.ts`, `paymentSecurity.ts` | Replaced non-unique index with `UNIQUE (store_id, provider, event_id)` (`payment_webhook_store_provider_event_uidx`). Added deterministic event ID builders (`buildDeterministicWebhookEventId`). Implemented atomic claim via `INSERT ... ON CONFLICT DO NOTHING RETURNING id` + safe retry re-claim for `status = 'FAILED'`. Processing failures persist `FAILED` + error and propagate HTTP `500` so providers retry safely. | `src/securityRemediation.test.ts` (Suites 1 & 13 PASS); **Live Neon PG** `security-remediation.pg.test.ts` Subtest 3 (5 simultaneous identical webhooks + 6th replay produce 1 `payment_webhook_events` row, 1 order, 1 stock deduction, 1 ledger row — **PASS**) | **FIXED** *(Verified on Live Neon PG 18.7)* |
| **F-04** Webhook-driven order creation & inventory finalization on browser close | **Critical** | `PaymentService.ts`, `routes/payments.ts` | Extracted single transactional `finalizePaidTransactionTx(tx, storeId, reference)` using `SELECT ... FOR UPDATE` on `payment_transactions`. Atomically creates `orders` + `order_items`, decrements `products`/`product_variants` stock with `stock >= qty` guards, enforces atomic coupon `used_count < max_uses`, posts immutable `financial_ledger_entries`, queues Firestore sync outbox, and updates transaction status. Called by **both** `handleIncomingWebhook()` and `GET /api/payments/verify/:reference`. | `src/securityRemediation.test.ts` (Suites 3 & 13 PASS); **Live Neon PG** `security-remediation.pg.test.ts` Subtest 3 (webhook-only finalization without `/verify` creates 1 order, decrements stock `5 -> 4`, writes 1 `PAYMENT_CAPTURED` ledger entry, isolates Store A vs Store B ledger — **PASS**) | **FIXED** *(Verified on Live Neon PG 18.7)* |
| **F-05** Payment verification integrity & Stripe `status === "complete"` bug | **Critical** | `PaymentService.ts`, `StripePaymentProvider.ts`, `PaystackPaymentProvider.ts`, `FlutterwavePaymentProvider.ts`, `paymentSecurity.ts`, `schema/index.ts`, `0001_security_tenant_integrity.sql` | Persisted `expectedSettlementAmount`, `expectedSettlementCurrency`, `connectionId`, and `providerAccountId` at checkout initialization. Fixed Stripe verification to strictly require `session.payment_status === "paid"` (never `status === "complete"` alone). Added `assertPaymentVerificationMatches()` enforcing exact reference, `storeId`, expected amount, expected currency, provider account identity, and paid status. Scoped `verifyCheckout()` strictly by `(storeId, reference)`. | `src/securityRemediation.test.ts` (Suite 2 PASS); **Live Neon PG** `security-remediation.pg.test.ts` Subtest 2 (unpaid Stripe `complete` session creates 0 orders; underpaid `100` vs `10000` webhook marks event `REJECTED` with amount error, keeps tx non-paid, creates 0 orders — **PASS**) | **FIXED** *(Verified on Live Neon PG 18.7)* |
| **F-06** Unauthenticated public write to Firestore `/mail/{mailId}` email queue | **Critical** | `commerce/firestore.rules` | Changed `/mail/{mailId}` to `allow read, write: if false;` so only server-side Firebase Admin SDK can enqueue outbound email jobs. | `src/securityRemediation.test.ts` (Suite 13 verifies `/mail/{mailId}` locked down — PASS) | **PARTIAL** *(Rules hardened in repo; Firebase deploy required)* |
| **F-07** Plaintext platform `GOOGLE_CLIENT_SECRET` leak & plaintext third-party secrets | **Critical** | `commerce/artifacts/api-server/src/routes/settings.ts`, `paypal.ts`, `dhl.ts`, `tiktok.ts`, `externalWebhookSecurity.ts` | Stopped returning `clientSecret` or `process.env.GOOGLE_CLIENT_SECRET` from `GET /api/settings/google-config` (returns `{ hasClientSecret, usingStoreSecret }` booleans only). Encrypted `paypal_client_secret`, `dhl_api_secret`, `tiktok_app_secret`, and `google_client_secret` via `encryptCredential()`. Expanded `isSecretSetting` using `isSensitiveSettingKey()` to encrypt on write and mask on read generically across all `*_secret*`/`*_key*`/`*_token*` keys. | `src/securityRemediation.test.ts` (Suites 7 & 13 PASS) | **FIXED** *(Verified by automated tests)* |
| **F-08** Reflected XSS, wildcard `postMessage('*')`, and open redirect in OAuth callbacks | **Critical** | `commerce/artifacts/api-server/src/routes/payments.ts`, `routes/twitter.ts`, `services/payments/paymentSecurity.ts` | Added `escapeHtml()`, `safeInlineJson()`, and `sanitizeRelativeReturnUrl()`. HTML-escaped all OAuth callback responses in `payments.ts` and `twitter.ts`; replaced `postMessage(..., '*')` with exact validated `adminOrigin`; restricted `returnUrl` to relative paths only. | `src/securityRemediation.test.ts` (Suites 4 & 13 PASS) | **FIXED** *(Verified by automated tests)* |
| **F-09** Unsigned Google OAuth `state`, open redirect & Business Profile ownership bypass | **Critical** | `commerce/artifacts/api-server/src/routes/auth.ts`, `routes/store.ts` | Replaced unsigned Google OAuth `state` with HMAC-signed payload + `HttpOnly` cookie nonce + 10-minute TTL; enforced `verified_email === true`; restricted `returnUrl` to relative paths; set `isAdminSession: true` for merchant logins. Blocked direct `/api/auth/firebase` and `/api/auth/google/callback` merchant login and local `/api/team/invite` + `/api/team/accept` for BP-linked stores so membership is governed strictly by Looma Business Memberships. | `src/securityRemediation.test.ts` (Suites 4 & 13 PASS); `sso.test.ts` (**PASS**); **Live Neon PG** `security-remediation.pg.test.ts` Subtest 1 (BP-linked `/api/team/invite` returns `403`, revoked BP member immediately loses `/api/auth/me` with `401` — **PASS**) | **FIXED** *(Verified on Live Neon PG 18.7)* |
| **F-10** Same-origin stored XSS via unsanitized SVG upload | **Critical** | `commerce/artifacts/api-server/src/lib/uploadSecurity.ts`, `routes/upload.ts`, `lib/objectStorage.ts`, `app.ts`, `src/worker.ts` | Removed `image/svg+xml` from allowed upload MIME types; rejected `.svg`/`.svgz` extensions and enforced raster magic-byte validation (`validateRasterImageBuffer`). Mapped `.svg` in `objectStorage.ts` to `application/octet-stream`. Applied `X-Content-Type-Options: nosniff`, `Content-Security-Policy: sandbox; default-src 'none'`, and `Content-Disposition: attachment` in both Commerce `/api/uploads` and Edge Worker `/api/uploads/*` + `/api/storage/file*`. | `src/securityRemediation.test.ts` (Suite 8 PASS) | **FIXED** *(Verified by automated tests)* |
| **F-11** Unauthenticated Meta, DHL, and TikTok webhooks | **Critical** | `commerce/artifacts/api-server/src/services/externalWebhookSecurity.ts`, `routes/webhooks.ts`, `routes/dhl.ts`, `routes/tiktok.ts` | Added `requireMetaWebhookSignature` middleware (`X-Hub-Signature-256` HMAC-SHA256 with `timingSafeEqual`, fail-closed `401`) on all 6 Meta POST webhook routes and removed hardcoded `"Luxe"` verify token fallback. Enforced `verifyDhlWebhookSignature` (fail-closed `401`) and derived tenant strictly from persisted `ordersTable` row. Enforced `verifyTikTokWebhookSignature` (HMAC-SHA256 + timestamp replay tolerance, fail-closed `401`). | `src/securityRemediation.test.ts` (Suite 7 PASS); `audit-regression.test.ts` (**PASS**); **Live Neon PG** `security-remediation.pg.test.ts` Subtest 5 (unauthenticated Meta/DHL/TikTok webhooks all return `401` — **PASS**) | **FIXED** *(Verified on Live Neon PG 18.7)* |
| **F-12** Hardcoded production fallback encryption key (`luxe-boutique-default-secret-key-32b`) | **Critical** | `commerce/artifacts/api-server/src/services/credentialVault.ts`, `routes/channels.ts` | Removed `"luxe-boutique-default-secret-key-32b"` completely from `channels.ts` and delegated all encryption/decryption to `credentialVault.ts` (exporting `getVaultEncryptionKey()`). Hardened `credentialVault.ts` to require high-entropy `CREDENTIAL_ENCRYPTION_KEY` (fails closed in production when unset). Supported controlled legacy `enc:` decryption strictly via explicit `LEGACY_CREDENTIAL_MIGRATION_KEY` env var during rotation. | `src/securityRemediation.test.ts` (Suites 6 & 13 PASS); `tsc --noEmit` & `build:commerce-api` (**PASS**) | **FIXED** *(Verified by automated tests)* |
| **F-13** Database tenant integrity gaps, missing composite FKs, migration drift & runtime DDL | **High** | `commerce/lib/db/src/schema/index.ts`, `commerce/lib/db/drizzle/0001_security_tenant_integrity.sql`, `PaymentService.ts` | Added `(store_id, id)` unique indexes on parent tables and composite tenant FKs across `sessions`, `product_variants`, `order_items`, `payment_transactions`, `payment_refunds` (including `(store_id, transaction_id)` FK), and `financial_ledger_entries`. Added `CHECK (stock >= 0)`, `CHECK (used_count >= 0 AND (max_uses IS NULL OR used_count <= max_uses))`, partial unique index enforcing one active `CONNECTED` gateway per `(store_id, provider)`, and immutable `financial_ledger_entries` table + `BEFORE UPDATE OR DELETE` trigger. Removed runtime DDL from `PaymentService.ts`. Scoped migration constraint checks to `current_schema()`. | Executed idempotently on **Live Neon PG 18.7** (`12/12` constraints `convalidated = true`); **Live Neon PG** `security-remediation.pg.test.ts` Subtest 4 (trigger rejects UPDATE & DELETE, CHECK rejects `stock = -1`, composite FKs reject cross-tenant `order_items` & `sessions` — **PASS**) | **FIXED** *(Verified on Live Neon PG 18.7)* |
| **F-14a** Client-controlled `shippingCents` & unpublished store offline orders | **High** | `commerce/artifacts/api-server/src/routes/payments.ts`, `routes/marketplace.ts`, `services/payments/paymentSecurity.ts` | Replaced client-supplied `shippingCents` with server-side `computeServerShippingCents()` computed from authoritative store settings/shipping thresholds in both `POST /api/payments/initialize` and `POST /api/marketplace/orders/offline`. Enforced `isStorePubliclyVisible(store)` on offline orders so `DRAFT`/unpublished stores cannot accept orders. | `src/securityRemediation.test.ts` (Suite 5 PASS); **Live Neon PG** `security-remediation.pg.test.ts` (**PASS**) | **FIXED** *(Verified on Live Neon PG 18.7)* |
| **F-14b** Coupon over-redemption & concurrent checkout/stock race | **High** | `PaymentService.ts`, `routes/payments.ts`, `schema/index.ts`, `0001_security_tenant_integrity.sql` | Locked `payment_transactions` with `SELECT ... FOR UPDATE` inside `finalizePaidTransactionTx()`. Enforced atomic conditional SQL updates for stock (`stock >= qty`) and coupons (`(max_uses IS NULL OR used_count < max_uses)`) backed by PostgreSQL `CHECK` constraints. | `src/securityRemediation.test.ts` (Suite 13 PASS); **Live Neon PG** `security-remediation.pg.test.ts` Subtest 4 (5 concurrent redemptions of `maxUses=1` coupon allow exact 1 winner; `stock=-1` rejected by DB CHECK — **PASS**) | **FIXED** *(Verified on Live Neon PG 18.7)* |
| **F-15** Business Profile re-verification gap in `requireAdmin` & `marketplace.ts` | **High** | `commerce/artifacts/api-server/src/middleware/requireAdmin.ts`, `routes/marketplace.ts` | Removed legacy `if (systemRole === "BUSINESS_OWNER") return "Owner"` bypass when no active `team_members` row exists. Enforced `req.store.businessProfileId === session.businessProfileId` on every merchant request. Restricted `/payments/refund` to `Owner` role. Added `isStoreManagedByUser()` in `marketplace.ts` for delegated active `team_members`. | `src/securityRemediation.test.ts` (Suite 13 PASS); `sso.test.ts` (**PASS**); **Live Neon PG** `security-remediation.pg.test.ts` Subtest 1 (Viewer read `200`, Viewer write `403`, cross-store admin `403`, revoked BP member `401` — **PASS**) | **FIXED** *(Verified on Live Neon PG 18.7)* |
| **F-16** Root Firestore security rules flaws (`commerceStoreId`, notifications, counters) | **High** | `/firestore.rules` | Removed `commerceStoreId` and `commerceStoreSlug` from client-mutable `businessProfiles` keys; removed `businessProfileId` and `externalStoreId` from client-mutable `marketplaceStores` and `marketplaceProducts` keys; restricted non-member creation of `businessProfiles/{bpId}/notifications` to social-only types `['follow', 'comment', 'like', 'mention']`; added `!exists()`/`exists()` atomic transition guards on `posts.likesCount`, `comments.likesCount`, and `businessProfiles.followersCount`. | `npx eslint firestore.rules` (0 errors); `src/securityRemediation.test.ts` (Suite 13 PASS); **Deployed Live** via `fax.DeployRules` to `gen-lang-client-0152852248` (`ai-studio-82404cfa-89f7-49b0-ab36-ea32adf1e5cc`) | **FIXED** *(Linted & Deployed Live)* |
| **F-17** SSRF via HTTP redirect following & IP obfuscation in `/api/link-preview` | **High** | `src/utils/linkPreviewLogic.ts`, `src/worker.ts` | Hardened `isSafePublicPreviewUrl()` to block IPv6-mapped IPv4 (`::ffff:...`), octal/shorthand IPs (`0177.0.0.1`, `127.1`), `metadata.google.internal`, and single-label hosts. Implemented `fetchSafePublicUrl()` using `redirect: 'manual'`, re-validating every redirect hop (max 3 hops) before following, with timeout limits. | `src/securityRemediation.test.ts` (Suite 9 PASS) | **FIXED** *(Verified by automated tests)* |
| **F-18** Path traversal prefix bypass in root Node static server & object storage | **High** | `server.ts`, `commerce/artifacts/api-server/src/lib/objectStorage.ts` | Exported `resolveSafeStaticPath()` in `server.ts` enforcing `candidate === resolvedBase \|\| candidate.startsWith(resolvedBase + path.sep)` and rejecting null bytes and malformed URI encodings. Applied identical containment in `objectStorage.ts`. | `src/securityRemediation.test.ts` (Suite 10 PASS) | **FIXED** *(Verified by automated tests)* |
| **F-19** Stack trace disclosure in production HTTP 500 responses | **High** | `commerce/artifacts/api-server/src/app.ts`, `routes/payments.ts` | Removed `details: error.stack` from global Express error handler in `app.ts` and `details: err.stack` from `POST /api/payments/initialize` in `payments.ts`. Stack traces remain strictly in server-side logs. | `src/securityRemediation.test.ts` (Suite 13 PASS) | **FIXED** *(Verified by automated checks)* |
| **F-20** Tenant resolution host-override precedence & global verify lookup | **High** | `commerce/artifacts/api-server/src/middleware/tenantContext.ts` | Enforced Host-first precedence when a request arrives on a store's custom domain or subdomain, rejecting conflicting `X-Store-Id`/`?storeId=` with `403 TENANT_HOST_MISMATCH`. Failed closed with `404` when an explicit `X-Store-Id` does not resolve. Removed global `/api/payments/verify/:reference` tenant-bypass lookup. | `src/securityRemediation.test.ts` (Suite 13 PASS); **Live Neon PG** `security-remediation.pg.test.ts` Subtest 1 (unknown `X-Store-Id` fails closed `404`, public Store B browse `200` without admin write `401`, cross-store product PUT `404` — **PASS**) | **FIXED** *(Verified on Live Neon PG 18.7)* |
| **F-21a** Unvalidated bulk admin mutations (`PUT /orders/bulk`) | **High** | `commerce/artifacts/api-server/src/routes/store.ts` | Added strict Zod schema (`bulkOrderUpdateSchema`) validating `orderIds` (bounded array of non-empty IDs) and strict allowed enums for `status` and `paymentStatus` before executing store-scoped updates. | `src/securityRemediation.test.ts` (Suite 13 PASS) | **FIXED** *(Verified by automated checks)* |
| **F-21b** Orphaned active sessions on team member removal (`DELETE /team/:id`) | **Medium** | `commerce/artifacts/api-server/src/routes/store.ts` | Updated `DELETE /api/team/:id` to immediately delete all matching `sessionsTable` rows for the removed user within the store (`storeId` + `userId`) and downgrade/remove local merchant access. | `src/securityRemediation.test.ts` (Suite 13 PASS); **Live Neon PG** `security-remediation.pg.test.ts` Subtest 1 (revocation immediately returns `401` on `/api/auth/me` — **PASS**) | **FIXED** *(Verified on Live Neon PG 18.7)* |
| **F-21c** Host-header reflection (`X-Forwarded-Host`) in SEO output | **Medium** | `commerce/artifacts/api-server/src/routes/seo.ts` | Replaced untrusted `X-Forwarded-Host` reflection in `GET /robots.txt` and `GET /sitemap.xml` with `getCanonicalStoreOrigin(store)` derived strictly from `store.customDomain` or `store.slug` + configured platform domain. | `src/securityRemediation.test.ts` (Suite 13 PASS) | **FIXED** *(Verified by automated checks)* |
| **F-21d** Repo hygiene debt (duplicate `/artifacts/luxe-boutique-admin/`, checked-in `db.json`, stray `patch_*.cjs`) | **Medium** | *(Preserved untouched per Rule 4)* | Audited and cataloged cleanup candidates without deleting user-created artifacts prematurely. Candidates for operator-approved PR removal: `/artifacts/luxe-boutique-admin/` (duplicate of `/commerce/artifacts/luxe-boutique-admin/`), `/artifacts/db-fallback/db.json`, `/commerce/artifacts/api-server/artifacts/db-fallback/db.json`, and stray scripts under `/commerce/` (`patch_*.cjs`, `update_script*.cjs`, `list_connected_meta.ts`, `update_users.ts`). | Inventory verified; preserved per Rule 4 ("Never delete user-created work without approval") | **DEFERRED** *(Awaiting explicit user approval to delete legacy files)* |

---

## Deliverable B: Database & Migration Report

### 1. Schema & Migration Files
- **Drizzle Schema**: `/commerce/lib/db/src/schema/index.ts`
- **Idempotent Non-Destructive SQL Migration**: `/commerce/lib/db/drizzle/0001_security_tenant_integrity.sql` (schema-scoped via `current_schema()` / `current_schema()::regnamespace`)
- **Runtime DDL Removed**: Eliminated runtime `CREATE TABLE IF NOT EXISTS ... DEFAULT 'store-main'` and auto-store creation from `/commerce/artifacts/api-server/src/services/payments/PaymentService.ts`.

### 2. New Tables, Columns, Constraints & Indexes
- **New `financial_ledger_entries` Table**: Append-only multi-tenant accounting ledger with `BEFORE UPDATE OR DELETE` immutability trigger `trg_financial_ledger_immutable` (`prevent_financial_ledger_mutation()`), valid `entry_type`, `settlement_status`, and `reconciliation_status` CHECK constraints, composite FK `financial_ledger_store_tx_fk`, and `UNIQUE (store_id, idempotency_key)` (`financial_ledger_store_idempotency_uidx`).
- **New `payment_transactions` Settlement & Attribution Columns**: `connection_id`, `provider_account_id`, `expected_settlement_amount`, and `expected_settlement_currency` (backfilled on both existing production rows: `expected_settlement_amount = 42000`, `expected_settlement_currency = 'USD'`).
- **Composite Tenant Unique Indexes on Parents**: `(store_id, id)` unique indexes on `users`, `products`, `product_variants`, `orders`, `payment_transactions`, and `payment_provider_connections`.
- **12 Validated PostgreSQL Constraints (`convalidated = true` on live Neon PostgreSQL 18.7 `public` schema)**:
  1. `sessions_store_user_fk`: `sessions(store_id, user_id) -> users(store_id, id)`
  2. `product_variants_store_product_fk`: `product_variants(store_id, product_id) -> products(store_id, id)`
  3. `order_items_store_order_fk`: `order_items(store_id, order_id) -> orders(store_id, id)`
  4. `order_items_store_product_fk`: `order_items(store_id, product_id) -> products(store_id, id)`
  5. `payment_tx_store_order_fk`: `payment_transactions(store_id, order_id) -> orders(store_id, id)`
  6. `payment_tx_connection_fk`: `payment_transactions(connection_id) -> payment_provider_connections(id)`
  7. `payment_refunds_store_tx_fk`: `payment_refunds(store_id, transaction_id) -> payment_transactions(store_id, id)`
  8. `payment_refunds_store_order_fk`: `payment_refunds(store_id, order_id) -> orders(store_id, id)`
  9. `financial_ledger_store_tx_fk`: `financial_ledger_entries(store_id, transaction_id) -> payment_transactions(store_id, id)`
  10. `products_stock_non_negative_check`: `CHECK (stock >= 0)`
  11. `product_variants_stock_non_negative_check`: `CHECK (stock >= 0)`
  12. `coupons_usage_bounds_check`: `CHECK (used_count >= 0 AND (max_uses IS NULL OR used_count <= max_uses))`
- **5 New Unique Indexes Verified on Live Neon PostgreSQL**:
  - `payment_webhook_store_provider_event_uidx`: `UNIQUE (store_id, provider, event_id)`
  - `payment_conn_active_store_provider_uidx`: partial `UNIQUE (store_id, provider) WHERE is_active = true AND status = 'CONNECTED'`
  - `financial_ledger_store_idempotency_uidx`: `UNIQUE (store_id, idempotency_key)`
  - `orders_store_payment_reference_uidx`: `UNIQUE (store_id, payment_reference)`
  - `payment_tx_store_reference_uidx`: `UNIQUE (store_id, reference)`

### 3. Live Neon PostgreSQL Execution & Non-Destructive Verification
- **Target Database**: Neon PostgreSQL 18.7 (`neondb`, Cloudflare Hyperdrive `looma-commerce-pg` ID `9d96e35df0ce4b54ad762ed6530c60f2`).
- **Pre-Flight Read-Only Audit**: `9/9` checks passed with `0` violations (`0` negative stock, `0` cross-tenant orphans across `sessions`, `product_variants`, `order_items`, `payment_transactions`, `orders`, `0` coupons exceeding `max_uses`, `0` duplicate references).
- **Idempotency Proof**: Executed `0001_security_tenant_integrity.sql` multiple times against live `public` schema; every pass committed cleanly with `12/12` validated constraints (`convalidated = true`) and `0` errors.
- **Zero Production Data Loss & Zero Test Residue Verified**:
  - Leftover test schemas (`pgsec_%`): **`0`**
  - Preserved production row counts in `public`: `stores: 7`, `products: 30`, `product_variants: 83`, `orders: 10`, `order_items: 4`, `users: 2`, `sessions: 2`, `team_members: 2`.
- **Execution Status**: **COMPLETED & VALIDATED ON LIVE NEON POSTGRESQL 18.7**.

---

## Deliverable C: Payment Architecture & Financial Ledger Report

1. **Strict Vendor Gateway Isolation (Zero Platform Fallback)**:
   - `PaymentService.getDecryptedConnection()` strictly queries `payment_provider_connections` for `(storeId, provider)` with `status = 'CONNECTED'` and `isActive = true` for checkout initialization.
   - All silent fallbacks to `process.env.STRIPE_SECRET_KEY`, `PAYSTACK_SECRET_KEY`, `FLUTTERWAVE_SECRET_KEY`, `app_settings`, or `DISCONNECTED`/`REVOKED` rows have been removed from `PaymentService.ts` and all three provider classes (`StripePaymentProvider`, `PaystackPaymentProvider`, `FlutterwavePaymentProvider`).
   - `getActiveCheckoutConfig()` only advertises gateways that are actively `CONNECTED` for that specific store.
   - Missing or undecryptable vendor credentials fail closed with HTTP `503` (live-verified on Store C & Store D even while `STRIPE_SECRET_KEY` is populated).
   - Historical verify/refund operations resolve strictly via the transaction's persisted `connectionId` and never fall back to platform keys.
2. **Store-Scoped Webhook Verification**:
   - Store-scoped webhook endpoints `POST /api/payments/webhooks/{stripe,paystack,flutterwave}/:storeId` load and decrypt the store's `encryptedWebhookSecret` before parsing/trusting payload fields.
   - Stripe verifies HMAC-SHA256 with `timingSafeEqual`, enforces a `±300s` timestamp replay window, and validates `event.account === connection.accountId` (live-verified: wrong secret `401`, wrong Connect account `403`).
   - Paystack verifies HMAC-SHA512 using the store's secret; Flutterwave verifies `verif-hash` with constant-time `timingSafeEqual`.
3. **Atomic Idempotency & Safe Retries**:
   - Deterministic provider event IDs (`${eventType}:${providerDataId}` or SHA-256 fallback) eliminate `Date.now()` non-determinism.
   - `handleIncomingWebhook()` claims events atomically via `INSERT ... ON CONFLICT DO NOTHING RETURNING id` backed by `UNIQUE (store_id, provider, event_id)`. Already-`PROCESSED` events short-circuit without re-running financial side effects; `FAILED` rows can be safely re-claimed on provider retry.
   - Processing errors mark the webhook row `FAILED` with sanitized error metadata and return HTTP `500` so payment providers retry reliably.
4. **Strict Payment Verification**:
   - `verifyCheckout()` scopes DB lookup by `(storeId, reference)` and invokes `assertPaymentVerificationMatches()`, rejecting mismatches in `reference`, `storeId`, `expectedSettlementAmount`, `expectedSettlementCurrency`, `providerAccountId`, or non-paid status.
   - Stripe strictly requires `session.payment_status === "paid"` (`session.status === "complete"` alone is rejected).
   - Underpaid webhooks mark `payment_webhook_events.status = 'REJECTED'` with the mismatch reason, leave `payment_transactions` non-paid (`orderId: null`), and create zero orders (live-verified).
5. **Single Transactional Order Finalization (`finalizePaidTransactionTx`)**:
   - Both `handleIncomingWebhook()` and `GET /api/payments/verify/:reference` invoke `finalizePaidTransactionTx(tx, storeId, reference)`, which locks `payment_transactions` with `SELECT ... FOR UPDATE`, creates `orders` and `order_items` exactly once, decrements stock with `stock >= qty` checks, atomically increments coupon `used_count` where `used_count < max_uses`, writes immutable ledger entries, and enqueues Firestore sync outbox events.
   - Live-verified across 5 simultaneous identical webhook deliveries + 6th replay without any browser `/verify` callback: exactly 1 order, 1 stock deduction (`5 -> 4`), and 1 `PAYMENT_CAPTURED` ledger entry.
6. **Immutable Financial Ledger & Refunds**:
   - `PAYMENT_CAPTURED` entries record `grossAmount`, `loomaCommissionAmount`, `providerFeeAmount`, `vendorPayableAmount`, `settlementStatus` (`PENDING` until provider settlement confirmation — never fabricated), and `reconciliationStatus` (`UNRECONCILED`), guarded by `UNIQUE (store_id, idempotency_key)` and `trg_financial_ledger_immutable` (live-verified to block `UPDATE` and `DELETE`).
   - `POST /api/payments/refund` is restricted to `Owner` role and writes a matching `REFUND_ISSUED` ledger entry (`NOT_APPLICABLE` / `UNRECONCILED`) backed by the `(store_id, transaction_id)` composite FK.
   - `GET /api/payments/ledger` is strictly scoped to `req.storeId` (live-verified: Store A sees 1 entry, Store B sees 0).

---

## Deliverable D: Business Profile Ownership & Access Control Report

1. **Authoritative Ownership Chain**:
   - `Firebase Auth UID` → Firestore `/businessProfiles/{bpId}` (`status === 'ACTIVE'`) → Firestore `/businessMemberships/{bpId}_{uid}` (`status === 'ACTIVE'`, `role`) → Looma Edge Worker `verifyBusinessMembershipServer()` → Commerce PostgreSQL `stores.business_profile_id` (`UNIQUE`) & `sessions.(store_id, business_profile_id)`.
2. **Closed Merchant Auth & Team Bypasses**:
   - `routes/auth.ts`: Direct `/api/auth/firebase` and `/api/auth/google/callback` reject merchant logins for Business-Profile-linked stores, enforcing Looma SSO (`POST /api/sso/exchange`) backed by live Firestore membership checks. Google OAuth state is HMAC-signed with an `HttpOnly` nonce cookie, 10-minute TTL, `verified_email === true`, `isAdminSession: true`, and relative-only `returnUrl`.
   - `routes/store.ts`: Local `/api/team/invite` and `/api/team/accept` are blocked (`403`) for Business-Profile-linked stores so team membership cannot bypass Looma Business Memberships (live-verified in both `sso.test.ts` and `security-remediation.pg.test.ts`).
3. **Per-Request Authorization & Role Enforcement**:
   - `middleware/requireAdmin.ts`: Removed the legacy `BUSINESS_OWNER` fallback that granted Owner rights without an active `team_members` row; enforces `req.store.businessProfileId === session.businessProfileId` on every merchant request; restricts refunds (`/payments/refund`) strictly to `Owner`.
   - `routes/marketplace.ts`: Replaced `ownerFirebaseUid`-only checks with `isStoreManagedByUser()` so delegated active `team_members` roles work consistently.
4. **Immediate Session Revocation**:
   - `DELETE /api/team/:id` in `routes/store.ts` and `POST /api/internal/sessions/revoke` immediately delete active `sessionsTable` records for `(storeId, userId)` (live-verified: revoked Viewer immediately receives `401` on `/api/auth/me`).
5. **Firestore Security Rules Hardening**:
   - `/firestore.rules` makes `businessProfiles.{commerceStoreId, commerceStoreSlug}` and `marketplace{Stores,Products}.{businessProfileId, externalStoreId}` immutable from client SDKs, restricts non-member `businessProfiles/{bpId}/notifications` writes to social types only, and adds `!exists()`/`exists()` guards on like/follower counters.
   - `/commerce/firestore.rules` locks `/mail/{mailId}` to `allow read, write: if false;` (Admin SDK only).

---

## Deliverable E: Automated Security Test Report

### 1. Executed Commands & Exact Output Summary

| Command Executed | Exit Code | Pass | Fail | Skipped / Blocked | Coverage |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `npm run test` (Root Looma + Security Remediation suite) | `0` | **173** | **0** | **0** | All 160 pre-existing Looma/Worker/proxy/routing tests **PLUS 13 security remediation suites** in `/src/securityRemediation.test.ts` (Stripe/Paystack/Flutterwave webhook crypto, replay & account checks, strict payment verification matrix, ledger arithmetic, OAuth XSS & open-redirect sanitization, server-side shipping calculation, `credentialVault`, Meta/DHL/TikTok webhooks, SVG/magic-byte upload blocking, SSRF redirect blocking, `server.ts` path traversal confinement, and static/SQL/Firestore-rule invariants). |
| `npx tsx --test commerce/.../{sso,audit-regression,cookieConfig,notifications}.test.ts` | `0` | **8** | **0** | **0** | Full Commerce SSO lifecycle (issue-code, exchange, cookie + header auth, logout, revoke, BP-linked `/api/team/invite` `403`, rate limit), unsigned DHL webhook `401` regression, cookie flags, and notifications. |
| `REQUIRE_PG_SECURITY_TESTS=1 npx tsx --test commerce/artifacts/api-server/src/routes/security-remediation.pg.test.ts` *(against Live Neon PostgreSQL 18.7)* | `0` | **6** *(5/5 subtests)* | **0** | **0** | End-to-end HTTP + PostgreSQL verification across isolated ephemeral schema `pgsec_test_<hex>` cloned from `public` + `0001_security_tenant_integrity.sql` (all 30 scenarios executed & passed; schema cleanly dropped on teardown). |
| `tsc -p commerce/artifacts/api-server/tsconfig.json --noEmit` & `npm run build:commerce-api` | `0` | **PASS** | **0** | **0** | Zero real TypeScript errors; Commerce Worker bundle (`commerce/artifacts/api-server/dist-worker/worker.mjs`) built cleanly (343ms). |
| `npm run lint` (`tsc --noEmit`) & `npm run build` | `0` | **PASS** | **0** | **0** | Root TypeScript typecheck and Vite production bundle completed with zero errors. |

### 2. 30-Scenario Security Matrix Coverage (All Verified)

| Scenarios | Category | Unit / Direct Node Test (`src/securityRemediation.test.ts`) | Live Neon PostgreSQL 18.7 Verification (`security-remediation.pg.test.ts`) |
| :--- | :--- | :---: | :---: |
| **1–6** | Tenant & Business Profile Isolation (Store A vs B admin `403`, cross-store product PUT `404`, unknown `X-Store-Id` `404`, public browse `200` vs unauth write `401`, Viewer RBAC `200`/`403`, BP-linked `/team/invite` `403`, immediate BP member revocation `401`) | **PASS** | **PASS** (Subtest 1) |
| **7–14** | Payment Isolation & Verification (Store D no gateway `503` + zero advertised providers, Store C DISCONNECTED gateway `503` even with `STRIPE_SECRET_KEY` set, Store B secret on Store A webhook `401`, mismatched Stripe Connect account `403`, unpaid Stripe `complete` session creates 0 orders, underpaid webhook marked `REJECTED` with 0 orders) | **PASS** | **PASS** (Subtest 2) |
| **15–19** | Webhook Reliability (5 simultaneous identical paid webhooks + 6th replay without browser `/verify` -> 1 webhook row, 1 order, 1 stock deduction `5 -> 4`, 1 `PAYMENT_CAPTURED` ledger entry, Store A vs B ledger isolation `1` vs `0`) | **PASS** | **PASS** (Subtest 3) |
| **20–23** | Checkout & DB Integrity (`trg_financial_ledger_immutable` blocks `UPDATE` and `DELETE`, `CHECK (stock >= 0)` rejects `-1`, 5 concurrent single-use coupon redemptions yield exact 1 winner, composite tenant FKs reject cross-tenant `order_items` & `sessions`) | **PASS** | **PASS** (Subtest 4) |
| **24–30** | Application Security (Firestore `/mail` locked, SVG upload & sandbox CSP, OAuth state/XSS/open redirect, SSRF redirect blocking, path traversal, unauthenticated Meta/DHL/TikTok webhooks all `401`) | **PASS** | **PASS** (Subtest 5 + Firestore rules deploy gate) |

---

## Deliverable F: Live Deployment & Operational Readiness Report

### Final Verdict: **DEPLOYED LIVE & SMOKE-VERIFIED**

All 12 Critical, 9 High, and 2 Medium code/database/rules findings have been remediated, verified against **Live Neon PostgreSQL 18.7** (`0001_security_tenant_integrity.sql` applied & validated idempotently on `public`, **173/173** root tests, **8/8** Commerce tests, **6/6** live PG security subtests covering all 30 scenarios), and **deployed live** to Firebase and Cloudflare Workers:

### Live Deployed Targets & Post-Deploy Smoke Verification
| Target | Live Endpoint / Database | Deployed Version / Status | Post-Deploy Smoke Result |
| :--- | :--- | :--- | :--- |
| **Root Firestore Rules (`/firestore.rules`)** | `gen-lang-client-0152852248` / `ai-studio-82404cfa-89f7-49b0-ab36-ea32adf1e5cc` | Deployed via `fax.DeployRules` (`npx eslint firestore.rules`: 0 errors) | Active |
| **Neon PostgreSQL (`looma-commerce-pg`)** | `neondb` (`public` schema, PostgreSQL 18.7) | `0001_security_tenant_integrity.sql` applied & validated (`12/12` constraints `convalidated = true`) | `0` leftover test schemas; 100% production rows preserved |
| **`looma-commerce-api` Worker** | `https://looma-commerce-api.prigidcollection.workers.dev` | `0e46ac4e-aa3b-4462-a578-b5b571a443f1` | `/api/health` -> `200`; unknown `X-Store-Id` -> `404`; unsigned Meta & DHL webhooks -> `401` |
| **`looma` Worker** | `https://looma.prigidcollection.workers.dev` | `96e12590-8541-4e1e-83b5-26206ee6769f` | `GET /` -> `200` |
| **`looma-admin` Worker** | `https://looma-admin.prigidcollection.workers.dev` | `fe122f50-23f5-4368-90a1-329c4b21d9ed` | `GET /` -> `200` |
| **`looma-landing` Worker** | `https://looma-landing.prigidcollection.workers.dev` | `6b8eb928-18ad-41d7-bc13-2ca69b7a7045` | `GET /` -> `200` |

### Remaining Operator-Only Actions
1. **Rotate Credentials Shared in Chat (Immediate Hygiene)**: Rotate the **Cloudflare API token** and **Neon PostgreSQL `neondb_owner` password** shared in chat, and update Cloudflare Hyperdrive (`looma-commerce-pg`) with the rotated connection string.
2. **Configure Remaining Webhook Secrets**: Set `DHL_WEBHOOK_SECRET` and `TIKTOK_WEBHOOK_SECRET` on `looma-commerce-api` (both endpoints now fail closed `401` until set).
3. **Update Vendor Webhook Endpoint URLs**: Point vendor Stripe / Paystack / Flutterwave webhooks to `https://looma-commerce-api.prigidcollection.workers.dev/api/payments/webhooks/<provider>/<storeId>` with each store's signing secret stored in `payment_provider_connections.encrypted_webhook_secret`.
4. **Commerce Firebase Project Rules (`F-06`)**: If Commerce uses a separate Firebase project for `/commerce/firestore.rules`, deploy `/commerce/firestore.rules` to that project as well so `/mail/{mailId}` enforces `allow read, write: if false;`.
5. **Optional Cleanup (`F-21d`)**: Remove legacy `/artifacts/luxe-boutique-admin/`, checked-in `db.json` files, and stray `/commerce/patch_*.cjs` scripts once approved.

---

# Part III — Post-Deployment Source Re-Audit & Additional Remediations (`R-01`–`R-06`)

**Re-Audit Scope**: Full route-by-route sweep across `/commerce/artifacts/api-server/src/routes/*`, `/commerce/artifacts/api-server/src/app.ts`, `/src/worker.ts`, and dependency audit (`bun audit --audit-level=high`) following the initial live deployment.

## 1. Newly Identified & Remediated Findings (`R-01`–`R-06`)

| ID | Severity | Exact File(s) | Root Cause Identified | Remediation Applied | Verification | Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: |
| **R-01** | **High** | `/commerce/artifacts/api-server/src/routes/meta-business.ts` | `GET /api/channels/meta/callback` interpolated raw `req.query.error_description` / `req.query.error` into `<div class="err-box">${errorMsg}</div>` and `<script>` via raw `JSON.stringify`, used wildcard `postMessage(..., '*')`, and compared OAuth state HMACs with `!==`. | Imported `escapeHtml`, `safeInlineJson`, and `timingSafeEqual`; escaped HTML and inline script payloads; computed exact validated `targetOrigin` via `resolveSafeTargetOrigin(req, stateResult.redirectUri)`; added `X-Content-Type-Options: nosniff` and constant-time state verification. | `src/securityRemediation.test.ts` (Suite 14 PASS) | **FIXED** |
| **R-02** | **High** | `/commerce/artifacts/api-server/src/routes/store.ts` | Legacy `POST /api/orders` bypassed `PaymentService`, calling legacy `verifyPaystackReference()` / `paystackRequest()` (reading `app_settings` / `provider_plugins`) and a duplicate `finalizePaidTransaction()` that skipped `SELECT ... FOR UPDATE`, currency/settlement/account checks, and immutable `financial_ledger_entries` recording. | Removed legacy `paystackSecret`, `paystackRequest`, `verifyPaystackReference`, and duplicate transaction logic; routed `POST /api/orders` strictly through `paymentService.verifyCheckout()` + `paymentService.finalizePaidTransaction()` and delegated exported `finalizePaidTransaction()` to `paymentService.finalizePaidTransaction()`. | `audit-regression.test.ts` (PASS) + `src/securityRemediation.test.ts` (PASS) | **FIXED** |
| **R-03** | **High** | `/commerce/artifacts/api-server/src/routes/ecommerce.ts` | Unauthenticated `POST /api/coupons/redeem` incremented `coupons.used_count` prior to any payment, allowing anonymous attackers to exhaust `maxUses` on every store coupon (coupon DoS). | Converted `POST /api/coupons/redeem` to validate-only (`redeemedOnPayment: true`), leaving authoritative atomic `used_count` increments strictly inside paid order finalization (`PaymentService.finalizePaidTransactionTx`). | `src/securityRemediation.test.ts` (Suite 14 PASS) | **FIXED** |
| **R-04** | **Medium-High** | `/commerce/artifacts/api-server/src/routes/pinterest.ts`, `klaviyo.ts`, `ga4.ts` | Stored `pinterest_app_secret`, `klaviyo_private_key`, and `ga4_api_secret` in plaintext inside `app_settings`; `pinterest.ts` and `klaviyo.ts` also omitted explicit `id: randomUUID()` on `appSettingsTable` insert. | Encrypted all three secrets via `encryptCredential()` (guarded by `isEncryptedCredential()`) from `credentialVault.ts`, and added explicit `id: randomUUID()` on `appSettingsTable` inserts in `pinterest.ts` and `klaviyo.ts`. | `src/securityRemediation.test.ts` (Suite 14 PASS) | **FIXED** |
| **R-05** | **Medium** | `/commerce/artifacts/api-server/src/routes/ecommerce.ts` | `cartPricing()` and `POST /api/cart` used `stock > 0 ? stock : 999`, treating sold-out (`stock === 0`) inventory-tracked products as having `999` units in stock. | Replaced fallback with `Math.max(0, Number(product.stock ?? 0))` (and `Math.max(0, selectedVariant.stock)` for variants) while preserving unlimited checkout for products where `trackQuantity === false`. | `src/securityRemediation.test.ts` (Suite 14 PASS) | **FIXED** |
| **R-06** | **Medium / Low** | `/commerce/artifacts/api-server/src/routes/geolocation.ts`, `facebook.ts` | (a) `getGoogleMapsApiKey()` queried `app_settings` without a `storeId` filter when `storeId` was undefined (and included `"global"` fallback), risking cross-tenant key lookup. (b) `GET /facebook/reviews-feed.csv` emitted raw user review/author text into CSV cells without neutralizing leading spreadsheet formula characters (`=`, `+`, `-`, `@`, `\t`, `\r`). | (a) Returned early when `storeId` is missing, strictly scoped lookup with `eq(appSettingsTable.storeId, storeId)`, and decrypted vault-encrypted keys via `decryptCredential()`. (b) Added `sanitizeCsvCell()` prefixing leading `^[=+\-@\t\r]` with `'` before CSV quoting. | `src/securityRemediation.test.ts` (Suite 14 PASS) | **FIXED** |

## 2. Dependency Audit Note (`bun audit --audit-level=high`)
- **1 Transitive Advisory Observed (`Needs Follow-Up` / Non-Exploitable in Browser/Worker Runtime)**: `@grpc/grpc-js@1.9.16` (pulled transitively via `firebase > @firebase/firestore-compat > @firebase/firestore > @grpc/grpc-js`, fixed in `>=1.13.6` / newer `firebase` SDK releases). The browser SPA and Cloudflare Worker communicate with Firestore over HTTPS/fetch rather than native Node gRPC transport; upgrading the root `firebase` SDK package during a scheduled dependency bump will clear this transitive advisory.

## 3. Re-Audit Verification Results
- `npm run test`: **174 / 174 PASSED** (`0` failed, `0` skipped — includes new Suite 14 verifying `R-01`–`R-06`).
- Commerce test suites (`sso.test.ts`, `audit-regression.test.ts`, `cookieConfig.test.ts`, `notifications.test.ts`): **8 / 8 PASSED** (`0` failed, `0` skipped).
- `npm run build:commerce-api`: **PASSED** (`commerce/artifacts/api-server/dist-worker/worker.mjs` built cleanly in `335ms`).
- **Deployment Note**: Fixes `R-01`–`R-06` are verified locally in source and ready to push live to `looma-commerce-api` on the next deployment pass.



