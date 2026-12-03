# Looma Pay Implementation in Looma

This document is the complete technical reference—including live codebase implementation examples—for how **Looma Pay** (`loomapay`) is integrated across **Looma Marketplace**, **Looma Seller Studio**, **Looma Commerce API** (`looma-commerce-api`), and the **Looma Cloudflare Worker** (`looma`).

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

### 1.1 Cloudflare Worker Service Binding (`LOOMA_PAY_SERVICE`)
In Cloudflare Workers, calling another `*.workers.dev` Worker on the same Cloudflare account over public `fetch()` can fail at the edge. To route Worker-to-Worker requests directly over RPC:

1. **`wrangler.commerce-api.jsonc`** declares the `LOOMA_PAY_SERVICE` binding and Looma Pay environment variables (secret values redacted):

```jsonc
{
  "name": "looma-commerce-api",
  "main": "commerce/artifacts/api-server/dist-worker/worker.mjs",
  "compatibility_flags": ["nodejs_compat"],
  "services": [
    {
      "binding": "LOOMA_PAY_SERVICE",
      "service": "looma-pay"
    }
  ],
  "vars": {
    "LOOMA_PAY_PROVIDER_NAME": "Looma Pay",
    "LOOMA_PAY_BASE_URL": "https://looma-pay.prigidcollection.workers.dev",
    "LOOMA_PAY_PUBLISHABLE_KEY": "<LOOMA_PAY_PUBLISHABLE_KEY>",
    "LOOMA_PAY_SECRET_KEY": "<LOOMA_PAY_SECRET_KEY>",
    "LOOMA_PAY_OAUTH_CLIENT_ID": "<LOOMA_PAY_OAUTH_CLIENT_ID>"
  }
}
```

2. **`commerce/artifacts/api-server/src/worker.ts`** binds `env.LOOMA_PAY_SERVICE` into `AsyncLocalStorage` on every `fetch` and `scheduled` cron invocation:

```ts
import { runWithLoomaPayService, type WorkerServiceFetcher } from "./lib/loomaPayService";

export default {
  async fetch(
    request: Request,
    env: CommerceWorkerEnv,
    ctx: WorkerExecutionContext
  ): Promise<Response> {
    populateWorkerEnv(env);
    ensureAppListening();

    const { connectionString, isHyperdrive } = resolveDatabaseTarget(env);
    const waitUntil = (promise: Promise<unknown>) => ctx.waitUntil(promise);

    return runWithLoomaPayService(env.LOOMA_PAY_SERVICE, () =>
      runWithR2Bucket(env.R2_BUCKET, () =>
        runWithDbConnection(
          connectionString,
          async () => {
            await ensureBuyerOrderSoftDeleteSchema(connectionString);
            if (connectionString) {
              await ensureCategoryHierarchySchema();
            }
            return handleAsNodeRequest(PORT, request, env, ctx);
          },
          waitUntil,
          { isHyperdrive }
        )
      )
    );
  },
};
```

3. **`commerce/artifacts/api-server/src/lib/loomaPayService.ts`** intercepts requests targeting `*.workers.dev` or `looma-pay.internal` and dispatches them through `LOOMA_PAY_SERVICE.fetch(req)`:

```ts
import { AsyncLocalStorage } from "node:async_hooks";

export interface WorkerServiceFetcher {
  fetch(input: RequestInfo | URL | Request, init?: RequestInit): Promise<Response>;
}

const loomaPayServiceStorage = new AsyncLocalStorage<WorkerServiceFetcher | undefined>();

export function runWithLoomaPayService<T>(
  service: WorkerServiceFetcher | undefined,
  fn: () => Promise<T>
): Promise<T> {
  return loomaPayServiceStorage.run(service, fn);
}

export async function fetchLoomaPay(url: string, init?: RequestInit): Promise<Response> {
  const service = getActiveLoomaPayService();
  if (service) {
    try {
      const parsed = new URL(url);
      if (parsed.hostname.endsWith(".workers.dev") || parsed.hostname === "looma-pay.internal") {
        const headers = new Headers(init?.headers);
        if (!headers.has("X-Forwarded-Host")) {
          headers.set("X-Forwarded-Host", parsed.host);
        }
        if (!headers.has("X-Forwarded-Proto")) {
          headers.set("X-Forwarded-Proto", parsed.protocol.replace(/:$/, "") || "https");
        }
        const req = new Request(url, { ...init, headers });
        return await service.fetch(req);
      }
    } catch {
      // Fall through to standard fetch on invalid URL
    }
  }
  return fetch(url, init);
}
```

### 1.2 Looma Edge Proxy & Order Idempotency (`src/worker.ts`)
Browser traffic hits the main Looma Worker (`/api/commerce/*` for Marketplace checkout and `/api/payments/*` for Seller Studio), which proxies to `looma-commerce-api` over `COMMERCE_SERVICE` and deduplicates repeated `POST /api/commerce/payments/initialize` requests for 5 minutes:

```ts
async function fetchCommerceUpstream(
  env: WorkerEnv,
  url: string,
  init?: RequestInit
): Promise<Response> {
  if (env.COMMERCE_SERVICE) {
    const parsed = new URL(url);
    if (parsed.hostname.endsWith(".workers.dev") || parsed.hostname === "looma-commerce-api.internal") {
      const req = new Request(url, init);
      return (await env.COMMERCE_SERVICE.fetch(
        req as unknown as Parameters<Fetcher["fetch"]>[0]
      )) as unknown as Response;
    }
  }
  return fetch(url, init);
}

// 5-minute idempotency guard inside forwardCommerceRequest()
const rawIdempotencyKey = (cleanReqHeaders.get("x-idempotency-key") || "").trim();
const isOrderMutationPath =
  method === "POST" &&
  rawIdempotencyKey.length >= 6 &&
  (reqPathname === "/api/marketplace/orders/offline" ||
    reqPathname === "/api/commerce/payments/initialize");
const idempotencyScopeKey = isOrderMutationPath
  ? `${authUser?.uid || "anon"}:${reqPathname}:${rawIdempotencyKey}`
  : "";
```

---

## 2. Key Source Files

