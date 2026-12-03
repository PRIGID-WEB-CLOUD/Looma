import { getExchangeRate } from "../exchangeRate";
import {
  deriveDeterministicWebhookEventId,
  verifyPaystackWebhookSignature,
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

export class PaystackPaymentProvider implements IPaymentProvider {
  getProviderName(): PaymentProviderType {
    return "paystack";
  }

  getDisplayName(): string {
    return "Paystack (African & International Cards, Bank Transfer, Mobile Money)";
  }

  getCapabilities(): ProviderCapability {
    return {
      supportsOAuth: false,
      supportsDirectKey: true,
      supportsRefunds: true,
      supportsWebhooks: true,
      supportedCurrencies: ["NGN", "GHS", "USD", "ZAR", "KES"],
    };
  }

  private getClientId(): string | undefined {
    return process.env.PAYSTACK_CLIENT_ID;
  }

  /**
   * Used exclusively for Paystack OAuth client flows if configured.
   * NEVER used as a fallback for store checkout, verification, refund, or webhooks.
   */
  private getOAuthClientSecret(): string | undefined {
    return process.env.PAYSTACK_CLIENT_SECRET;
  }

  isPlatformConfigured(): boolean {
    return Boolean(this.getClientId() && this.getOAuthClientSecret());
  }

  private requireVendorAccessToken(connection: DecryptedConnection): string {
    if (!connection.accessToken) {
      throw Object.assign(
        new Error(
          "Paystack credentials are not connected for this store. Please add your Paystack Secret Key in Store Payment Settings."
        ),
        { statusCode: 503 }
      );
    }
    return connection.accessToken;
  }

  async getAuthorizationUrl(storeId: string, state: string, redirectUri: string): Promise<string> {
    const clientId = this.getClientId();
    if (!clientId) {
      throw new Error("Paystack OAuth requires a valid Client ID (PAYSTACK_CLIENT_ID).");
    }
    const params = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      state,
      redirect_uri: redirectUri,
    });
    return `https://connect.paystack.com/oauth2/authorize?${params.toString()}`;
  }

  async handleOAuthCallback(storeId: string, code: string, state: string, redirectUri: string): Promise<OAuthCallbackResult> {
    const clientSecret = this.getOAuthClientSecret();
    if (!clientSecret) {
      throw new Error("Paystack OAuth client secret (PAYSTACK_CLIENT_SECRET) is not configured.");
    }

    const response = await fetch("https://api.paystack.co/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${clientSecret}`,
      },
      body: JSON.stringify({
        grant_type: "authorization_code",
        code,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    const body = await response.json().catch(() => ({})) as any;
    if (!response.ok || !body.data?.access_token) {
      throw new Error(body.message || "Paystack authorization code exchange failed.");
    }

    const tokenData = body.data;
    let accountName = "Paystack Merchant";
    const accountEmail: string | undefined = undefined;
    const accountCurrency = "NGN";
    const accountId = tokenData.merchant_id || tokenData.integration_id || `pstk_${Date.now()}`;

    try {
      const detailsRes = await fetch("https://api.paystack.co/integration/payment_methods", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
        signal: AbortSignal.timeout(10_000),
      });
      if (detailsRes.ok) {
        const d = await detailsRes.json() as any;
        accountName = d.data?.business_name || accountName;
      }
    } catch {}

    return {
      accountId,
      accountName,
      accountEmail,
      accountCurrency,
      livemode: Boolean(tokenData.livemode ?? true),
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      publishableKey: tokenData.public_key,
      scope: tokenData.scope,
      tokenExpiresAt: tokenData.expires_in ? new Date(Date.now() + tokenData.expires_in * 1000) : undefined,
      raw: tokenData,
    };
  }

  async refreshCredentials(storeId: string, connection: DecryptedConnection): Promise<OAuthTokens | null> {
    if (!connection.refreshToken) return null;
    const clientSecret = this.getOAuthClientSecret();
    if (!clientSecret) return null;

    const response = await fetch("https://api.paystack.co/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${clientSecret}` },
      body: JSON.stringify({
        grant_type: "refresh_token",
        refresh_token: connection.refreshToken,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    const body = await response.json().catch(() => ({})) as any;
    if (!response.ok || !body.data?.access_token) return null;

    return {
      accessToken: body.data.access_token,
      refreshToken: body.data.refresh_token || connection.refreshToken,
      publishableKey: body.data.public_key || connection.publishableKey || undefined,
      tokenExpiresAt: body.data.expires_in ? new Date(Date.now() + body.data.expires_in * 1000) : undefined,
    };
  }

  async getAccountDetails(storeId: string, connection: DecryptedConnection): Promise<ProviderAccountInfo> {
    const authKey = this.requireVendorAccessToken(connection);

    const response = await fetch("https://api.paystack.co/integration/keys", {
      headers: { Authorization: `Bearer ${authKey}` },
      signal: AbortSignal.timeout(10_000),
    });

    const body = await response.json().catch(() => ({})) as any;
    if (!response.ok) {
      return {
        accountId: connection.accountId || "paystack_account",
        accountName: connection.accountName || "Connected Paystack Merchant",
        accountEmail: connection.accountEmail || undefined,
        accountCurrency: connection.accountCurrency || "NGN",
        livemode: connection.livemode,
      };
    }

    return {
      accountId: connection.accountId || body.data?.integration || "paystack_account",
      accountName: connection.accountName || "Paystack Merchant",
      accountEmail: connection.accountEmail || undefined,
      accountCurrency: connection.accountCurrency || "NGN",
      livemode: connection.livemode,
      raw: body.data,
    };
  }

  async initializePayment(storeId: string, connection: DecryptedConnection, params: InitializePaymentParams): Promise<InitializePaymentResult> {
    const authKey = this.requireVendorAccessToken(connection);

    const supportedCurrencies = ["GHS", "NGN", "USD", "ZAR", "KES"];
    const baseCurrency = (params.baseCurrency || "USD").toUpperCase();
    const requestedCurrency = (params.currency || baseCurrency).toUpperCase();
    const accountCurrency = (connection.accountCurrency || "GHS").toUpperCase();

    let finalCurrency = supportedCurrencies.includes(requestedCurrency)
      ? requestedCurrency
      : (supportedCurrencies.includes(accountCurrency) ? accountCurrency : "GHS");

    const initialRate = finalCurrency === baseCurrency ? 1.0 : await getExchangeRate(finalCurrency, baseCurrency);
    let finalAmount = finalCurrency === baseCurrency
      ? Math.round(params.amount)
      : Math.max(100, Math.round(params.amount * initialRate));

    const payload: Record<string, unknown> = {
      email: params.customerEmail,
      amount: finalAmount,
      currency: finalCurrency,
      reference: params.reference,
      callback_url: `${params.callbackUrl}${params.callbackUrl.includes("?") ? "&" : "?"}reference=${params.reference}&provider=paystack`,
      metadata: {
        storeId,
        orderId: params.orderId,
        customerName: params.customerName,
        baseCurrency,
        baseAmount: params.amount / 100,
        exchangeRate: initialRate,
        chargedCurrency: finalCurrency,
        chargedAmount: finalAmount / 100,
        custom_fields: [
          { display_name: "Store ID", variable_name: "store_id", value: storeId },
          { display_name: "Order Reference", variable_name: "order_reference", value: params.reference },
          { display_name: "Base Price", variable_name: "base_price", value: `${baseCurrency} ${(params.amount / 100).toFixed(2)}` },
          { display_name: "Exchange Rate", variable_name: "exchange_rate", value: `1 ${baseCurrency} = ${initialRate.toFixed(4)} ${finalCurrency}` },
        ],
      },
    };

    let response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${authKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15_000),
    });

    let body = await response.json().catch(() => ({})) as any;

    if (!response.ok && (body.code === "unsupported_currency" || String(body.message).toLowerCase().includes("currency not supported"))) {
      finalCurrency = supportedCurrencies.includes(accountCurrency) ? accountCurrency : "GHS";
      const fallbackRate = finalCurrency === baseCurrency ? 1.0 : await getExchangeRate(finalCurrency, baseCurrency);
      finalAmount = finalCurrency === baseCurrency
        ? Math.round(params.amount)
        : Math.max(100, Math.round(params.amount * fallbackRate));

      const fallbackPayload = {
        ...payload,
        currency: finalCurrency,
        amount: finalAmount,
      };

      response = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(fallbackPayload),
        signal: AbortSignal.timeout(15_000),
      });

      body = await response.json().catch(() => ({})) as any;

      if (!response.ok && (body.code === "unsupported_currency" || String(body.message).toLowerCase().includes("currency not supported"))) {
        const noCurrencyPayload = { ...fallbackPayload };
        delete noCurrencyPayload.currency;

        response = await fetch("https://api.paystack.co/transaction/initialize", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${authKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(noCurrencyPayload),
          signal: AbortSignal.timeout(15_000),
        });

        body = await response.json().catch(() => ({})) as any;
      }
    }

    if (!response.ok || !body.status || !body.data?.authorization_url) {
      const msg = body.message || "Paystack transaction initialization failed.";
      if (msg.toLowerCase().includes("invalid key") || msg.toLowerCase().includes("unauthorized") || response.status === 401) {
        throw new Error("Paystack authentication failed: Invalid Secret Key. Please update your Paystack Secret Key in Store Payment Settings.");
      }
      throw new Error(`Paystack Initialization Error: ${msg}`);
    }

    return {
      authorizationUrl: body.data.authorization_url,
      publishableKey: connection.publishableKey || undefined,
      reference: params.reference,
      provider: "paystack",
      providerTransactionId: body.data.reference || params.reference,
      chargedAmount: finalAmount,
      chargedCurrency: finalCurrency,
      providerAccountId: connection.accountId || null,
      raw: body.data,
    };
  }

  async verifyPayment(storeId: string, connection: DecryptedConnection, params: VerifyPaymentParams): Promise<VerifyPaymentResult> {
    const authKey = this.requireVendorAccessToken(connection);

    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(params.reference)}`, {
      headers: { Authorization: `Bearer ${authKey}` },
      signal: AbortSignal.timeout(15_000),
    });

    const body = await response.json().catch(() => ({})) as any;
    if (!response.ok || !body.status || !body.data) {
      throw new Error(body.message || `Paystack verification failed for ${params.reference}`);
    }

    const data = body.data;
    const isPaid = data.status === "success";

    return {
      success: isPaid,
      reference: data.reference || params.reference,
      providerTransactionId: String(data.id || data.reference),
      amount: Number(data.amount || 0),
      currency: (data.currency || "NGN").toUpperCase(),
      status: isPaid ? "paid" : data.status || "failed",
      storeId: data.metadata?.storeId || null,
      providerAccountId: connection.accountId || null,
      customerEmail: data.customer?.email,
      paymentMethod: data.channel || "card",
      raw: data,
    };
  }

  async processRefund(storeId: string, connection: DecryptedConnection, params: RefundParams): Promise<RefundResult> {
    const authKey = this.requireVendorAccessToken(connection);

    const response = await fetch("https://api.paystack.co/refund", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${authKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        transaction: params.providerTransactionId || params.reference,
        amount: params.amount,
        merchant_note: params.reason || "Customer requested refund",
      }),
      signal: AbortSignal.timeout(15_000),
    });

    const body = await response.json().catch(() => ({})) as any;
    if (!response.ok || !body.status) {
      throw new Error(body.message || "Paystack refund failed.");
    }

    return {
      success: true,
      refundId: String(body.data?.id || `pstk_ref_${Date.now()}`),
      amount: Number(body.data?.amount || params.amount),
      currency: (body.data?.currency || params.currency).toUpperCase(),
      status: "SUCCEEDED",
      raw: body.data,
    };
  }

  async handleWebhook(
    rawBody: string,
    signature: string | undefined,
    headers: Record<string, string | string[] | undefined>,
    secretOrOptions?: string | WebhookVerificationOptions
  ): Promise<WebhookEventResult> {
    const secret =
      typeof secretOrOptions === "string"
        ? secretOrOptions
        : secretOrOptions?.secretOverride;

    const verification = verifyPaystackWebhookSignature(rawBody, signature, secret);
    if (!verification.valid) {
      throw Object.assign(new Error(verification.error || "Invalid Paystack webhook signature."), { statusCode: 401 });
    }

    const event = JSON.parse(rawBody) as {
      event: string;
      data?: Record<string, any>;
    };

    const d = event.data ?? {};
    const reference = d.reference;
    let status: "paid" | "failed" | "refunded" | "processing" | "disputed" = "processing";

    if (event.event === "charge.success" && (d.status === "success" || d.status === undefined)) {
      status = "paid";
    } else if (event.event === "charge.failed") {
      status = "failed";
    } else if (event.event === "refund.processed") {
      status = "refunded";
    } else if (event.event.startsWith("charge.dispute.")) {
      status = "disputed";
    }

    return {
      handled: true,
      provider: "paystack",
      eventId: deriveDeterministicWebhookEventId("paystack", event.event, d.id, rawBody),
      eventType: event.event,
      reference,
      providerTransactionId: String(d.id || reference || ""),
      status,
      amount: Number(d.amount || 0),
      currency: (d.currency || "NGN").toUpperCase(),
      storeId: d.metadata?.storeId,
      raw: event,
    };
  }

  async disconnect(storeId: string, connection: DecryptedConnection): Promise<void> {
    // Paystack OAuth token revocation if needed
  }
}
