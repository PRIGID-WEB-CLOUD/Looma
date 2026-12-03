# Security Summary

**Reviewed Files**: 36
**Issues Resolved**: 17

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Reflected Script Injection & Wildcard Origin in Meta OAuth Popup | `commerce/artifacts/api-server/src/routes/meta-business.ts` | 132, 791–866, 994–1071 | The Meta Business OAuth callback wrote raw error query text straight into HTML and an inline script block, sent popup messages with wildcard `'*'` origin, and compared OAuth state signatures with `!==`. | High | Fixed | Escaped all error messages with `escapeHtml` and `safeInlineJson`, locked `postMessage` to the exact validated target origin (`resolveSafeTargetOrigin`), added `X-Content-Type-Options: nosniff`, and switched state signature checks to `timingSafeEqual`. |
| Legacy Order Route Bypassing Payment Verification & Ledger | `commerce/artifacts/api-server/src/routes/store.ts` | 664–973 | `POST /api/orders` verified Paystack directly using legacy settings/plugin keys and finalized orders with duplicate logic that skipped currency/account checks, row locking, and immutable financial ledger entries. | High | Fixed | Removed legacy Paystack helpers and duplicate finalizer; routed `POST /api/orders` and `finalizePaidTransaction` strictly through `paymentService.verifyCheckout()` and `paymentService.finalizePaidTransaction()`. |
| Unauthenticated Coupon Exhaustion | `commerce/artifacts/api-server/src/routes/ecommerce.ts` | 423–439 | `POST /api/coupons/redeem` incremented a coupon's `usedCount` immediately without any payment, letting an anonymous caller exhaust every limited-use coupon in a store. | High | Fixed | Changed `POST /api/coupons/redeem` to validate-only (`redeemedOnPayment: true`); authoritative coupon usage counts now increment atomically only when a paid order finalizes. |
| Plaintext Third-Party Secrets in Settings | `commerce/artifacts/api-server/src/routes/pinterest.ts`, `klaviyo.ts`, `ga4.ts` | 45–58, 45–58, 64–67 | Pinterest app secrets, Klaviyo private keys, and GA4 API secrets were saved in plaintext in `app_settings`, and Pinterest/Klaviyo inserts omitted an explicit UUID primary key. | Medium | Fixed | Encrypted all three credentials with `encryptCredential()` (guarded by `isEncryptedCredential()`) before database storage and added explicit `randomUUID()` IDs on inserts. |
| Sold-Out Inventory Treated as 999 Units Available | `commerce/artifacts/api-server/src/routes/ecommerce.ts` | 112, 273 | When an inventory-tracked product had `stock === 0`, the cart check substituted `999` units available, allowing buyers to add out-of-stock items to cart. | Medium | Fixed | Replaced the `999` fallback with `Math.max(0, Number(product.stock ?? 0))` (and `Math.max(0, selectedVariant.stock)` for variants) while keeping untracked items unlimited. |
| Unscoped Maps Key Lookup & Spreadsheet Formula Injection in Reviews CSV | `commerce/artifacts/api-server/src/routes/geolocation.ts`, `facebook.ts` | 19–30, 123–130 | Missing `storeId` caused geolocation lookups to query across all stores' settings, and the public reviews CSV exported raw customer text starting with `=`, `+`, `-`, or `@` without escaping. | Medium | Fixed | Required an explicit `storeId` on `app_settings` lookup (`eq(appSettingsTable.storeId, storeId)`) with vault decryption, and added `sanitizeCsvCell()` to neutralize leading formula characters in CSV exports. |
| Plaintext Shared Secret in Config | `wrangler.jsonc`, `wrangler.admin.jsonc` | 35–37, 27–29 | `COMMERCE_INTERNAL_SSO_SECRET` was stored in plaintext inside checked-in Wrangler `vars`. | High | Fixed | Removed `COMMERCE_INTERNAL_SSO_SECRET` from `wrangler.jsonc` and `wrangler.admin.jsonc`, and documented secret storage plus rotation in `DEPLOYMENT.md`. |
| Unauthenticated Admin Statistics Route | `commerce/artifacts/api-server/src/routes/admin-stats.ts` | 16 | `GET /api/admin/stats` returned tenant orders, revenue, product counts, and customer totals without `requireAdmin`. | High | Fixed | Added `requireAdmin` middleware to `GET /api/admin/stats` so only verified merchant team sessions for the active tenant can read stats. |
| Broken & Permissive `teamRole` Enforcement | `commerce/artifacts/api-server/src/middleware/requireAdmin.ts` | 75–227, 252 | `resolveTeamRole` always returned `"Owner"` for all `ADMIN` users regardless of `team_members` status or role, and `Editor` was blocked from `/posts`, `/products`, `/categories`, and `/newsletter`. | High | Fixed | Resolved actual `team_members` role & `"active"` status, failed closed when `ADMIN`/`SUPER_ADMIN` lacks active team membership, blocked non-Owner access to `/apikeys` and `/settings/google-config`, and enforced Viewer read-only and Editor scoped write rules. |
| Privilege Escalation via Bulk User Update | `commerce/artifacts/api-server/src/routes/store.ts` | 1291–1309 | `PUT /api/users/bulk` accepted arbitrary role values (including `ADMIN`/`PLATFORM_ADMIN`) when updating user rows. | High | Fixed | Restricted `PUT /api/users/bulk` strictly to `"CUSTOMER"` role updates on existing `"CUSTOMER"` accounts (`403` otherwise) and added strict role/status validation on `/team/invite` and `/team/:id`. |
| Session Cookie Not Cleared or Revoked on Non-Cookie Clients & Team Removal | `commerce/artifacts/api-server/src/routes/auth.ts`, `commerce/artifacts/api-server/src/routes/store.ts`, `commerce/artifacts/luxe-boutique-admin/src/contexts/AuthContext.tsx` | 87–103, 1556–1560, 16–47 | `clearSession` only checked cookies, `PUT /team/:id` did not revoke sessions when disabling staff, and client tokens were persisted in `localStorage`. | Medium | Fixed | Unified token extraction across cookies and headers, revoked active sessions immediately on team disable/delete, and replaced `localStorage` tokens with `sessionStorage` + HTTP-only cookies. |
| Invite Token Exposure to Non-Owner Staff | `commerce/artifacts/api-server/src/routes/store.ts` | 1413–1456 | `GET /api/team` returned `inviteToken` and `inviteLink` to non-Owner staff. | Medium | Fixed | Redacted `inviteToken` and omitted `inviteLink` unless `req.commerceAuth?.role === "Owner"`. |
| Missing Tenant Binding & Cross-Tenant Fallback on Neutral API Host | `commerce/artifacts/api-server/src/middleware/tenantContext.ts` | 78–99, 175–245 | `/api/users` and `/api/customers` lacked seller admin tenant enforcement, and `/api/auth/logout` or neutral-host seller calls failed tenant resolution. | Medium | Fixed | Enforced `TENANT_SESSION_MISMATCH` (`403`) on `/api/users` and `/api/customers`, allowed logout cleanup without store resolution, and resolved neutral-host admin requests via verified session binding. |
| Unbounded SSO Exchange Endpoint | `commerce/artifacts/api-server/src/routes/sso.ts` | 37–54, 406–410 | `POST /api/auth/looma/exchange` had no per-IP rate limiting against code guessing. | Medium | Fixed | Added `isSsoExchangeRateLimited` (20 attempts per 60s per IP with DB + in-memory fallback) returning HTTP `429`. |
| Broken Relative Redirects & Infinite Navigation Loops | `src/utils/commerceProxyLogic.ts`, `src/worker.ts`, `commerce/artifacts/luxe-boutique-admin/src/lib/loomaUrl.ts`, `commerce/artifacts/api-server/src/app.ts` | 106–128, 1938–2046, 1–99, 20–55, 200–221 | `/api/commerce/sso/authorize` fell back to relative `/seller/sso?code=...`, and Commerce Seller Portal linked to `/profile` and `/marketplace` on the wrong host. | Medium | Fixed | Added fail-closed absolute URL validation (`503` if misconfigured), created `loomaUrl.ts`, and injected `<meta name="looma-app-url">` cleanly. |
| Missing `/api/posts` Proxy Allowlist Entry | `src/utils/commerceProxyLogic.ts` | 41 | Seller Portal requests to `/api/posts` through the Looma Worker returned `404`. | Low | Fixed | Added `'/api/posts'` to `COMMERCE_SELLER_API_PREFIXES` after verifying zero collision with Looma routes. |
| Overly Permissive Client UI Navigation | `commerce/artifacts/luxe-boutique-admin/src/components/AdminGuard.tsx`, `commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminLayout.tsx` | 8–32, 75–380 | `AdminGuard` did not verify active `teamRole`, and `AdminLayout` displayed Owner/Admin tabs to `Editor`/`Viewer` staff before auth resolved. | Low | Fixed | Required `teamRole` in `AdminGuard`, role-filtered `AdminLayout` navigation links, and gated dashboard streams on authenticated sessions. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Per-Store Payment Isolation & Immutable Ledger | `commerce/artifacts/api-server/src/services/payments/PaymentService.ts`, `commerce/lib/db/drizzle/0001_security_tenant_integrity.sql` | Uses only each store's active encrypted gateway connection (no platform fallback), locks transactions with `FOR UPDATE`, verifies amount/currency/account invariants, and appends to an immutable `financial_ledger_entries` table enforced by PostgreSQL triggers and composite tenant foreign keys. |
| One-Time SSO Code Issuance & Exchange | `commerce/artifacts/api-server/src/routes/sso.ts` | Uses timing-safe SHA-256 verification on `X-Looma-Internal-Secret`, stores SHA-256 code hashes with a 60-second TTL, atomically consumes codes once inside a DB transaction, and rejects privilege escalation. |
| Business Profile Membership Authority | `src/worker.ts` | Verifies Firebase ID token and reads `businessProfiles` + `businessMemberships` directly from Firestore with the caller's verified identity before issuing SSO codes or revoking sessions. |
| Tenant Header Anti-Spoofing | `src/utils/commerceProxyLogic.ts`, `src/worker.ts` | Strips incoming `x-looma-*` and `x-store-id` headers plus `?storeId=` query parameters on `/api/commerce/admin/*` and Seller API proxies. |
| Dependency Advisory Follow-Up | `package.json` | A single transitive advisory in `@grpc/grpc-js@1.9.16` (via `firebase`) was observed during `bun audit`; browser and Worker clients communicate over HTTPS rather than native gRPC, and upgrading the `firebase` SDK on a scheduled maintenance pass will clear it. |