| Layer | File Path | Responsibility |
| :--- | :--- | :--- |
| **Provider Adapter** | `/commerce/artifacts/api-server/src/services/payments/LoomaPayPaymentProvider.ts` | Implements `IPaymentProvider` for `loomapay`: OAuth 2.0 Connect, token refresh, account lookup, checkout initialization, verification, refunds, webhook parsing, and deauthorization. |
| **Service Binding Helper** | `/commerce/artifacts/api-server/src/lib/loomaPayService.ts` | `AsyncLocalStorage`-backed `fetchLoomaPay()` wrapper routing requests through `LOOMA_PAY_SERVICE` when running inside Cloudflare Workers. |
| **Payment Orchestrator** | `/commerce/artifacts/api-server/src/services/payments/PaymentService.ts` | Provider registry, encrypted credential management, multi-provider checkout config, atomic inventory locking, double-entry financial ledger, refunds, and webhook idempotency. |
| **Webhook & Invariant Security** | `/commerce/artifacts/api-server/src/services/payments/paymentSecurity.ts` | `verifyLoomaPayWebhookSignature`, `validatePaymentVerificationInvariants`, `deriveDeterministicWebhookEventId`, and ledger fee calculations. |
| **Payment HTTP Routes** | `/commerce/artifacts/api-server/src/routes/payments.ts` | Express router mounted at `/api/payments` for Seller Studio, OAuth callbacks, public checkout config, payment init, verification, refunds, and webhooks. |
| **Credential Vault** | `/commerce/artifacts/api-server/src/services/credentialVault.ts` | AES-256-GCM encryption/decryption of stored merchant tokens using `CREDENTIAL_ENCRYPTION_KEY`. |
| **Seller Studio UI** | `/commerce/artifacts/luxe-boutique-admin/src/components/PaymentSettingsManager.tsx` | Merchant UI for 1-click OAuth 2.0, Manual API Keys, toggling active gateways, webhook endpoint copying, and issuing refunds. |
| **Marketplace Client Service** | `/src/services/commerce.ts` | Client helpers `fetchStoreCheckoutConfig`, `submitUpstreamProxyCheckout`, and `verifyUpstreamProxyPayment`. |
| **Marketplace Checkout UI** | `/src/components/MarketplaceCheckoutView.tsx` | Payment method dropdown (`Card & Mobile Money`, `Cash on Delivery`, `Direct Invoice & Wallet`) and active gateway radio selector with Looma Pay branding. |
| **Hardening Utilities** | `/src/utils/paymentHardeningLogic.ts` | Client-side `sessionStorage` pending verification recovery (`savePendingVerification`, `loadPendingVerification`). |

---

## 3. Environment Variables & Secrets

Configured in `wrangler.commerce-api.jsonc` and Cloudflare Worker Secrets on `looma-commerce-api`:

| Variable | Type | Description |
| :--- | :--- | :--- |
| `LOOMA_PAY_PROVIDER_NAME` | Variable | Display name (`"Looma Pay"`). |
| `LOOMA_PAY_BASE_URL` | Variable | Base URL (`"https://looma-pay.prigidcollection.workers.dev"`). Trailing `/business` or `/` is stripped by `resolveLoomaPayBaseUrl()`. |
| `LOOMA_PAY_OAUTH_CLIENT_ID` | Variable | Platform OAuth 2.0 Client ID (`ca_lp_...`) used for 1-click merchant OAuth authorization and token exchange. |
| `LOOMA_PAY_PUBLISHABLE_KEY` | Variable | Default platform publishable key fallback (`lp_pub_...`) when not returned in OAuth token response. |
| `LOOMA_PAY_SECRET_KEY` | Variable / Secret | Platform OAuth client secret (`lp_sec_...`) used **exclusively** for `/oauth/token`, token refresh, and `/oauth/deauthorize`. Never used as an unconnected fallback for store payments. |
| `LOOMA_PAY_WEBHOOK_SECRET` | Secret | Platform webhook signing secret fallback if per-connection `webhookSecret` is unset. |
| `CREDENTIAL_ENCRYPTION_KEY` | Secret | Master secret used by `credentialVault.ts` to derive the 256-bit AES-GCM encryption key. |

---

## 4. Provider Registration & Brand Asset Binding

### 4.1 Provider Registration & Brand URL Resolution (`PaymentService.ts`)
`PaymentService` registers `LoomaPayPaymentProvider` first alongside Stripe, Paystack, and Flutterwave, and resolves Looma Pay's `iconUrl` / `logoUrl` dynamically from connection metadata with an SVG fallback:

```ts
// commerce/artifacts/api-server/src/services/payments/PaymentService.ts
function resolveProviderBrandUrls(
  provider: string,
  metadata?: Record<string, unknown> | null
): { iconUrl: string | null; logoUrl: string | null } {
  if (provider === "loomapay") {
    const meta = (metadata && typeof metadata === "object" ? metadata : {}) as Record<string, any>;
    const acct = (meta.account && typeof meta.account === "object" ? meta.account : {}) as Record<string, any>;
    const base = (process.env.LOOMA_PAY_BASE_URL || "").trim().replace(/\/+$/, "");
    const defaultIcon = base ? `${base}/looma-logo.svg` : null;
    const iconUrl =
      (typeof meta.icon_url === "string" && meta.icon_url.trim()) ||
      (typeof meta.iconUrl === "string" && meta.iconUrl.trim()) ||
      (typeof acct.icon_url === "string" && acct.icon_url.trim()) ||
      (typeof acct.iconUrl === "string" && acct.iconUrl.trim()) ||
      defaultIcon;
    const logoUrl =
      (typeof acct.logo_url === "string" && acct.logo_url.trim()) ||
      (typeof acct.logoUrl === "string" && acct.logoUrl.trim()) ||
      (typeof meta.logo_url === "string" && meta.logo_url.trim()) ||
      (typeof meta.logoUrl === "string" && meta.logoUrl.trim()) ||
      iconUrl;
    return { iconUrl: iconUrl || null, logoUrl: logoUrl || null };
  }
  const logo = PROVIDER_LOGOS[provider] || null;
  return { iconUrl: logo, logoUrl: logo };
}

export class PaymentService {
  private providers = new Map<PaymentProviderType, IPaymentProvider>();

  constructor() {
    this.registerProvider(new LoomaPayPaymentProvider());
    this.registerProvider(new StripePaymentProvider());
    this.registerProvider(new PaystackPaymentProvider());
    this.registerProvider(new FlutterwavePaymentProvider());
  }
}
```

### 4.2 URL Normalization & Capabilities (`LoomaPayPaymentProvider.ts`)

