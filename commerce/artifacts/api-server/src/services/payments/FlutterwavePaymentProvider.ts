import { getExchangeRate } from "../exchangeRate";
import {
  deriveDeterministicWebhookEventId,
  verifyFlutterwaveWebhookHash,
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

export class FlutterwavePaymentProvider implements IPaymentProvider {
  getProviderName(): PaymentProviderType {
    return "flutterwave";
  }

  getDisplayName(): string {
    return "Flutterwave (Cards, Mobile Money, M-Pesa, Bank Accounts)";
  }

  getCapabilities(): ProviderCapability {
    const clientId = this.getClientId();
    const supportsOAuth = Boolean(clientId && !clientId.startsWith("pk_") && !clientId.startsWith("FLWPUBK"));
    return {
      supportsOAuth,
      supportsDirectKey: true,
      supportsRefunds: true,
      supportsWebhooks: true,
      supportedCurrencies: ["NGN", "USD", "EUR", "GBP", "GHS", "KES", "ZAR", "UGX", "TZS", "RWF", "XAF", "XOF"],
    };
  }

  private getClientId(): string | undefined {
    return process.env.FLUTTERWAVE_CLIENT_ID;
  }

  /**
   * Used exclusively for Flutterwave OAuth client flows if configured.
   * NEVER used as a fallback for store checkout, verification, refund, or webhooks.
   */
  private getOAuthClientSecret(): string | undefined {
    return process.env.FLUTTERWAVE_CLIENT_SECRET;
  }

  isPlatformConfigured(): boolean {
    const clientId = this.getClientId();
    return Boolean(
      clientId &&
      !clientId.startsWith("pk_") &&
      !clientId.startsWith("FLWPUBK") &&
      this.getOAuthClientSecret()
    );
  }

  private requireVendorAccessToken(connection: DecryptedConnection): string {
    if (!connection.accessToken) {
      throw Object.assign(
        new Error("Flutterwave credentials are not connected for this store. Please add your Flutterwave Secret Key in Store Payment Settings."),
        { statusCode: 503 }
      );
    }
    return connection.accessToken;
  }

  async getAuthorizationUrl(storeId: string, state: string, redirectUri: string): Promise<string> {
    const clientId = this.getClientId();
    if (!clientId || clientId.startsWith("pk_") || clientId.startsWith("FLWPUBK")) {
      throw new Error("Flutterwave OAuth requires a valid Client App ID (FLUTTERWAVE_CLIENT_ID).");
    }
    const params = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      state,
      redirect_uri: redirectUri,
    });
    return `https://app.flutterwave.com/oauth/authorize?${params.toString()}`;
  }

  async handleOAuthCallback(storeId: string, code: string, state: string, redirectUri: string): Promise<OAuthCallbackResult> {
    const clientSecret = this.getOAuthClientSecret();
    const clientId = this.getClientId();
    if (!clientSecret || !clientId) {
      throw new Error("Flutterwave OAuth platform credentials (FLUTTERWAVE_CLIENT_ID, FLUTTERWAVE_CLIENT_SECRET) are not configured.");
    }

    const response = await fetch("https://api.flutterwave.com/v3/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "authorization_code",
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    const body = await response.json().catch(() => ({})) as any;
    if (!response.ok || !body.data?.access_token) {
      throw new Error(body.message || "Flutterwave OAuth code exchange failed.");
    }

    const tokenData = body.data;
    const accountId = String(tokenData.merchant_id || `flw_${Date.now()}`);

    return {
      accountId,
      accountName: tokenData.merchant_name || "Flutterwave Merchant",
      accountEmail: tokenData.merchant_email,
      accountCurrency: "USD",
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
    const clientId = this.getClientId();
    if (!clientSecret || !clientId) return null;

    const response = await fetch("https://api.flutterwave.com/v3/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "refresh_token",
        refresh_token: connection.refreshToken,
        client_id: clientId,
        client_secret: clientSecret,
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
    this.requireVendorAccessToken(connection);

    return {
      accountId: connection.accountId || "flw_account",
      accountName: connection.accountName || "Flutterwave Merchant",
      accountEmail: connection.accountEmail || undefined,
      accountCurrency: connection.accountCurrency || "USD",
      livemode: connection.livemode,
      raw: connection.metadata,
    };
  }

  async initializePayment(storeId: string, connection: DecryptedConnection, params: InitializePaymentParams): Promise<InitializePaymentResult> {
    const authKey = this.requireVendorAccessToken(connection);

    const baseCurrency = (params.baseCurrency || "USD").toUpperCase();
    const targetCurrency = (params.currency || baseCurrency).toUpperCase();
    const rate = targetCurrency === baseCurrency ? 1.0 : await getExchangeRate(targetCurrency, baseCurrency);
    const convertedMinor = targetCurrency === baseCurrency
      ? Math.round(params.amount)
      : Math.max(100, Math.round(params.amount * rate));

    const decimalAmount = (convertedMinor / 100).toFixed(2);

    const payload: Record<string, unknown> = {
      tx_ref: params.reference,
      amount: decimalAmount,
      currency: targetCurrency,
      redirect_url: `${params.callbackUrl}${params.callbackUrl.includes("?") ? "&" : "?"}reference=${params.reference}&provider=flutterwave`,
      customer: {
        email: params.customerEmail,
        name: params.customerName || "Customer",
      },
      customizations: {
        title: `${(params.metadata?.storeName as string) || "Store"} Checkout`,
        description: `Order ${params.reference}`,
      },
      meta: {
        storeId,
        orderId: params.orderId,
        reference: params.reference,
      },
    };

    const response = await fetch("https://api.flutterwave.com/v3/payments", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${authKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15_000),
    });

    const body = await response.json().catch(() => ({})) as any;
    if (!response.ok || body.status !== "success" || !body.data?.link) {
      throw new Error(body.message || "Flutterwave payment initialization failed.");
    }

    return {
      authorizationUrl: body.data.link,
      publishableKey: connection.publishableKey || undefined,
      reference: params.reference,
      provider: "flutterwave",
      providerTransactionId: params.reference,
      chargedAmount: convertedMinor,
      chargedCurrency: targetCurrency,
      providerAccountId: connection.accountId || null,
      raw: body.data,
    };
  }

  async verifyPayment(storeId: string, connection: DecryptedConnection, params: VerifyPaymentParams): Promise<VerifyPaymentResult> {
    const authKey = this.requireVendorAccessToken(connection);

    const response = await fetch(`https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(params.reference)}`, {
      headers: { Authorization: `Bearer ${authKey}` },
      signal: AbortSignal.timeout(15_000),
    });

    const body = await response.json().catch(() => ({})) as any;
    if (!response.ok || body.status !== "success" || !body.data) {
      throw new Error(body.message || `Flutterwave payment verification failed for ${params.reference}`);
    }

    const data = body.data;
    const isPaid = data.status === "successful";

    return {
      success: isPaid,
      reference: data.tx_ref || params.reference,
      providerTransactionId: String(data.id || data.tx_ref),
      amount: Math.round(Number(data.amount || 0) * 100),
      currency: (data.currency || "USD").toUpperCase(),
      status: isPaid ? "paid" : data.status || "failed",
      storeId: data.meta?.storeId || null,
      providerAccountId: connection.accountId || null,
      customerEmail: data.customer?.email,
      paymentMethod: data.payment_type || "card",
      raw: data,
    };
  }

  async processRefund(storeId: string, connection: DecryptedConnection, params: RefundParams): Promise<RefundResult> {
    const authKey = this.requireVendorAccessToken(connection);

    const transactionId = params.providerTransactionId;
    if (!transactionId) {
      throw new Error("Flutterwave transaction ID is required to issue a refund.");
    }

    const decimalAmount = (params.amount / 100).toFixed(2);

    const response = await fetch(`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(transactionId)}/refund`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${authKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: decimalAmount,
        comments: params.reason || "Customer refund",
      }),
      signal: AbortSignal.timeout(15_000),
    });

    const body = await response.json().catch(() => ({})) as any;
    if (!response.ok || body.status !== "success") {
      throw new Error(body.message || "Flutterwave refund request failed.");
    }

    return {
      success: true,
      refundId: String(body.data?.id || `flw_ref_${Date.now()}`),
      amount: Math.round(Number(body.data?.amount_refunded || decimalAmount) * 100),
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
    const secretHash =
      typeof secretOrOptions === "string"
        ? secretOrOptions
        : secretOrOptions?.secretOverride;

    const rawHeader = headers["verif-hash"] || headers["verif_hash"] || signature;
    const receivedHash = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;

    const verification = verifyFlutterwaveWebhookHash(receivedHash, secretHash);
    if (!verification.valid) {
      throw Object.assign(new Error(verification.error || "Invalid Flutterwave webhook signature hash."), { statusCode: 401 });
    }

    const event = JSON.parse(rawBody) as {
      event?: string;
      "event.type"?: string;
      data?: Record<string, any>;
    };

    const d = event.data ?? {};
    const reference = d.tx_ref;
    const eventType = event.event || event["event.type"] || "charge.completed";
    let status: "paid" | "failed" | "refunded" | "processing" | "disputed" = "processing";

    if (eventType.toLowerCase().includes("dispute") || eventType.toLowerCase().includes("chargeback")) {
      status = "disputed";
    } else if (d.status === "successful") {
      status = "paid";
    } else if (d.status === "failed") {
      status = "failed";
    } else if (eventType.includes("refund")) {
      status = "refunded";
    }

    return {
      handled: true,
      provider: "flutterwave",
      eventId: deriveDeterministicWebhookEventId("flutterwave", eventType, d.id, rawBody),
      eventType,
      reference,
      providerTransactionId: String(d.id || reference || ""),
      status,
      amount: Math.round(Number(d.amount || 0) * 100),
      currency: (d.currency || "USD").toUpperCase(),
      storeId: d.meta?.storeId,
      raw: event,
    };
  }

  async disconnect(storeId: string, connection: DecryptedConnection): Promise<void> {
    // Flutterwave disconnect hook
  }
}