## PoC Verification

### Meta Business OAuth Callback Script Injection & Wildcard Origin Blocked
#### Summary
| Field | Value |
|---|---|
| Issue Type | Reflected Script Injection & Overbroad Cross-Window Messaging |
| Impact | High |
| Affected File | `commerce/artifacts/api-server/src/routes/meta-business.ts:736-1071` |
| Test Scenario | Attacker sends a merchant to `GET /api/channels/meta/callback?error=<img src=x onerror=alert(1)></script><script>alert(2)</script>` or opens the popup from an untrusted origin. |

#### How It Was Fixed
Escaped all rendered error strings with `escapeHtml()`, serialized inline script objects with `safeInlineJson()`, restricted `window.opener.postMessage` to the exact validated `targetOrigin`, added `X-Content-Type-Options: nosniff`, and switched OAuth state HMAC checks to `timingSafeEqual()`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Crafted `error` query parameter arrives at `GET /channels/meta/callback` (`meta-business.ts:996`) | Passed into `renderOAuthErrorHtml(error, fallbackOrigin)` with `X-Content-Type-Options: nosniff` |
| 2 | `renderOAuthErrorHtml` encodes `<div class="err-box">${escapeHtml(errorMsg)}</div>` and `safeInlineJson(...)` (`meta-business.ts:803-868`) | HTML tags and `</script>` sequences are rendered strictly as harmless text/Unicode escapes |
| 3 | `window.opener.postMessage(payload, targetOrigin)` executes with validated origin instead of `'*'` | Untrusted opener windows cannot intercept OAuth status messages; verified by `src/securityRemediation.test.ts` |