```ts
export function resolveLoomaPayBaseUrl(rawUrl?: string | null): string {
  const candidate = (rawUrl || process.env.LOOMA_PAY_BASE_URL || "").trim();
  if (!candidate) {
    throw Object.assign(new Error("LOOMA_PAY_BASE_URL is not configured."), { statusCode: 503 });
  }
  return candidate.replace(/\/+$/, "").replace(/\/business$/i, "");
}

export function normalizeLoomaPayCheckoutUrl(
  baseUrl: string,
  rawUrl: unknown,
  checkoutPath?: unknown
): string | undefined {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  if (typeof rawUrl === "string" && rawUrl.trim()) {
    try {
      const parsed = new URL(rawUrl.trim(), cleanBase);
      if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1" || parsed.hostname === "0.0.0.0") {
        return `${cleanBase}${parsed.pathname}${parsed.search}${parsed.hash}`;
      }
      return parsed.toString();
    } catch {
      // Fall through to checkoutPath
    }
  }
  if (typeof checkoutPath === "string" && checkoutPath.trim()) {
    const cleanPath = checkoutPath.trim();
    return `${cleanBase}${cleanPath.startsWith("/") ? "" : "/"}${cleanPath}`;
  }
  return undefined;
}
```

---

## 5. Credential Vault & Merchant Request Headers

### 5.1 AES-256-GCM Credential Encryption (`credentialVault.ts`)
All Looma Pay tokens (`accessToken`, `refreshToken`, `publishableKey`, `webhookSecret`) are encrypted before persisting to `payment_provider_connections`:

```ts
// commerce/artifacts/api-server/src/services/credentialVault.ts
const PREFIX = "enc:v1:";

export function encryptCredential(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `${PREFIX}${iv.toString("base64url")}:${cipher.getAuthTag().toString("base64url")}:${ciphertext.toString("base64url")}`;
}

export function decryptCredential(value: string): string {
  if (isEncryptedCredential(value)) {
    const parts = value.split(":");
    const [, , ivText, tagText, ciphertextText] = parts;
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivText, "base64url"));
    decipher.setAuthTag(Buffer.from(tagText, "base64url"));
    return Buffer.concat([
      decipher.update(Buffer.from(ciphertextText, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  }
  return value;
}
```

### 5.2 Building Merchant Headers (`LoomaPayPaymentProvider.ts`)
When calling Looma Pay on behalf of a store, `LoomaPayPaymentProvider` never falls back to global platform keys. It sends the vendor's decrypted `accessToken`, attaches `X-Looma-Secret-Key` when the token is a secret key (`lp_sec_*`), and only attaches `Looma-Account` when authenticating with the platform secret for a non-synthetic `lp_acct_*` merchant ID:

```ts
private buildMerchantHeaders(
  authKey: string,
  accountId?: string | null,
  includeJsonContentType = false
): Record<string, string> {
  const cleanKey = authKey.trim();
  const headers: Record<string, string> = {
    Authorization: `Bearer ${cleanKey}`,
  };
  if (cleanKey.startsWith("lp_sec_")) {
    headers["X-Looma-Secret-Key"] = cleanKey;
  }
  const cleanAccountId = accountId?.trim();
  const isSyntheticAccountId =
    !cleanAccountId ||
    cleanAccountId === "lp_acct_connected" ||
    cleanAccountId.startsWith("acct_manual_") ||
    /^lp_acct_\d{10,15}$/.test(cleanAccountId);
  const platformSecret = this.getOAuthClientSecret();
  if (
    cleanAccountId &&
    !isSyntheticAccountId &&
    cleanAccountId.startsWith("lp_acct_") &&
    cleanKey.startsWith("lp_sec_") &&
    platformSecret &&
    cleanKey === platformSecret
  ) {
    headers["Looma-Account"] = cleanAccountId;
  }
  if (includeJsonContentType) {
    headers["Content-Type"] = "application/json";
  }
  return headers;
}
```

---

## 6. Merchant Onboarding Flows (Seller Studio)

### 6.1 OAuth 2.0 Merchant Connect (1-Click Popup)

#### Step 1: Seller Studio Opens Popup & Listens for `postMessage` (`PaymentSettingsManager.tsx`)

```tsx
// Initiates OAuth inside synchronous click handler to avoid popup blockers
const handleOAuthConnect = async (provider: ProviderItem) => {
  const authWindow = window.open("", "oauth_popup", "width=600,height=700");
  if (!authWindow) {
    setBannerNotice({ type: "error", text: "Popup blocked! Please allow popups for this site." });
    return;
  }

  setConnectingProvider(provider.provider);
  try {
    const returnUrl = window.location.pathname + (window.location.search || "?tab=payments");
    const res = await fetch(`/api/payments/providers/${provider.provider}/connect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        redirectUri: `${window.location.origin}/api/payments/oauth/callback`,
        returnUrl,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.authorizationUrl) {
      throw new Error(data.error || "Could not generate authorization URL.");
    }
    authWindow.location.href = data.authorizationUrl;
  } catch (err: any) {
    authWindow.close();
    setBannerNotice({ type: "error", text: err.message });
    setConnectingProvider(null);
  }
};

