import { getExchangeRate } from "../exchangeRate";
import { fetchLoomaPay, getActiveLoomaPayService } from "../../lib/loomaPayService";
import { isCloudflareWorkerRuntime } from "../../lib/runtime";
import {
  DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
  deriveDeterministicWebhookEventId,
  verifyLoomaPayWebhookSignature,
} from "./paymentSecurity";
import type {
  IPaymentProvider,
  PaymentProviderType,
  ProviderCapability,
  OAuthCallbackResult,
  OAuthTokens,
  ProviderAccountInfo,
  DecryptedConnection,
  InitializePaymentParams,
  InitializePaymentResult,
  VerifyPaymentParams,
  VerifyPaymentResult,
  RefundParams,
  RefundResult,
  WebhookEventResult,
  WebhookVerificationOptions,
} from "./types";

export function resolveLoomaPayBaseUrl(rawUrl?: string | null): string {
  const candidate = (rawUrl || process.env.LOOMA_PAY_BASE_URL || "").trim();
  if (!candidate) {
    throw Object.assign(
      new Error("LOOMA_PAY_BASE_URL is not configured."),
      { statusCode: 503 }
    );
  }
  return candidate
    .replace(/\/+$/, "")
    .replace(/\/business$/i, "");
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
      if (
        parsed.hostname === "localhost" ||
        parsed.hostname === "127.0.0.1" ||
        parsed.hostname === "0.0.0.0"
      ) {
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

function getHeaderString(
  headers: Record<string, string | string[] | undefined>,
  name: string
): string | undefined {
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) {
      if (Array.isArray(v)) return v[0];
      return v;
    }
  }
  return undefined;
}

export class LoomaPayPaymentProvider implements IPaymentProvider {
  getProviderName(): PaymentProviderType {
    return "loomapay";
  }

  getDisplayName(): string {
    const customName = (process.env.LOOMA_PAY_PROVIDER_NAME || "").trim();
    return customName || "Looma Pay";
  }

  getCapabilities(): ProviderCapability {
    return {
      supportsOAuth: true,
      supportsDirectKey: true,
      supportsRefunds: true,
      supportsWebhooks: true,
      supportedCurrencies: ["USD", "EUR", "GBP", "GHS", "NGN", "KES", "ZAR", "CAD", "AUD"],
    };
  }

  private getBaseUrl(): string {
    return resolveLoomaPayBaseUrl();
  }

  private getOAuthClientId(): string | undefined {
    return (
      process.env.LOOMA_PAY_OAUTH_CLIENT_ID?.trim() ||
      process.env.LOOMA_PAY_CLIENT_ID?.trim() ||
      undefined
    );
  }

  /**
   * Used exclusively for Looma Pay OAuth 2.0 Merchant Connect token exchange & deauthorization.
   * NEVER used as an unconnected fallback for store checkout, verification, refund, or webhooks.
   */
  private getOAuthClientSecret(): string | undefined {
    return process.env.LOOMA_PAY_SECRET_KEY?.trim() || undefined;
  }

  isPlatformConfigured(): boolean {
    return Boolean(this.getOAuthClientId() && this.getOAuthClientSecret());
  }

  private requireVendorAccessToken(connection: DecryptedConnection): string {
    if (!connection.accessToken) {
      throw Object.assign(
        new Error(
          "Looma Pay credentials are not connected for this store. Please connect your Looma Pay merchant account or add your Looma Pay Secret Key in Store Payment Settings."
        ),
        { statusCode: 503 }
      );
    }
    return connection.accessToken;
  }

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