#### Conclusion
**Fix Verified** - Crafted OAuth callback errors cannot execute scripts in the merchant's browser or leak popup events to arbitrary origins.

---

### Legacy Order Endpoint Routed Through Unified Payment Verification & Ledger
#### Summary
| Field | Value |
|---|---|
| Issue Type | Payment Verification & Ledger Bypass |
| Impact | High |
| Affected File | `commerce/artifacts/api-server/src/routes/store.ts:768-978` |
| Test Scenario | Client submits a payment reference to `POST /api/orders` after redirect, or triggers `finalizePaidTransaction` with mismatched amount/currency or concurrent replays. |

#### How It Was Fixed
Removed the legacy Paystack verification path and duplicate order creation code in `store.ts`, delegating both `POST /api/orders` and `finalizePaidTransaction` directly to `paymentService.verifyCheckout()` and `paymentService.finalizePaidTransaction()`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request hits `POST /api/orders` (`store.ts:995`) | Validates `paystackRef` presence (else HTTP `402`) and invokes `paymentService.verifyCheckout({ storeId, reference })` |
| 2 | `paymentService.verifyCheckout` checks encrypted store connection, settlement amount, currency, and provider account | Mismatched or unpaid references fail closed with HTTP `400`/`402` |
| 3 | Verified transaction calls `paymentService.finalizePaidTransaction(storeId, reference)` | Row-locked transaction creates the order once, deducts stock, and writes an immutable `PAYMENT_CAPTURED` ledger entry (`audit-regression.test.ts` + `src/securityRemediation.test.ts` PASS) |