// Listener for callback postMessage
useEffect(() => {
  const handleMessage = (event: MessageEvent) => {
    if (event.data?.type === "OAUTH_AUTH_SUCCESS") {
      refetchProviders();
      setConnectingProvider(null);
    } else if (event.data?.type === "OAUTH_AUTH_ERROR") {
      setBannerNotice({ type: "error", text: `Payment connection error: ${decodeURIComponent(event.data.error)}` });
      setConnectingProvider(null);
    }
  };
  window.addEventListener("message", handleMessage);
  return () => window.removeEventListener("message", handleMessage);
}, [refetchProviders]);
```

#### Step 2: Backend Authorization URL & State Creation (`LoomaPayPaymentProvider.ts` & `routes/payments.ts`)

```ts
// LoomaPayPaymentProvider.ts
async getAuthorizationUrl(storeId: string, state: string, redirectUri: string): Promise<string> {
  const clientId = this.getOAuthClientId();
  if (!clientId) {
    throw new Error(
      "Looma Pay OAuth Client ID (LOOMA_PAY_OAUTH_CLIENT_ID) is not configured in server environment variables."
    );
  }
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "account:read payments:write payments:read refunds:write",
    state,
  });
  return `${this.getBaseUrl()}/oauth/authorize?${params.toString()}`;
}
```

#### Step 3: Token Exchange & Account Enrichment (`LoomaPayPaymentProvider.handleOAuthCallback`)

```ts
async handleOAuthCallback(
  storeId: string,
  code: string,
  state: string,
  redirectUri: string
): Promise<OAuthCallbackResult> {
  const clientSecret = this.getOAuthClientSecret();
  const clientId = this.getOAuthClientId();
  const baseUrl = this.getBaseUrl();

  const response = await fetchLoomaPay(`${baseUrl}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "authorization_code",
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
    }),
    signal: AbortSignal.timeout(15_000),
  });

  const data = (await response.json().catch(() => ({}))) as Record<string, any>;
  const merchantId = data.looma_merchant_id || data.account?.id || data.merchant_id || data.looma_business_id;
  if (!response.ok || (!data.connected && !merchantId && !data.access_token)) {
    throw Object.assign(new Error(String(data.error_description || data.error || "OAuth token exchange failed.")), {
      statusCode: 502,
    });
  }

  const resolvedAccountId = String(merchantId || "lp_acct_connected");
  const accessToken = String(data.access_token || merchantId || "");

  // Non-blocking enrichment via GET /api/connect/account for display_name, currency, icon_url, logo_url
  let iconUrl: string | undefined = data.icon_url || data.iconUrl || data.account?.icon_url;
  let logoUrl: string | undefined = data.account?.logo_url || data.logo_url || iconUrl;
  let accountName = data.account?.display_name || data.account?.name || "Looma Pay Merchant";
  let accountEmail = data.account?.email || data.email || undefined;
  let accountCurrency = String(data.account?.default_currency || "USD").toUpperCase();

  try {
    const acctRes = await fetchLoomaPay(`${baseUrl}/api/connect/account`, {
      headers: this.buildMerchantHeaders(accessToken, resolvedAccountId),
      signal: AbortSignal.timeout(10_000),
    });
    if (acctRes.ok) {
      const acctBody = (await acctRes.json().catch(() => ({}))) as Record<string, any>;
      const acct = (acctBody.account || acctBody.data || acctBody) as Record<string, any>;
      if (acct.display_name || acct.name) accountName = String(acct.display_name || acct.name);
      if (acct.email) accountEmail = String(acct.email);
      if (acct.default_currency) accountCurrency = String(acct.default_currency).toUpperCase();
      const enrichedIcon = acctBody.icon_url || acctBody.iconUrl || acct.icon_url || acct.iconUrl;
      if (typeof enrichedIcon === "string" && enrichedIcon.trim()) iconUrl = enrichedIcon.trim();
      const enrichedLogo = acct.logo_url || acct.logoUrl || acctBody.logo_url || acctBody.logoUrl;
      if (typeof enrichedLogo === "string" && enrichedLogo.trim()) logoUrl = enrichedLogo.trim();
    }
  } catch {
    // Non-blocking enrichment
  }

  return {
    accountId: resolvedAccountId,
    accountName,
    accountEmail,
    accountCurrency,
    iconUrl,
    logoUrl,
    livemode: typeof data.livemode === "boolean" ? data.livemode : !accessToken.includes("_test_"),
    accessToken,
    refreshToken: typeof data.refresh_token === "string" ? data.refresh_token : undefined,
    publishableKey: data.publishable_key || process.env.LOOMA_PAY_PUBLISHABLE_KEY?.trim() || undefined,
    webhookSecret: data.webhook_secret || process.env.LOOMA_PAY_WEBHOOK_SECRET?.trim() || undefined,
    scope: typeof data.scope === "string" ? data.scope : "read_write payments:write payments:read refunds:write account:read",
    raw: { ...data, ...(iconUrl ? { icon_url: iconUrl, iconUrl } : {}), ...(logoUrl ? { logo_url: logoUrl, logoUrl } : {}) },
  };
}
```

#### Step 4: Callback HTML Responder (`commerce/artifacts/api-server/src/routes/payments.ts`)

```ts
router.all(["/oauth/callback", "/oauth/callback/", "/oauth/callback/:provider"], async (req, res) => {
  const code = (req.query.code as string) || (req.body?.code as string) || "";
  const state = (req.query.state as string) || (req.body?.state as string) || "";
  // ... validates state in PaymentService.handleOAuthCallback() ...
  const result = await paymentService.handleOAuthCallback({
    code,
    state,
    redirectUri: `${requestOrigin}/api/payments/oauth/callback`,
    ipAddress: getClientIp(req),
    userAgent: req.get("user-agent"),
  });

  // Sends OAUTH_AUTH_SUCCESS to window.opener and closes popup
  return renderCallbackHtml({
    title: "Authentication Successful",
    message: "Authentication successful. Connecting your account...",
    isError: false,
    postMessagePayload: { type: "OAUTH_AUTH_SUCCESS", provider: result.provider },
    targetOrigin: origin,
    redirectUrl: url,
  });
});
```

### 6.2 Manual Direct API Keys Connect

#### Backend Route (`routes/payments.ts`)

```ts
router.post("/providers/:provider/manual-connect", requireAdmin, async (req: TenantRequest, res: Response) => {
  const providerParsed = providerParamSchema.safeParse(req.params.provider);
  const bodyParsed = manualConnectSchema.safeParse(req.body);
  if (!providerParsed.success || !bodyParsed.success) {
    return res.status(400).json({ error: "Validation failed." });
  }

  const storeId = req.storeId!;
  const data = bodyParsed.data;
  const accountId = data.accountId || `acct_manual_${randomUUID().split("-")[0]}`;

  const encryptedAccessToken = encryptCredential(data.accessToken);
  const encryptedRefreshToken = data.refreshToken ? encryptCredential(data.refreshToken) : null;
  const encryptedPublishableKey = data.publishableKey ? encryptCredential(data.publishableKey) : null;
  const encryptedWebhookSecret = data.webhookSecret ? encryptCredential(data.webhookSecret) : null;

  // Upserts connection row, then auto-activates it for storefront checkout
  await paymentService.setActiveProvider({
    storeId,
    providerName: providerParsed.data,
    connectionId,
    userId: req.adminUser?.id,
    ipAddress: getClientIp(req),
    userAgent: req.get("user-agent"),
  });

  return res.json({ success: true, message: `Successfully connected and activated ${providerParsed.data}.` });
});
```

#### Frontend Mutation (`PaymentSettingsManager.tsx`)

```ts
const manualConnectMutation = useMutation({
  mutationFn: async (params: {
    provider: string;
    accessToken: string;
    publishableKey?: string;
    webhookSecret?: string;
    accountId?: string;
    accountName?: string;
  }) => {
    const trimmedSecret = params.accessToken.trim();
    const res = await fetch(`/api/payments/providers/${params.provider}/manual-connect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accessToken: trimmedSecret,
        publishableKey: params.publishableKey?.trim() || undefined,
        webhookSecret: params.webhookSecret?.trim() || undefined,
        accountId: params.accountId?.trim() || undefined,
        accountName: params.accountName?.trim() || undefined,
        livemode: !trimmedSecret.includes("_test_"),
      }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || "Failed to connect API keys.");
    return payload;
  },
});
```

### 6.3 Token Refresh & Disconnect (`LoomaPayPaymentProvider.ts`)

```ts
async refreshCredentials(storeId: string, connection: DecryptedConnection): Promise<OAuthTokens | null> {
  if (!connection.refreshToken) return null;
  const clientSecret = this.getOAuthClientSecret();
  const clientId = this.getOAuthClientId();
  if (!clientSecret) return null;

  const response = await fetchLoomaPay(`${this.getBaseUrl()}/oauth/token`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${clientSecret}`,
      "X-Looma-Secret-Key": clientSecret,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      grant_type: "refresh_token",
      client_id: clientId,
      refresh_token: connection.refreshToken,
    }),
    signal: AbortSignal.timeout(15_000),
  });

  const data = (await response.json().catch(() => ({}))) as Record<string, any>;
  if (!response.ok || !data.access_token) return null;

  return {
    accessToken: String(data.access_token),
    refreshToken: typeof data.refresh_token === "string" ? data.refresh_token : connection.refreshToken,
    publishableKey: typeof data.publishable_key === "string" ? data.publishable_key : connection.publishableKey || undefined,
    scope: typeof data.scope === "string" ? data.scope : connection.scope || undefined,
  };
}

async disconnect(storeId: string, connection: DecryptedConnection): Promise<void> {
  const clientSecret = this.getOAuthClientSecret();
  const clientId = this.getOAuthClientId();
  if (clientSecret && connection.accountId && !connection.accountId.startsWith("acct_manual_")) {
    await fetchLoomaPay(`${this.getBaseUrl()}/oauth/deauthorize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${clientSecret}`,
        "X-Looma-Secret-Key": clientSecret,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...(clientId ? { client_id: clientId } : {}),
        looma_user_id: connection.accountId,
      }),
      signal: AbortSignal.timeout(10_000),
    });
  }
}
```

---

## 7. Storefront Checkout & Payment Lifecycle

### 7.1 Discovering Active Gateways (`checkout-config`)

#### Backend (`PaymentService.getActiveCheckoutConfig`)
Only `CONNECTED`, active rows with non-null encrypted access tokens are returned:

```ts
// commerce/artifacts/api-server/src/services/payments/PaymentService.ts
const activeProviders = [];
for (const key of candidateKeys) {
  const activeRow = activeDbRows.find((r) => r.provider === key);
  const conn = await this.getDecryptedConnection(
    storeId,
    key as PaymentProviderType,
    activeRow ? { connectionId: activeRow.id } : undefined
  );
  if (conn && conn.status === "CONNECTED" && conn.accessToken && (conn.isActive || configuredKeys.includes(key))) {
    const brandUrls = resolveProviderBrandUrls(key, conn.metadata);
    activeProviders.push({
      provider: key,
      name: this.getProvider(key as PaymentProviderType).getDisplayName(),
      publishableKey: conn.publishableKey || null,
      iconUrl: brandUrls.iconUrl,
      logoUrl: brandUrls.logoUrl,
      livemode: conn.livemode,
    });
  }
}
```

#### Marketplace Client Helper (`src/services/commerce.ts`)

```ts
export async function fetchStoreCheckoutConfig(
  storeId: string,
  options?: { storeSlug?: string; businessProfileId?: string; forceRefresh?: boolean }
): Promise<CheckoutPaymentConfig | null> {
  const url = params.querySlug
    ? `/api/commerce/payments/checkout-config?store=${encodeURIComponent(params.querySlug)}`
    : "/api/commerce/payments/checkout-config";
  const headers = await buildAuthHeaders(
    params.headerStoreId ? { "X-Store-Id": params.headerStoreId } : undefined
  );
  const res = await fetch(url, { method: "GET", headers, cache: "no-store" });
  // Maps activeProviders (including iconUrl / logoUrl), activeProvider, currency, and codPolicy
}
```

#### Marketplace Checkout UI (`src/components/MarketplaceCheckoutView.tsx`)

```tsx
{paymentMethod === "card" && activeProviders.length > 0 && (
  <div data-testid="active-payment-gateways-panel" className="rounded-xl border p-2.5 space-y-1.5">
    <div role="radiogroup" aria-label="Select payment processor" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
      {activeProviders.map((prov) => {
        const provSelected = effectiveProvider === prov.provider;
        const provIconSrc = (prov.iconUrl || prov.logoUrl || "").trim();
        return (
          <button
            key={prov.provider}
            type="button"
            role="radio"
            aria-checked={provSelected}
            data-testid={`checkout-provider-${prov.provider}`}
            onClick={() => onSelectedProviderChange(prov.provider)}
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <span className="w-5 h-5 rounded flex items-center justify-center overflow-hidden p-0.5">
                {provIconSrc ? (
                  <img src={provIconSrc} alt={prov.name} className="w-full h-full object-contain" />
                ) : (
                  <CreditCard className="w-3 h-3 text-slate-500" aria-hidden="true" />
                )}
              </span>
              <span className="text-[11px] font-semibold truncate">{prov.name}</span>
            </span>
          </button>
        );
      })}
    </div>
  </div>
)}
```

### 7.2 Payment Initialization

#### Step 1: Client Submission with `X-Idempotency-Key` (`src/services/commerce.ts`)

```ts
const res = await fetch("/api/commerce/payments/initialize", {
  method: "POST",
  headers: await buildAuthHeaders({
    "X-Store-Id": input.storeId,
    ...(cleanIdempotencyKey ? { "X-Idempotency-Key": cleanIdempotencyKey } : {}),
  }),
  body: JSON.stringify({
    customerName: cleanName,
    customerEmail: cleanEmail,
    ...(cleanPhone ? { customerPhone: cleanPhone } : {}),
    ...(input.provider ? { provider: input.provider } : {}), // e.g. "loomapay"
    currency: (input.currency || "USD").toUpperCase(),
    ...(input.couponCode?.trim() ? { couponCode: input.couponCode.trim().toUpperCase() } : {}),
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
```

#### Step 2: Server-Side Price & Coupon Re-Computation (`routes/payments.ts`)

```ts
// routes/payments.ts — POST /initialize
const shippingCents = computeServerShippingCents(Math.round(subtotal * 100), {
  shippingFeeCents: shippingMap["shipping_fee_cents"],
  freeShippingThresholdCents: shippingMap["free_shipping_threshold_cents"],
});
const amount = Math.max(0, Math.round((subtotal + shippingCents / 100 - discount) * 100));
const reference = `LUXE_${Date.now()}_${randomBytes(6).toString("hex").toUpperCase()}`;

const initResult = await paymentService.initializeCheckout({
  storeId,
  provider: parsed.data.provider,
  reference,
  amount,
  baseCurrency,
  currency: (parsed.data.currency || baseCurrency).toUpperCase(),
  customerEmail: parsed.data.customerEmail,
  customerName: parsed.data.customerName,
  customerPhone: resolvedCustomerPhone,
  shippingFeeMinor: shippingCents,
  discountMinor: Math.round(discount * 100),
  checkoutSource: "looma_commerce",
  customerIdentity,
  items,
  shippingAddress: shippingSnapshot,
  billingAddress: billingSnapshot,
  callbackUrl: parsed.data.callbackUrl,
  cancelUrl: parsed.data.cancelUrl,
  metadata,
});

return res.status(201).json({
  status: true,
  iconUrl: initResult.iconUrl,
  logoUrl: initResult.logoUrl,
  data: {
    authorization_url: initResult.authorizationUrl,
    reference,
    provider: initResult.provider,
    providerTransactionId: initResult.providerTransactionId,
    publishableKey: initResult.publishableKey,
    iconUrl: initResult.iconUrl,
    logoUrl: initResult.logoUrl,
    amount,
  },
});
```

#### Step 3: Upstream Looma Pay Session Creation (`LoomaPayPaymentProvider.initializePayment`)

```ts
// LoomaPayPaymentProvider.ts
const convRate = finalCurrency === baseCurrency ? 1.0 : await getExchangeRate(finalCurrency, baseCurrency);
const finalAmount =
  finalCurrency === baseCurrency ? Math.round(params.amount) : Math.max(100, Math.round(params.amount * convRate));

const callbackWithParams = `${params.callbackUrl}${
  params.callbackUrl.includes("?") ? "&" : "?"
}reference=${encodeURIComponent(params.reference)}&provider=loomapay`;

const payload: Record<string, unknown> = {
  amount: finalAmount,
  amountDecimal: (finalAmount / 100).toFixed(2),
  currency: finalCurrency,
  reference: params.reference,
  email: customerEmail,
  customerEmail,
  customerName,
  ...(customerPhone ? { customerPhone } : {}),
  ...(params.shippingAddress ? { shippingAddress: params.shippingAddress } : {}),
  ...(structuredLineItems ? { lineItems: structuredLineItems } : {}),
  ...(shippingMinor !== undefined ? { shippingMinor } : {}),
  ...(discountMinor !== undefined ? { discountMinor } : {}),
  checkoutSource: "looma_commerce",
  skipCustomerForm: true,
  checkoutCustomerFields: [],
  customerIdentity,
  callbackUrl: callbackWithParams,
  cancelUrl: params.cancelUrl || params.callbackUrl,
  description: (storeName ? `${storeName} — ${itemSummary}` : itemSummary).slice(0, 240),
  metadata: { ...(params.metadata || {}), storeId, reference: params.reference, baseCurrency, chargedCurrency: finalCurrency },
};

const response = await fetchLoomaPay(`${baseUrl}/api/payments/initialize`, {
  method: "POST",
  headers: this.buildMerchantHeaders(authKey, connection.accountId, true),
  body: JSON.stringify(payload),
  signal: AbortSignal.timeout(15_000),
});

const body = (await response.json().catch(() => ({}))) as Record<string, any>;
const rawCheckoutUrl = normalizeLoomaPayCheckoutUrl(
  baseUrl,
  body.checkoutUrl || body.checkout_url || body.authorizationUrl || body.authorization_url,
  body.checkoutPath
);
```

### 7.3 Payment Verification, Invariant Checks & Atomic Order Finalization

#### Step 1: Upstream Verification (`LoomaPayPaymentProvider.verifyPayment`)

```ts
// LoomaPayPaymentProvider.ts
const response = await fetchLoomaPay(
  `${baseUrl}/api/payments/verify/${encodeURIComponent(params.reference)}`,
  {
    method: "GET",
    headers: this.buildMerchantHeaders(authKey, connection.accountId),
    signal: AbortSignal.timeout(15_000),
  }
);

const body = (await response.json().catch(() => ({}))) as Record<string, any>;
const data = (body.data && typeof body.data === "object" ? body.data : body) as Record<string, any>;
const rawStatus = String(data.status || "").toLowerCase();
const isPaid =
  (data.verified !== false && rawStatus === "paid") ||
  (data.paid === true && rawStatus !== "failed" && rawStatus !== "refunded");

return {
  success: isPaid,
  reference: String(data.reference || params.reference),
  providerTransactionId: String(data.transactionId || data.paymentIntentId || data.reference || params.reference),
  amount: Number(data.amount ?? data.amountMinor ?? data.amount_minor ?? 0),
  currency: String(data.currency || "USD").toUpperCase(),
  status: isPaid ? "paid" : rawStatus || "failed",
  storeId: data.metadata?.storeId || undefined,
  providerAccountId: connection.accountId || null,
  customerEmail: typeof data.email === "string" ? data.email : undefined,
  paymentMethod: typeof data.paymentMethod === "string" ? data.paymentMethod : "loomapay",
  raw: data,
};
```

#### Step 2: Strict 6-Point Invariant Validation (`paymentSecurity.ts`)

```ts
// commerce/artifacts/api-server/src/services/payments/paymentSecurity.ts
export function validatePaymentVerificationInvariants(
  expected: ExpectedPaymentTransaction,
  actual: ActualProviderVerification
): PaymentInvariantCheckResult {
  const reasons: string[] = [];
  const expectedAmount = expected.expectedSettlementAmount ?? expected.amount;
  const expectedCurrency = (expected.expectedSettlementCurrency || expected.currency || "USD").toUpperCase();
  const actualCurrency = (actual.currency || "").toUpperCase();

  if (!actual.success || actual.status !== "paid") {
    reasons.push(`Provider status is not paid (success=${actual.success}, status=${actual.status}).`);
  }
  if (!actual.reference || actual.reference !== expected.reference) {
    reasons.push(`Reference mismatch (expected=${expected.reference}, actual=${actual.reference || "missing"}).`);
  }
  if (actual.storeId && actual.storeId !== expected.storeId) {
    reasons.push(`Store ID mismatch (expected=${expected.storeId}, actual=${actual.storeId}).`);
  }
  if (expected.providerAccountId && actual.providerAccountId && actual.providerAccountId !== expected.providerAccountId) {
    reasons.push(`Provider account mismatch.`);
  }
  if (!Number.isFinite(actual.amount) || Math.round(actual.amount) !== Math.round(expectedAmount)) {
    reasons.push(`Amount mismatch (expected=${expectedAmount}, actual=${actual.amount}).`);
  }
  if (!actualCurrency || actualCurrency !== expectedCurrency) {
    reasons.push(`Currency mismatch (expected=${expectedCurrency}, actual=${actualCurrency || "missing"}).`);
  }

  return { ok: reasons.length === 0, reasons, expectedAmount, expectedCurrency };
}
```

#### Step 3: Locking & Atomic Order Creation (`PaymentService.finalizePaidTransactionTx` & `routes/payments.ts`)

```ts
// routes/payments.ts — GET /verify/:reference
const verification = await paymentService.verifyCheckout({
  storeId,
  reference: reference.data,
  queryParams: req.query as Record<string, string>,
});
if (!verification.success) {
  return res.status(402).json({ status: false, error: "Payment verification was unsuccessful.", verification });
}
const { order, alreadyFinalized } = await paymentService.finalizePaidTransaction(storeId, reference.data);
```

Inside `finalizePaidTransactionTx()`:
```ts
// Row-level SELECT ... FOR UPDATE prevents double-order creation if callback & webhook arrive concurrently
const txQuery = tx.select().from(paymentTransactionsTable)
  .where(and(eq(paymentTransactionsTable.reference, reference), eq(paymentTransactionsTable.storeId, storeId)))
  .limit(1);
const [transaction] = typeof txQuery.for === "function" ? await txQuery.for("update") : await txQuery;

if (transaction.orderId) {
  const [existingOrder] = await tx.select().from(ordersTable)
    .where(and(eq(ordersTable.id, transaction.orderId), eq(ordersTable.storeId, storeId)))
    .limit(1);
  if (existingOrder) {
    await this.recordCapturedLedgerTx(tx, storeId, transaction, existingOrder);
    return { order: existingOrder, alreadyFinalized: true };
  }
}
```

#### Step 4: Client Verification & Crash Recovery (`src/services/commerce.ts` & `src/utils/paymentHardeningLogic.ts`)

```ts
// src/services/commerce.ts
export async function verifyUpstreamProxyPayment(input: {
  storeId: string;
  reference: string;
  queryParams?: Record<string, string>;
}) {
  const headers = await buildAuthHeaders(cleanStoreId ? { "X-Store-Id": cleanStoreId } : undefined);
  const res = await fetch(`/api/commerce/payments/verify/${encodeURIComponent(cleanRef)}${qs ? `?${qs}` : ""}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });
  const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || payload.status === false) {
    return { ok: false, error: typeof payload.error === "string" ? payload.error : `Verification failed` };
  }
  return { ok: true, order: payload.order ? mapUpstreamOrder(payload.order as Record<string, unknown>, cleanStoreId) : undefined };
}