  async getAuthorizationUrl(storeId: string, state: string, redirectUri: string): Promise<string> {
    const clientId = this.getOAuthClientId();
    if (!clientId) {
      throw new Error(
        "Looma Pay OAuth Client ID (LOOMA_PAY_OAUTH_CLIENT_ID) is not configured in server environment variables. You can still connect using Manual API Keys."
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

  async handleOAuthCallback(
    storeId: string,
    code: string,
    state: string,
    redirectUri: string
  ): Promise<OAuthCallbackResult> {
    const clientSecret = this.getOAuthClientSecret();
    const clientId = this.getOAuthClientId();
    if (!clientSecret || !clientId) {
      throw new Error(
        "Looma Pay OAuth platform credentials (LOOMA_PAY_OAUTH_CLIENT_ID and LOOMA_PAY_SECRET_KEY) are not configured."
      );
    }

    const baseUrl = this.getBaseUrl();
    const response = await fetchLoomaPay(`${baseUrl}/oauth/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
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
    const merchantId =
      data.looma_merchant_id ||
      data.account?.id ||
      data.merchant_id ||
      data.looma_business_id;

    if (!response.ok || (!data.connected && !merchantId && !data.access_token)) {
      const oauthMsg =
        data.error_description ||
        data.error ||
        data.message ||
        `Looma Pay OAuth token exchange failed (HTTP ${response.status}).`;
      throw Object.assign(new Error(String(oauthMsg)), { statusCode: 502 });
    }

    const accountObj = (data.account && typeof data.account === "object" ? data.account : {}) as Record<string, any>;
    let accountName =
      accountObj.display_name ||
      accountObj.business_name ||
      accountObj.name ||
      "Looma Pay Merchant";
    let accountEmail: string | undefined = accountObj.email || data.email || undefined;
    let accountCurrency = String(accountObj.default_currency || "USD").toUpperCase();
    let iconUrl: string | undefined =
      (typeof data.icon_url === "string" && data.icon_url.trim()) ||
      (typeof data.iconUrl === "string" && data.iconUrl.trim()) ||
      (typeof accountObj.icon_url === "string" && accountObj.icon_url.trim()) ||
      (typeof accountObj.iconUrl === "string" && accountObj.iconUrl.trim()) ||
      undefined;
    let logoUrl: string | undefined =
      (typeof accountObj.logo_url === "string" && accountObj.logo_url.trim()) ||
      (typeof accountObj.logoUrl === "string" && accountObj.logoUrl.trim()) ||
      (typeof data.logo_url === "string" && data.logo_url.trim()) ||
      (typeof data.logoUrl === "string" && data.logoUrl.trim()) ||
      iconUrl;
    const resolvedAccountId = String(merchantId || "lp_acct_connected");
    const accessToken = String(data.access_token || merchantId || "");
    if (!accessToken) {
      throw Object.assign(
        new Error("Looma Pay OAuth response did not include an access token or merchant account ID."),
        { statusCode: 502 }
      );
    }

    // Optional enrichment via GET /api/connect/account
    try {
      const acctRes = await fetchLoomaPay(`${baseUrl}/api/connect/account`, {
        headers: this.buildMerchantHeaders(accessToken, resolvedAccountId),
        signal: AbortSignal.timeout(10_000),
      });
      if (acctRes.ok) {
        const acctBody = (await acctRes.json().catch(() => ({}))) as Record<string, any>;
        const acct = (acctBody.account || acctBody.data || acctBody) as Record<string, any>;
        if (acct.display_name || acct.name) {
          accountName = String(acct.display_name || acct.name);
        }
        if (acct.email) {
          accountEmail = String(acct.email);
        }
        if (acct.default_currency) {
          accountCurrency = String(acct.default_currency).toUpperCase();
        }
        const enrichedIcon =
          acctBody.icon_url || acctBody.iconUrl || acct.icon_url || acct.iconUrl;
        if (typeof enrichedIcon === "string" && enrichedIcon.trim()) {
          iconUrl = enrichedIcon.trim();
        }
        const enrichedLogo =
          acct.logo_url || acct.logoUrl || acctBody.logo_url || acctBody.logoUrl;
        if (typeof enrichedLogo === "string" && enrichedLogo.trim()) {
          logoUrl = enrichedLogo.trim();
        } else if (!logoUrl && iconUrl) {
          logoUrl = iconUrl;
        }
      }
    } catch {
      // Non-blocking enrichment
    }

    const livemode =
      typeof data.livemode === "boolean"
        ? data.livemode
        : !accessToken.includes("_test_") && !clientId.includes("_test_");

    return {
      accountId: resolvedAccountId,
      accountName,
      accountEmail,
      accountCurrency,
      iconUrl,
      logoUrl,
      livemode,
      accessToken,
      refreshToken: typeof data.refresh_token === "string" ? data.refresh_token : undefined,
      publishableKey:
        (typeof data.publishable_key === "string" && data.publishable_key) ||
        process.env.LOOMA_PAY_PUBLISHABLE_KEY?.trim() ||
        undefined,
      webhookSecret:
        (typeof data.webhook_secret === "string" && data.webhook_secret) ||
        process.env.LOOMA_PAY_WEBHOOK_SECRET?.trim() ||
        undefined,
      scope: typeof data.scope === "string" ? data.scope : "read_write payments:write payments:read refunds:write account:read",
      raw: {
        ...data,
        ...(iconUrl ? { icon_url: iconUrl, iconUrl } : {}),
        ...(logoUrl ? { logo_url: logoUrl, logoUrl } : {}),
      },
    };
  }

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
      publishableKey:
        typeof data.publishable_key === "string"
          ? data.publishable_key
          : connection.publishableKey || undefined,
      scope: typeof data.scope === "string" ? data.scope : connection.scope || undefined,
    };
  }

  async getAccountDetails(storeId: string, connection: DecryptedConnection): Promise<ProviderAccountInfo> {
    const authKey = this.requireVendorAccessToken(connection);

    const response = await fetchLoomaPay(`${this.getBaseUrl()}/api/connect/account`, {
      headers: this.buildMerchantHeaders(authKey, connection.accountId),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await response.json().catch(() => ({}))) as Record<string, any>;
    if (!response.ok || !body) {
      throw Object.assign(
        new Error(body.error || body.message || `Failed to load Looma Pay account details (HTTP ${response.status}).`),
        { statusCode: response.status >= 400 && response.status < 500 ? response.status : 502 }
      );
    }

    const acct = (body.account || body.data || body) as Record<string, any>;
    const accountId = String(acct.id || acct.looma_merchant_id || connection.accountId || "").trim();
    const accountName = String(acct.display_name || acct.name || connection.accountName || "").trim();
    if (!accountId || !accountName) {
      throw Object.assign(new Error("Looma Pay account response is missing required account identity fields."), {
        statusCode: 502,
      });
    }

    const iconUrl =
      (typeof body.icon_url === "string" && body.icon_url.trim()) ||
      (typeof body.iconUrl === "string" && body.iconUrl.trim()) ||
      (typeof acct.icon_url === "string" && acct.icon_url.trim()) ||
      (typeof acct.iconUrl === "string" && acct.iconUrl.trim()) ||
      undefined;
    const logoUrl =
      (typeof acct.logo_url === "string" && acct.logo_url.trim()) ||
      (typeof acct.logoUrl === "string" && acct.logoUrl.trim()) ||
      (typeof body.logo_url === "string" && body.logo_url.trim()) ||
      (typeof body.logoUrl === "string" && body.logoUrl.trim()) ||
      iconUrl;

    return {
      accountId,
      accountName,
      accountEmail: acct.email || connection.accountEmail || undefined,
      accountCurrency: String(acct.default_currency || connection.accountCurrency || "USD").toUpperCase(),
      iconUrl,
      logoUrl,
      livemode: typeof acct.livemode === "boolean" ? acct.livemode : connection.livemode,
      raw: {
        ...body,
        ...(iconUrl ? { icon_url: iconUrl, iconUrl } : {}),
        ...(logoUrl ? { logo_url: logoUrl, logoUrl } : {}),
      },
    };
  }

  async initializePayment(
    storeId: string,
    connection: DecryptedConnection,
    params: InitializePaymentParams
  ): Promise<InitializePaymentResult> {
    const authKey = this.requireVendorAccessToken(connection);
    const baseUrl = this.getBaseUrl();

    const supportedCurrencies = this.getCapabilities().supportedCurrencies;
    const baseCurrency = (params.baseCurrency || "USD").toUpperCase();
    const requestedCurrency = (params.currency || baseCurrency).toUpperCase();
    const accountCurrency = (connection.accountCurrency || baseCurrency).toUpperCase();

    const finalCurrency = supportedCurrencies.includes(requestedCurrency)
      ? requestedCurrency
      : supportedCurrencies.includes(accountCurrency)
        ? accountCurrency
        : "USD";

    const convRate =
      finalCurrency === baseCurrency ? 1.0 : await getExchangeRate(finalCurrency, baseCurrency);
    const finalAmount =
      finalCurrency === baseCurrency
        ? Math.round(params.amount)
        : Math.max(100, Math.round(params.amount * convRate));

    const customerEmail = (params.customerEmail || "").trim();
    const customerName = (params.customerName || "").trim();
    if (!customerEmail || !customerName) {
      throw Object.assign(
        new Error("Customer name and email are required to initialize Looma Pay checkout."),
        { statusCode: 400 }
      );
    }

    const rawShippingPhone =
      params.shippingAddress && typeof params.shippingAddress.phone === "string"
        ? params.shippingAddress.phone
        : "";
    const customerPhone = (params.customerPhone || rawShippingPhone || "").trim() || undefined;

    const checkoutSource = params.checkoutSource || "looma_commerce";
    const isCommerceCheckout = checkoutSource === "looma_commerce";
    const customerIdentity = params.customerIdentity || {
      model:
        typeof params.metadata?.buyerFirebaseUid === "string" && params.metadata.buyerFirebaseUid.trim()
          ? "looma_account"
          : "guest_checkout",
      loomaUserId:
        typeof params.metadata?.buyerFirebaseUid === "string" ? params.metadata.buyerFirebaseUid : null,
      customerId:
        typeof params.metadata?.customerId === "string" ? params.metadata.customerId : null,
      businessProfileId:
        typeof params.metadata?.businessProfileId === "string" ? params.metadata.businessProfileId : null,
    };

    const structuredLineItems =
      params.items && params.items.length > 0
        ? params.items.map((item) => {
            const unitAmountMinor = Math.max(0, Math.round(Number(item.price || 0) * 100 * convRate));
            const qty = Math.max(1, Math.round(Number(item.quantity || 1)));
            return {
              name: item.name,
              quantity: qty,
              unitAmountMinor,
              totalAmountMinor: unitAmountMinor * qty,
              ...(item.productId ? { productId: item.productId } : {}),
            };
          })
        : undefined;

    const shippingMinor =
      typeof params.shippingFeeMinor === "number" && params.shippingFeeMinor > 0
        ? Math.round(params.shippingFeeMinor * convRate)
        : undefined;
    const discountMinor =
      typeof params.discountMinor === "number" && params.discountMinor > 0
        ? Math.round(params.discountMinor * convRate)
        : undefined;

    const callbackWithParams = `${params.callbackUrl}${params.callbackUrl.includes("?") ? "&" : "?"}reference=${encodeURIComponent(params.reference)}&provider=loomapay`;
    const itemSummary =
      params.items && params.items.length > 0
        ? params.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")
        : `Order ${params.reference}`;
    const storeName =
      typeof params.metadata?.storeName === "string" ? params.metadata.storeName.trim() : "";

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
      ...(params.billingAddress ? { billingAddress: params.billingAddress } : {}),
      ...(params.note?.trim() ? { note: params.note.trim() } : {}),
      ...(structuredLineItems ? { lineItems: structuredLineItems } : {}),
      ...(shippingMinor !== undefined ? { shippingMinor } : {}),
      ...(discountMinor !== undefined ? { discountMinor } : {}),
      checkoutSource,
      skipCustomerForm: isCommerceCheckout,
      ...(isCommerceCheckout ? { checkoutCustomerFields: [] } : {}),
      customerIdentity,
      callbackUrl: callbackWithParams,
      cancelUrl: params.cancelUrl || params.callbackUrl,
      description: (storeName ? `${storeName} — ${itemSummary}` : itemSummary).slice(0, 240),
      metadata: {
        ...(params.metadata || {}),
        storeId,
        orderId: params.orderId || params.reference,
        reference: params.reference,
        customerName,
        customerEmail,
        ...(customerPhone ? { customerPhone } : {}),
        ...(params.shippingAddress ? { shippingAddress: params.shippingAddress } : {}),
        ...(params.billingAddress ? { billingAddress: params.billingAddress } : {}),
        checkoutSource,
        customerIdentity,
        baseCurrency,
        chargedCurrency: finalCurrency,
        exchangeRate: convRate,
      },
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
      body.checkoutUrl ||
        body.checkout_url ||
        body.authorizationUrl ||
        body.authorization_url ||
        body.data?.checkoutUrl ||
        body.data?.authorizationUrl,
      body.checkoutPath || body.data?.checkoutPath
    );

    if (!response.ok || !rawCheckoutUrl) {
      const upstreamError = body.error || body.message;
      const missingServiceBindingHint =
        response.status === 404 && !upstreamError && isCloudflareWorkerRuntime() && !getActiveLoomaPayService()
          ? " (Cloudflare LOOMA_PAY_SERVICE binding is missing on looma-commerce-api)"
          : "";
      const msg =
        upstreamError ||
        `Looma Pay payment initialization failed (HTTP ${response.status})${missingServiceBindingHint}.`;

      if (response.status === 401 || String(msg).toLowerCase().includes("unauthorized")) {
        throw Object.assign(
          new Error(
            "Looma Pay authentication failed: Invalid Secret Key. Please update your Looma Pay Secret Key in Store Payment Settings."
          ),
          { statusCode: 401 }
        );
      }
      throw Object.assign(new Error(`Looma Pay Initialization Error: ${msg}`), {
        statusCode: response.status >= 400 && response.status < 500 ? response.status : 502,
      });
    }

    const iconUrl =
      (typeof body.iconUrl === "string" && body.iconUrl.trim()) ||
      (typeof body.icon_url === "string" && body.icon_url.trim()) ||
      (typeof body.data?.iconUrl === "string" && body.data.iconUrl.trim()) ||
      (typeof body.data?.icon_url === "string" && body.data.icon_url.trim()) ||
      undefined;
    const logoUrl =
      (typeof body.logoUrl === "string" && body.logoUrl.trim()) ||
      (typeof body.logo_url === "string" && body.logo_url.trim()) ||
      (typeof body.data?.logoUrl === "string" && body.data.logoUrl.trim()) ||
      (typeof body.data?.logo_url === "string" && body.data.logo_url.trim()) ||
      iconUrl;

    return {
      authorizationUrl: String(rawCheckoutUrl),
      publishableKey: connection.publishableKey || undefined,
      iconUrl,
      logoUrl,
      reference: String(body.reference || params.reference),
      provider: "loomapay",
      providerTransactionId: String(body.sessionId || body.transactionId || body.reference || params.reference),
      chargedAmount: Number(body.amount ?? body.amountMinor ?? finalAmount),
      chargedCurrency: String(body.currency || finalCurrency).toUpperCase(),
      providerAccountId: connection.accountId || null,
      raw: body,
    };
  }

  async verifyPayment(
    storeId: string,
    connection: DecryptedConnection,
    params: VerifyPaymentParams
  ): Promise<VerifyPaymentResult> {
    const authKey = this.requireVendorAccessToken(connection);
    const baseUrl = this.getBaseUrl();

    const response = await fetchLoomaPay(
      `${baseUrl}/api/payments/verify/${encodeURIComponent(params.reference)}`,
      {
        method: "GET",
        headers: this.buildMerchantHeaders(authKey, connection.accountId),
        signal: AbortSignal.timeout(15_000),
      }
    );

    const body = (await response.json().catch(() => ({}))) as Record<string, any>;
    if (!response.ok) {
      throw new Error(
        body.error || body.message || `Looma Pay verification failed for reference ${params.reference}`
      );
    }

    const data = (body.data && typeof body.data === "object" ? body.data : body) as Record<string, any>;
    const rawStatus = String(data.status || "").toLowerCase();
    const isPaid =
      (data.verified !== false && rawStatus === "paid") ||
      (data.paid === true && rawStatus !== "failed" && rawStatus !== "refunded");

    const amountMinor = Number(data.amount ?? data.amountMinor ?? data.amount_minor ?? 0);

    return {
      success: isPaid,
      reference: String(data.reference || params.reference),
      providerTransactionId: String(
        data.transactionId || data.paymentIntentId || data.reference || params.reference
      ),
      amount: amountMinor,
      currency: String(data.currency || "USD").toUpperCase(),
      status: isPaid ? "paid" : rawStatus || "failed",
      storeId: data.metadata?.storeId || undefined,
      providerAccountId: connection.accountId || null,
      customerEmail: typeof data.email === "string" ? data.email : undefined,
      paymentMethod: typeof data.paymentMethod === "string" ? data.paymentMethod : "loomapay",
      raw: data,
    };
  }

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

    const amountMinor = Number(body.amount ?? body.amountMinor ?? params.amount);

    return {
      success: true,
      refundId: String(
        body.refundTransactionId || body.refundReference || body.transactionId || `lp_ref_${Date.now()}`
      ),
      amount: amountMinor,
      currency: String(body.currency || params.currency || "USD").toUpperCase(),
      status: "SUCCEEDED",
      raw: body,
    };
  }

  async handleWebhook(
    rawBody: string,
    signature: string | undefined,
    headers: Record<string, string | string[] | undefined>,
    secretOrOptions?: string | WebhookVerificationOptions
  ): Promise<WebhookEventResult> {
    const opts: WebhookVerificationOptions =
      typeof secretOrOptions === "string"
        ? { secretOverride: secretOrOptions }
        : (secretOrOptions ?? {});

    const effectiveSignature =
      signature ||
      getHeaderString(headers, "x-looma-signature") ||
      getHeaderString(headers, "x-looma-signature-256") ||
      getHeaderString(headers, "x-webhook-signature");

    const verification = verifyLoomaPayWebhookSignature(
      rawBody,
      effectiveSignature,
      opts.secretOverride,
      opts.toleranceSeconds ?? DEFAULT_WEBHOOK_TOLERANCE_SECONDS
    );

    if (!verification.valid) {
      throw Object.assign(
        new Error(verification.error || "Invalid Looma Pay webhook signature."),
        { statusCode: 401 }
      );
    }

    const payload = JSON.parse(rawBody) as {
      id?: string;
      event?: string;
      type?: string;
      livemode?: boolean;
      account?: string;
      looma_merchant_id?: string;
      data?: Record<string, any>;
    };

    const eventType = String(
      payload.event ||
        payload.type ||
        getHeaderString(headers, "x-looma-event") ||
        "payment.updated"
    ).trim();

    const data = (payload.data && typeof payload.data === "object" ? payload.data : {}) as Record<string, any>;
    const headerAccount =
      getHeaderString(headers, "looma-account") || getHeaderString(headers, "x-looma-account");
    const eventAccountId =
      payload.looma_merchant_id || payload.account || data.looma_merchant_id || headerAccount || null;

    if (
      opts.expectedAccountId &&
      !opts.expectedAccountId.startsWith("acct_manual_") &&
      eventAccountId &&
      eventAccountId !== opts.expectedAccountId
    ) {
      throw Object.assign(
        new Error("Looma Pay webhook merchant account does not match store connection."),
        { statusCode: 403 }
      );
    }

    const reference = typeof data.reference === "string" ? data.reference : undefined;
    const providerTransactionId = String(
      data.transactionId || data.paymentIntentId || reference || payload.id || ""
    );
    const amount = Number(data.amount ?? data.amountMinor ?? data.amount_minor ?? 0);
    const currency = String(data.currency || "USD").toUpperCase();
    const rawDataStatus = String(data.status || "").toLowerCase();

    let status: "paid" | "failed" | "refunded" | "processing" | "disputed" = "processing";
    if (eventType === "payment.succeeded" || rawDataStatus === "paid") {
      status = "paid";
    } else if (eventType === "payment.refunded" || rawDataStatus === "refunded") {
      status = "refunded";
    } else if (eventType === "payment.failed" || rawDataStatus === "failed") {
      status = "failed";
    } else if (eventType === "payment.created" || rawDataStatus === "pending") {
      status = "processing";
    }

    return {
      handled: true,
      provider: "loomapay",
      eventId: deriveDeterministicWebhookEventId(
        "loomapay",
        eventType,
        payload.id || data.transactionId,
        rawBody
      ),
      eventType,
      reference,
      providerTransactionId,
      providerAccountId: eventAccountId,
      status,
      amount,
      currency,
      storeId: typeof data.metadata?.storeId === "string" ? data.metadata.storeId : undefined,
      raw: payload as Record<string, unknown>,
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
}