#### Conclusion
**Fix Verified** - Legacy order submission now enforces identical gateway verification, concurrency locking, and accounting ledger guarantees as `/api/payments/verify/:reference`.

---

### Unauthenticated Coupon Exhaustion & Zero-Stock Bypass Blocked
#### Summary
| Field | Value |
|---|---|
| Issue Type | Resource Exhaustion & Inventory Validation Bypass |
| Impact | High |
| Affected File | `commerce/artifacts/api-server/src/routes/ecommerce.ts:112, 273, 421-433` |
| Test Scenario | Anonymous script repeatedly calls `POST /api/coupons/redeem` on a single-use coupon, or adds a tracked product with `stock === 0` to cart via `POST /api/cart`. |

#### How It Was Fixed
Made `POST /api/coupons/redeem` validate-only so `usedCount` only increments atomically during verified paid checkout, and replaced the `stock > 0 ? stock : 999` fallback with `Math.max(0, Number(product.stock ?? 0))`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Anonymous caller sends `POST /api/coupons/redeem` (`ecommerce.ts:423`) | Validates cart eligibility and returns `{ ok: true, code, discount, redeemedOnPayment: true }` with zero database write to `usedCount` |
| 2 | Caller posts `POST /api/cart` for a tracked product with `stock: 0` (`ecommerce.ts:271-289`) | `effectiveStock` evaluates to `0` (not `999`), rejecting the request with HTTP `400` (`Only 0 item(s) available.`) |
| 3 | Paying customer completes verified checkout (`PaymentService.ts:1106`) | Atomic conditional update increments `usedCount` strictly once per paid order |

#### Conclusion
**Fix Verified** - Coupons cannot be exhausted without paying, and sold-out tracked products are blocked at both cart addition and pricing time.

---

### Unauthenticated Admin Stats & Cross-Tenant Bypass Blocked
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Authentication & Tenant Session Mismatch |
| Impact | High |
| Affected File | `commerce/artifacts/api-server/src/routes/admin-stats.ts:16` |
| Test Scenario | `GET /api/admin/stats` sent without a session token, and with a `store-test-1` owner token paired with `X-Store-Id: store-test-2`. |

#### How It Was Fixed
Protected `/admin/stats` with `requireAdmin` and enforced strict session-to-tenant matching inside `tenantContext.ts`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unauthenticated `GET /api/admin/stats` hits `requireAdmin` at `requireAdmin.ts:259` | Missing token rejected with HTTP `401` |
| 2 | Authenticated `store-test-1` owner sends `X-Store-Id: store-test-2` to `tenantResolver` at `tenantContext.ts:161-172` | Store mismatch rejected with HTTP `403 TENANT_SESSION_MISMATCH` |
| 3 | Final result (`sso.test.ts` verified live against Express server) | **Handled Safely** |

#### Conclusion
**Fix Verified** - Neither unauthenticated callers nor authenticated merchants from another tenant can access `/api/admin/stats`.