// src/utils/paymentHardeningLogic.ts — 24h TTL sessionStorage recovery if verification fails mid-redirect
export const PENDING_PAYMENT_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
```

---

## 8. Webhook Handling & Signature Verification

### 8.1 HMAC-SHA256 Verification (`paymentSecurity.ts`)
Supports both timestamped `X-Looma-Signature: t=...,v1=...` (with 300s replay window) and raw-body `X-Looma-Signature-256` / `X-Webhook-Signature` using `timingSafeEqual`:

```ts
// commerce/artifacts/api-server/src/services/payments/paymentSecurity.ts
export function verifyLoomaPayWebhookSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  webhookSecret: string | undefined,
  toleranceSeconds = DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
  nowSeconds = Math.floor(Date.now() / 1000)
): { valid: boolean; timestamp?: number; error?: string } {
  if (!signatureHeader?.trim()) return { valid: false, error: "Missing Looma Pay webhook signature header." };
  if (!webhookSecret?.trim()) return { valid: false, error: "Store Looma Pay webhook secret is not configured." };

  const trimmedSig = signatureHeader.trim();

  // Option B: Timestamped X-Looma-Signature (t=<unix_seconds>,v1=<hmac_sha256_hex>)
  if (trimmedSig.includes("v1=")) {
    let timestampStr: string | undefined;
    const v1Signatures: string[] = [];
    for (const part of trimmedSig.split(",")) {
      const idx = part.indexOf("=");
      if (idx === -1) continue;
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      if (key === "t" && !timestampStr) timestampStr = val;
      else if (key === "v1" && val) v1Signatures.push(val);
    }

    const timestamp = Number(timestampStr);
    if (!timestampStr || !Number.isFinite(timestamp) || timestamp <= 0 || v1Signatures.length === 0) {
      return { valid: false, error: "Malformed X-Looma-Signature header." };
    }
    if (toleranceSeconds > 0 && Math.abs(nowSeconds - timestamp) > toleranceSeconds) {
      return { valid: false, timestamp, error: "Looma Pay webhook timestamp is outside the allowed tolerance window." };
    }

    const expected = createHmac("sha256", webhookSecret).update(`${timestampStr}.${rawBody}`).digest("hex");
    const expectedBuf = Buffer.from(expected, "hex");
    const matched = v1Signatures.some((candidate) => {
      if (!/^[0-9a-fA-F]+$/.test(candidate) || candidate.length % 2 !== 0) return false;
      const candidateBuf = Buffer.from(candidate, "hex");
      return candidateBuf.length === expectedBuf.length && timingSafeEqual(expectedBuf, candidateBuf);
    });
    return matched ? { valid: true, timestamp } : { valid: false, timestamp, error: "Invalid Looma Pay webhook signature." };
  }

  // Option A: Raw-body HMAC-SHA256 from X-Looma-Signature-256 or X-Webhook-Signature
  const rawCandidate = trimmedSig.startsWith("sha256=") ? trimmedSig.slice(7).trim() : trimmedSig;
  if (!/^[0-9a-fA-F]+$/.test(rawCandidate) || rawCandidate.length % 2 !== 0) {
    return { valid: false, error: "Invalid Looma Pay webhook signature format." };
  }
  const expectedBuf = Buffer.from(createHmac("sha256", webhookSecret).update(rawBody).digest("hex"), "hex");
  const candidateBuf = Buffer.from(rawCandidate, "hex");
  if (candidateBuf.length !== expectedBuf.length || !timingSafeEqual(expectedBuf, candidateBuf)) {
    return { valid: false, error: "Invalid Looma Pay webhook signature." };
  }
  return { valid: true };
}
```

### 8.2 Webhook Parsing, Store Resolution & Route (`LoomaPayPaymentProvider.ts`, `PaymentService.ts`, `routes/payments.ts`)

```ts
// routes/payments.ts — Raw body preserved via express.json verify hook in app.ts
router.post(
  ["/webhooks/loomapay", "/webhooks/loomapay/:storeId", "/webhook/loomapay", "/webhook/loomapay/:storeId"],
  async (req, res) => {
    const signature = (
      req.get("x-looma-signature") ||
      req.get("x-looma-signature-256") ||
      req.get("x-webhook-signature")
    ) as string | undefined;
    const rawBody = (req as any).rawBody ?? JSON.stringify(req.body);
    const explicitStoreId = typeof req.params.storeId === "string" ? req.params.storeId.trim() : undefined;
    try {
      const event = await paymentService.handleIncomingWebhook("loomapay", rawBody, signature, req.headers, explicitStoreId);
      return res.json({ received: true, eventId: event.eventId, status: event.status, duplicate: Boolean(event.duplicate) });
    } catch (err: any) {
      return res.status(err?.statusCode || 400).json({ error: err.message || "Looma Pay webhook handling failed." });
    }
  }
);
```

Inside `PaymentService.handleIncomingWebhook()`, if `:storeId` is omitted from `/webhooks/loomapay`, the orchestrator resolves the store from `data.metadata.storeId`, `payment_transactions.reference`, or `payment_provider_connections.account_id` (`Looma-Account` header), enforces atomic deduplication via `payment_webhook_events`, validates invariants on `paid`, and calls `finalizePaidTransactionTx()` or updates refunds/disputes.

---

## 9. Refunds

### 9.1 Provider Refund Call (`LoomaPayPaymentProvider.processRefund`)

```ts
async processRefund(
  storeId: string,
  connection: DecryptedConnection,
  params: RefundParams
): Promise<RefundResult> {
  const authKey = this.requireVendorAccessToken(connection);
  const baseUrl = this.getBaseUrl();

  const response = await fetchLoomaPay(`${baseUrl}/api/payments/refund`, {
    method: "POST",
    headers: this.buildMerchantHeaders(authKey, connection.accountId, true),
    body: JSON.stringify({
      reference: params.reference,
      transactionId: params.providerTransactionId || params.reference,
      amount: params.amount,
      reason: params.reason || "Customer requested order cancellation",
    }),
    signal: AbortSignal.timeout(15_000),
  });

  const body = (await response.json().catch(() => ({}))) as Record<string, any>;
  if (!response.ok || (body.refunded === false && body.status !== "refunded")) {
    throw new Error(body.error || body.message || "Looma Pay refund failed.");
  }

  return {
    success: true,
    refundId: String(body.refundTransactionId || body.refundReference || body.transactionId || `lp_ref_${Date.now()}`),
    amount: Number(body.amount ?? body.amountMinor ?? params.amount),
    currency: String(body.currency || params.currency || "USD").toUpperCase(),
    status: "SUCCEEDED",
    raw: body,
  };
}
```

### 9.2 Express Route, Ledger & Inventory Restoration (`routes/payments.ts` & `PaymentService.ts`)

```ts
// routes/payments.ts — Admin full or partial refund endpoint
router.post("/refund", requireAdmin, refundRateLimiter, async (req: TenantRequest, res: Response) => {
  const parsed = refundSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid refund payload." });

  const storeId = req.storeId!;
  const [tx] = await db.select().from(paymentTransactionsTable)
    .where(and(eq(paymentTransactionsTable.reference, parsed.data.reference), eq(paymentTransactionsTable.storeId, storeId)))
    .limit(1);
  if (!tx) return res.status(404).json({ error: "Transaction not found." });

  const result = await paymentService.processRefund({
    storeId,
    transactionId: tx.id,
    reference: tx.reference,
    providerTransactionId: tx.providerTransactionId || undefined,
    amount: parsed.data.amount || tx.amount,
    currency: tx.currency,
    reason: parsed.data.reason,
    userId: req.adminUser?.id,
    ipAddress: getClientIp(req),
    userAgent: req.get("user-agent"),
  });

  return res.json({ success: true, refund: result });
});
```

On success, `PaymentService.processRefund()` inserts into `payment_refunds`, sets `orders.status = "REFUNDED"` and `orders.paymentStatus = "REFUNDED"` (for full refunds), restores inventory via `restoreOrderInventoryTx()`, records a negative `REFUND_ISSUED` entry in `financial_ledger_entries`, and enqueues `ORDER_UPDATED` in the Firestore outbox.

---

## 10. Database Schema Summary (`@workspace/db`)

| Table | Purpose in Looma Pay Integration |
| :--- | :--- |
| `payment_provider_connections` | Per-store `loomapay` connections, encrypted credentials (`encrypted_access_token`, `encrypted_refresh_token`, `encrypted_publishable_key`, `encrypted_webhook_secret`), `account_id`, `account_name`, `account_currency`, `is_active`, `livemode`, and branding `metadata` (`icon_url`, `logo_url`). |
| `payment_oauth_states` | Single-use, 15-minute CSRF/PKCE state tokens for OAuth 2.0 popup flows. |
| `payment_transactions` | Lifecycle of every checkout session (`pending`, `processing`, `paid`, `failed`, `expired`, `refunded`, `partially_refunded`, `disputed`), settlement invariants, and cart snapshot. |
| `payment_refunds` | Full and partial refund records linked to `payment_transactions`. |
| `payment_webhook_events` | Atomic idempotency claim log keyed by `(store_id, provider, event_id)`. |
| `financial_ledger_entries` | Immutable double-entry ledger (`PAYMENT_CAPTURED`, `REFUND_ISSUED`, `DISPUTE_OPENED`) tracking gross amount, commission, provider fee, and net vendor payable. |
| `payment_audit_logs` | Compliance audit trail (`CONNECT_INITIATED`, `CONNECTED`, `SET_ACTIVE`, `PAYMENT_INITIATED`, `PAYMENT_VERIFIED`, `REFUND_CREATED`, `PAYMENT_VERIFICATION_MISMATCH`). |
