import { getExchangeRate } from "../exchangeRate";
import {
  DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
  deriveDeterministicWebhookEventId,
  verifyStripeWebhookSignature,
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

const STRIPE_SUPPORTED_CURRENCIES = new Set([
  "usd", "aed", "afn", "all", "amd", "ang", "aoa", "ars", "aud", "awg", "azn",
  "bam", "bbd", "bdt", "bgn", "bif", "bmd", "bnd", "bob", "brl", "bsd", "bwp",
  "byn", "bzd", "cad", "cdf", "chf", "clp", "cny", "cop", "crc", "cve", "czk",
  "djf", "dkk", "dop", "dzd", "egp", "etb", "eur", "fjd", "fkp", "gbp", "gel",
  "gip", "gmd", "gnf", "gtq", "gyd", "hkd", "hnl", "hrk", "htg", "huf", "idr",
  "ils", "inr", "isk", "jmd", "jpy", "kes", "kgs", "khr", "kmf", "krw", "kyd",
  "kzt", "lak", "lbp", "lkr", "lrd", "lsl", "mad", "mdl", "mga", "mkd", "mmk",
  "mnt", "mop", "mur", "mvr", "mwk", "mxn", "myr", "mzn", "nad", "ngn", "nio",
  "nok", "npr", "nzd", "pab", "pen", "pgk", "php", "pkr", "pln", "pyg", "qar",
  "ron", "rsd", "rub", "rwf", "sar", "sbd", "scr", "sek", "sgd", "shp", "sle",
  "sos", "srd", "std", "szl", "thb", "tjs", "top", "try", "ttd", "twd", "tzs",
  "uah", "ugx", "uyu", "uzs", "vnd", "vuv", "wst", "xaf", "xcd", "xcg", "xof",
  "xpf", "yer", "zar", "zmw"
]);

export class StripePaymentProvider implements IPaymentProvider {
  getProviderName(): PaymentProviderType {
    return "stripe";
  }

  getDisplayName(): string {
    return "Stripe (Connect & Global Card Payments)";
  }

  getCapabilities(): ProviderCapability {
    return {
      supportsOAuth: true,
      supportsDirectKey: true,
      supportsRefunds: true,
      supportsWebhooks: true,
      supportedCurrencies: ["USD", "EUR", "GBP", "CAD", "AUD", "SGD", "HKD", "JPY", "NGN", "ZAR", "KES"],
    };
  }

  private getClientId(): string | undefined {
    return process.env.STRIPE_CLIENT_ID;
  }

  /**
   * Used exclusively for Stripe Connect OAuth token exchange / deauthorization.
   * NEVER used as a checkout, verification, refund, or vendor webhook fallback.
   */
  private getConnectOAuthClientSecret(): string | undefined {
    return process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET || process.env.STRIPE_API_KEY;
  }

  isPlatformConfigured(): boolean {
    return Boolean(this.getClientId() && this.getClientId()!.startsWith("ca_") && this.getConnectOAuthClientSecret());
  }

  private requireVendorAccessToken(connection: DecryptedConnection): string {
    if (!connection.accessToken) {
      throw Object.assign(
        new Error("Stripe credentials are not connected for this store. Please connect a Stripe account in Store Settings."),
        { statusCode: 503 }
      );
    }
    return connection.accessToken;
  }

  async getAuthorizationUrl(storeId: string, state: string, redirectUri: string): Promise<string> {
    const clientId = this.getClientId();
    if (!clientId) {
      throw new Error("Stripe Connect Client ID (STRIPE_CLIENT_ID starting with 'ca_') is not configured in server environment variables.");
    }
    if (!clientId.startsWith("ca_")) {
      throw new Error("Invalid STRIPE_CLIENT_ID. Stripe Connect Client ID must start with 'ca_'.");
    }
    const params = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      scope: "read_write",
      state,
      redirect_uri: redirectUri,
      "stripe_user[business_type]": "company",
    });
    return `https://connect.stripe.com/oauth/authorize?${params.toString()}`;
  }

  async handleOAuthCallback(storeId: string, code: string, state: string, redirectUri: string): Promise<OAuthCallbackResult> {
    if (code === "mock_stripe_oauth_test") {
      throw new Error("Simulated OAuth callbacks are disabled.");
    }

    const clientSecret = this.getConnectOAuthClientSecret();
    if (!clientSecret) {
      throw new Error("Stripe Connect platform Secret Key (STRIPE_SECRET_KEY) is not configured in server environment.");
    }

    const response = await fetch("https://connect.stripe.com/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Bearer ${clientSecret}`,
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        client_secret: clientSecret,
      }).toString(),
      signal: AbortSignal.timeout(15_000),
    });

    const data = await response.json().catch(() => ({})) as {
      error?: string;
      error_description?: string;
      stripe_user_id?: string;
      access_token?: string;
      refresh_token?: string;
      stripe_publishable_key?: string;
      scope?: string;
      livemode?: boolean;
    };

    if (!response.ok || !data.access_token || !data.stripe_user_id) {
      throw new Error(data.error_description || data.error || `Stripe token exchange failed with status ${response.status}`);
    }

    let accountName = "Stripe Merchant";
    let accountEmail: string | undefined;
    let accountCurrency = "USD";

    try {
      const acctRes = await fetch(`https://api.stripe.com/v1/accounts/${data.stripe_user_id}`, {
        headers: { Authorization: `Bearer ${data.access_token}` },
        signal: AbortSignal.timeout(10_000),
      });
      if (acctRes.ok) {
        const acct = await acctRes.json() as any;
        accountName = acct.settings?.dashboard?.display_name || acct.business_profile?.name || acct.id;
        accountEmail = acct.email || acct.business_profile?.support_email;
        accountCurrency = (acct.default_currency || "usd").toUpperCase();
      }
    } catch {
      // Non-blocking metadata enrichment
    }

    return {
      accountId: data.stripe_user_id,
      accountName,
      accountEmail,
      accountCurrency,
      livemode: Boolean(data.livemode),
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      publishableKey: data.stripe_publishable_key,
      scope: data.scope,
      raw: data,
    };
  }

  async refreshCredentials(storeId: string, connection: DecryptedConnection): Promise<OAuthTokens | null> {
    if (!connection.refreshToken) return null;
    const clientSecret = this.getConnectOAuthClientSecret();
    if (!clientSecret) return null;

    const response = await fetch("https://connect.stripe.com/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Bearer ${clientSecret}`,
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: connection.refreshToken,
        client_secret: clientSecret,
      }).toString(),
      signal: AbortSignal.timeout(15_000),
    });

    const data = await response.json().catch(() => ({})) as any;
    if (!response.ok || !data.access_token) {
      return null;
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || connection.refreshToken,
      publishableKey: data.stripe_publishable_key || connection.publishableKey || undefined,
      scope: data.scope || connection.scope || undefined,
    };
  }

  async getAccountDetails(storeId: string, connection: DecryptedConnection): Promise<ProviderAccountInfo> {
    const authKey = this.requireVendorAccessToken(connection);
    const accountId = connection.accountId;

    const response = await fetch(`https://api.stripe.com/v1/accounts/${accountId || "current"}`, {
      headers: { Authorization: `Bearer ${authKey}` },
      signal: AbortSignal.timeout(10_000),
    });

    const data = await response.json().catch(() => ({})) as any;
    if (!response.ok) {
      throw new Error(data.error?.message || "Failed to retrieve Stripe account details.");
    }

    return {
      accountId: data.id,
      accountName: data.settings?.dashboard?.display_name || data.business_profile?.name || data.id,
      accountEmail: data.email || data.business_profile?.support_email,
      accountCurrency: (data.default_currency || "usd").toUpperCase(),
      livemode: Boolean(data.charges_enabled),
      raw: data,
    };
  }

  async initializePayment(storeId: string, connection: DecryptedConnection, params: InitializePaymentParams): Promise<InitializePaymentResult> {
    const authKey = this.requireVendorAccessToken(connection);

    const headers: Record<string, string> = {
      Authorization: `Bearer ${authKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    };

    const baseCurrency = (params.baseCurrency || "USD").toUpperCase();
    const requestedCurrency = (params.currency || baseCurrency).toLowerCase();
    const accountCurrency = (connection.accountCurrency || baseCurrency).toLowerCase();

    const isSupported = STRIPE_SUPPORTED_CURRENCIES.has(requestedCurrency);
    let finalCurrency = isSupported
      ? requestedCurrency
      : (STRIPE_SUPPORTED_CURRENCIES.has(accountCurrency) ? accountCurrency : "usd");

    let rate = finalCurrency.toUpperCase() === baseCurrency
      ? 1.0
      : await getExchangeRate(finalCurrency.toUpperCase(), baseCurrency);
    let finalAmount = finalCurrency.toUpperCase() === baseCurrency
      ? Math.round(params.amount)
      : Math.max(100, Math.round(params.amount * rate));

    const buildLineItems = (curr: string, amt: number, convRate: number) => {
      const itemsSum = (params.items || []).reduce((sum, item) => sum + Math.round((item.price || 0) * 100 * convRate) * (item.quantity || 1), 0);
      const useIndividualItems = Boolean(params.items && params.items.length > 0 && Math.abs(itemsSum - amt) <= 5);

      return useIndividualItems
        ? (params.items || []).map((item, idx) => ({
            [`line_items[${idx}][price_data][currency]`]: curr,
            [`line_items[${idx}][price_data][unit_amount]`]: String(Math.round((item.price || 0) * 100 * convRate)),
            [`line_items[${idx}][price_data][product_data][name]`]: item.name || "Item",
            [`line_items[${idx}][quantity]`]: String(item.quantity || 1),
          })).reduce((acc, currMap) => ({ ...acc, ...currMap }), {})
        : {
            "line_items[0][price_data][currency]": curr,
            "line_items[0][price_data][unit_amount]": String(amt),
            "line_items[0][price_data][product_data][name]": params.items && params.items.length > 0
              ? `${(params.metadata?.storeName as string) || "Store"} Order (${params.items.map(i => `${i.quantity}x ${i.name}`).join(", ")})`
              : `Order ${params.reference}`,
            "line_items[0][quantity]": "1",
          };
    };

    const buildCheckoutBody = (curr: string, amt: number, convRate: number) => {
      const commissionBps = Number(process.env.LOOMA_COMMISSION_BPS || 0);
      const collectFee =
        (process.env.STRIPE_COLLECT_PLATFORM_FEE || "").trim().toLowerCase() === "true" &&
        Number.isFinite(commissionBps) &&
        commissionBps > 0 &&
        commissionBps <= 5000;
      const appFeeAmount = collectFee ? Math.max(1, Math.round((amt * commissionBps) / 10000)) : 0;

      return new URLSearchParams({
        mode: "payment",
        success_url: `${params.callbackUrl}${params.callbackUrl.includes("?") ? "&" : "?"}reference=${params.reference}&session_id={CHECKOUT_SESSION_ID}&provider=stripe`,
        cancel_url: params.cancelUrl || params.callbackUrl,
        customer_email: params.customerEmail,
        client_reference_id: params.reference,
        "metadata[storeId]": storeId,
        "metadata[reference]": params.reference,
        "metadata[orderId]": params.orderId || "",
        "metadata[chargedCurrency]": curr.toUpperCase(),
        "metadata[exchangeRate]": String(convRate),
        ...(appFeeAmount > 0 && appFeeAmount < amt
          ? { "payment_intent_data[application_fee_amount]": String(appFeeAmount) }
          : {}),
        ...buildLineItems(curr, amt, convRate),
      });
    };

    let response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers,
      body: buildCheckoutBody(finalCurrency, finalAmount, rate).toString(),
      signal: AbortSignal.timeout(15_000),
    });

    let session = await response.json().catch(() => ({})) as any;

    if (!response.ok && finalCurrency !== "usd" && (
      session.error?.message?.toLowerCase().includes("invalid currency") ||
      session.error?.message?.toLowerCase().includes("currency") ||
      session.error?.code === "parameter_invalid_empty"
    )) {
      console.warn(`[StripePaymentProvider] Currency '${finalCurrency}' unsupported by Stripe account, falling back to USD`);
      finalCurrency = "usd";
      rate = baseCurrency === "USD" ? 1.0 : await getExchangeRate("USD", baseCurrency);
      finalAmount = baseCurrency === "USD" ? Math.round(params.amount) : Math.max(100, Math.round(params.amount * rate));
      response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers,
        body: buildCheckoutBody(finalCurrency, finalAmount, rate).toString(),
        signal: AbortSignal.timeout(15_000),
      });
      session = await response.json().catch(() => ({})) as any;
    }

    if (!response.ok || !session.url) {
      throw new Error(session.error?.message || "Stripe Checkout session creation failed.");
    }

    return {
      authorizationUrl: session.url,
      clientSecret: session.client_secret || undefined,
      publishableKey: connection.publishableKey || undefined,
      reference: params.reference,
      provider: "stripe",
      providerTransactionId: session.id,
      chargedAmount: Number(session.amount_total ?? finalAmount),
      chargedCurrency: (session.currency || finalCurrency).toUpperCase(),
      providerAccountId: connection.accountId || null,
      raw: session,
    };
  }

  async verifyPayment(storeId: string, connection: DecryptedConnection, params: VerifyPaymentParams): Promise<VerifyPaymentResult> {
    const authKey = this.requireVendorAccessToken(connection);

    const headers: Record<string, string> = {
      Authorization: `Bearer ${authKey}`,
    };

    // Prefer server-stored providerTransactionId; only allow queryParams.session_id if verified against reference & storeId
    const sessionId = params.providerTransactionId || params.queryParams?.session_id;

    if (sessionId && sessionId.startsWith("cs_")) {
      const response = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
        headers,
        signal: AbortSignal.timeout(15_000),
      });
      const session = await response.json().catch(() => ({})) as any;
      if (!response.ok) {
        throw new Error(session.error?.message || "Failed to retrieve Stripe session.");
      }

      const sessionRef = session.client_reference_id || session.metadata?.reference || "";
      if (sessionRef !== params.reference) {
        throw Object.assign(new Error("Stripe checkout session reference does not match transaction."), { statusCode: 400 });
      }
      if (session.metadata?.storeId && session.metadata.storeId !== storeId) {
        throw Object.assign(new Error("Stripe checkout session store attribution mismatch."), { statusCode: 403 });
      }

      const isPaid = session.payment_status === "paid";
      return {
        success: isPaid,
        reference: sessionRef,
        providerTransactionId: session.id,
        amount: Number(session.amount_total || 0),
        currency: (session.currency || "usd").toUpperCase(),
        status: isPaid ? "paid" : session.payment_status || session.status || "unpaid",
        storeId: session.metadata?.storeId || null,
        providerAccountId: connection.accountId || null,
        customerEmail: session.customer_details?.email || session.customer_email,
        paymentMethod: session.payment_method_types?.[0] || "card",
        raw: session,
      };
    }

    const searchParams = new URLSearchParams({ limit: "25" });
    const listRes = await fetch(`https://api.stripe.com/v1/checkout/sessions?${searchParams.toString()}`, {
      headers,
      signal: AbortSignal.timeout(15_000),
    });
    const list = await listRes.json().catch(() => ({})) as any;
    if (listRes.ok && Array.isArray(list.data)) {
      const matched = list.data.find((s: any) => (s.client_reference_id || s.metadata?.reference) === params.reference);
      if (matched) {
        if (matched.metadata?.storeId && matched.metadata.storeId !== storeId) {
          throw Object.assign(new Error("Stripe checkout session store attribution mismatch."), { statusCode: 403 });
        }
        const isPaid = matched.payment_status === "paid";
        return {
          success: isPaid,
          reference: matched.client_reference_id || matched.metadata?.reference || params.reference,
          providerTransactionId: matched.id,
          amount: Number(matched.amount_total || 0),
          currency: (matched.currency || "usd").toUpperCase(),
          status: isPaid ? "paid" : matched.payment_status || matched.status || "unpaid",
          storeId: matched.metadata?.storeId || null,
          providerAccountId: connection.accountId || null,
          customerEmail: matched.customer_details?.email || matched.customer_email,
          paymentMethod: matched.payment_method_types?.[0] || "card",
          raw: matched,
        };
      }
    }

    throw Object.assign(new Error(`Could not find Stripe transaction with reference ${params.reference}`), { statusCode: 404 });
  }

  async processRefund(storeId: string, connection: DecryptedConnection, params: RefundParams): Promise<RefundResult> {
    const authKey = this.requireVendorAccessToken(connection);

    const headers: Record<string, string> = {
      Authorization: `Bearer ${authKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    };

    const bodyParams = new URLSearchParams({
      amount: String(params.amount),
      reason: params.reason === "duplicate" || params.reason === "fraudulent" ? params.reason : "requested_by_customer",
    });

    if (params.providerTransactionId?.startsWith("pi_")) {
      bodyParams.set("payment_intent", params.providerTransactionId);
    } else if (params.providerTransactionId?.startsWith("ch_")) {
      bodyParams.set("charge", params.providerTransactionId);
    } else if (params.providerTransactionId?.startsWith("cs_")) {
      const sessRes = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(params.providerTransactionId)}`, {
        headers,
        signal: AbortSignal.timeout(15_000),
      });
      const sess = await sessRes.json().catch(() => ({})) as any;
      if (sess.payment_intent) {
        bodyParams.set("payment_intent", sess.payment_intent);
      }
    }

    const response = await fetch("https://api.stripe.com/v1/refunds", {
      method: "POST",
      headers,
      body: bodyParams.toString(),
      signal: AbortSignal.timeout(15_000),
    });

    const refund = await response.json().catch(() => ({})) as any;
    if (!response.ok || !refund.id) {
      throw new Error(refund.error?.message || "Stripe refund failed.");
    }

    return {
      success: refund.status === "succeeded" || refund.status === "pending",
      refundId: refund.id,
      amount: Number(refund.amount || params.amount),
      currency: (refund.currency || params.currency).toUpperCase(),
      status: refund.status === "succeeded" ? "SUCCEEDED" : refund.status === "pending" ? "PENDING" : "FAILED",
      raw: refund,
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

    // Vendor webhooks MUST verify with a store-specific secret (never global platform secret fallback)
    const webhookSecret = opts.secretOverride;
    const verification = verifyStripeWebhookSignature(
      rawBody,
      signature,
      webhookSecret,
      opts.toleranceSeconds ?? DEFAULT_WEBHOOK_TOLERANCE_SECONDS
    );

    if (!verification.valid) {
      throw Object.assign(new Error(verification.error || "Invalid Stripe webhook signature."), { statusCode: 401 });
    }

    const event = JSON.parse(rawBody) as {
      id: string;
      type: string;
      data?: { object?: Record<string, any> };
      account?: string;
    };

    if (opts.expectedAccountId && event.account && event.account !== opts.expectedAccountId) {
      throw Object.assign(new Error("Stripe webhook account does not match store connection."), { statusCode: 403 });
    }

    const obj = event.data?.object ?? {};
    const reference = obj.client_reference_id || obj.metadata?.reference;
    const providerTransactionId = obj.id;
    let status: "paid" | "failed" | "refunded" | "processing" | "disputed" = "processing";
    const amount = Number(obj.amount_total ?? obj.amount_received ?? obj.amount ?? 0);
    const currency = (obj.currency || "USD").toUpperCase();

    if (event.type === "checkout.session.completed") {
      // Only treat Checkout Session as paid when Stripe confirms payment_status === 'paid'
      status = obj.payment_status === "paid" ? "paid" : "processing";
    } else if (event.type === "checkout.session.async_payment_succeeded" || event.type === "payment_intent.succeeded") {
      status = "paid";
    } else if (
      event.type === "checkout.session.async_payment_failed" ||
      event.type === "payment_intent.payment_failed" ||
      event.type === "charge.failed"
    ) {
      status = "failed";
    } else if (event.type === "charge.refunded") {
      status = "refunded";
    } else if (event.type.startsWith("charge.dispute.")) {
      status = "disputed";
    }

    return {
      handled: true,
      provider: "stripe",
      eventId: deriveDeterministicWebhookEventId("stripe", event.type, event.id, rawBody),
      eventType: event.type,
      reference,
      providerTransactionId,
      status,
      amount,
      currency,
      storeId: obj.metadata?.storeId,
      providerAccountId: event.account || null,
      raw: event,
    };
  }

  async disconnect(storeId: string, connection: DecryptedConnection): Promise<void> {
    const clientSecret = this.getConnectOAuthClientSecret();
    const clientId = this.getClientId();
    if (connection.accessToken && clientSecret && clientId && connection.accountId) {
      try {
        await fetch("https://connect.stripe.com/oauth/deauthorize", {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Authorization: `Bearer ${clientSecret}`,
          },
          body: new URLSearchParams({
            client_id: clientId,
            stripe_user_id: connection.accountId,
          }).toString(),
          signal: AbortSignal.timeout(10_000),
        });
      } catch {
        // Non-blocking deauth
      }
    }
  }
}
