import { randomBytes, randomUUID } from "node:crypto";
import { and, eq, gt, gte, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "@workspace/db";
import {
  appSettingsTable,
  storesTable,
  paymentProviderConnectionsTable,
  paymentOAuthStatesTable,
  paymentTransactionsTable,
  paymentRefundsTable,
  paymentWebhookEventsTable,
  paymentAuditLogsTable,
  financialLedgerEntriesTable,
  ordersTable,
  orderItemsTable,
  productsTable,
  productVariantsTable,
  couponsTable,
  storeCartItemsTable,
} from "@workspace/db";
import { encryptCredential, decryptCredential } from "../credentialVault";
import { enqueueOutboxEvent, processPendingOutbox } from "../firestoreSyncWorker";
import { enqueueProductOutboxSnapshot, restoreOrderInventoryTx } from "../inventoryService";
import {
  dispatchOrderConfirmationNotifications,
  dispatchOrderRefundNotifications,
} from "../orderNotifications";
import { StripePaymentProvider } from "./StripePaymentProvider";
import { PaystackPaymentProvider } from "./PaystackPaymentProvider";
import { FlutterwavePaymentProvider } from "./FlutterwavePaymentProvider";
import { LoomaPayPaymentProvider } from "./LoomaPayPaymentProvider";
import {
  DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
  computeCapturedLedgerBreakdown,
  computeRefundLedgerBreakdown,
  validatePaymentVerificationInvariants,
} from "./paymentSecurity";
import type {
  IPaymentProvider,
  PaymentProviderType,
  PaymentConnectionStatus,
  DecryptedConnection,
  InitializePaymentParams,
  InitializePaymentResult,
  VerifyPaymentParams,
  VerifyPaymentResult,
  RefundParams,
  RefundResult,
  WebhookEventResult,
} from "./types";

const PROVIDER_LOGOS: Record<string, string> = {
  stripe: "https://upload.wikimedia.org/wikipedia/commons/b/ba/Stripe_Logo%2C_revised_2016.svg",
  paystack: "https://upload.wikimedia.org/wikipedia/commons/0/0b/Paystack_Logo.png",
  flutterwave: "https://upload.wikimedia.org/wikipedia/commons/e/e1/Flutterwave_Logo.png",
  paypal: "https://upload.wikimedia.org/wikipedia/commons/b/b5/PayPal.svg",
};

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

export interface FinalizedOrderResult {
  order: typeof ordersTable.$inferSelect;
  alreadyFinalized: boolean;
}

export class PaymentService {
  private providers = new Map<PaymentProviderType, IPaymentProvider>();

  constructor() {
    this.registerProvider(new LoomaPayPaymentProvider());
    this.registerProvider(new StripePaymentProvider());
    this.registerProvider(new PaystackPaymentProvider());
    this.registerProvider(new FlutterwavePaymentProvider());
  }

  registerProvider(provider: IPaymentProvider) {
    this.providers.set(provider.getProviderName(), provider);
  }

  getProvider(providerName: PaymentProviderType): IPaymentProvider {
    const provider = this.providers.get(providerName);
    if (!provider) {
      throw Object.assign(new Error(`Unsupported payment provider: ${providerName}`), { statusCode: 400 });
    }
    return provider;
  }

  /**
   * Verifies that the requested store exists. Fails closed (404) instead of
   * silently creating stores or running DDL in request paths.
   */
  async ensureStore(storeId: string): Promise<string> {
    if (!storeId) {
      throw Object.assign(new Error("Store context is required."), { statusCode: 400 });
    }
    const [existing] = await db.select({ id: storesTable.id }).from(storesTable)
      .where(eq(storesTable.id, storeId))
      .limit(1);
    if (!existing) {
      throw Object.assign(new Error("Store not found."), { statusCode: 404 });
    }
    return existing.id;
  }

  async logAudit(params: {
    storeId?: string;
    userId?: string;
    action: string;
    provider: string;
    details?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
  }) {
    if (!params.storeId) {
      throw Object.assign(new Error("Store ID is required for payment audit log."), { statusCode: 400 });
    }
    try {
      await db.insert(paymentAuditLogsTable).values({
        id: randomUUID(),
        storeId: params.storeId,
        userId: params.userId,
        action: params.action,
        provider: params.provider,
        details: params.details || {},
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      });
    } catch (err) {
      console.warn("[Payment Audit] Failed to write log:", err);
    }
  }

  async getProvidersStatus(storeId: string) {
    if (!storeId) {
      throw Object.assign(new Error("Store ID is required."), { statusCode: 400 });
    }
    await this.ensureStore(storeId);
    const [store] = await db.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1);
    const connections = await db.select().from(paymentProviderConnectionsTable)
      .where(eq(paymentProviderConnectionsTable.storeId, storeId));

    const result = [];
    for (const [key, provider] of this.providers.entries()) {
      const providerConns = connections.filter((c) => c.provider === key);
      const isPlatformConfigured = provider.isPlatformConfigured();
      const capabilities = provider.getCapabilities();

      if (providerConns.length > 0) {
        for (const conn of providerConns) {
          const isConnected = conn.status === "CONNECTED" && Boolean(conn.encryptedAccessToken);
          const brandUrls = resolveProviderBrandUrls(key, conn.metadata as Record<string, unknown> | null);
          result.push({
            id: conn.id,
            provider: key,
            name: conn.accountName ? `${provider.getDisplayName()} (${conn.accountName})` : provider.getDisplayName(),
            iconUrl: brandUrls.iconUrl,
            logoUrl: brandUrls.logoUrl,
            status: conn.status as PaymentConnectionStatus,
            isConnected,
            isPlatformConfigured,
            isActive: isConnected && conn.isActive,
            capabilities,
            accountId: conn.accountId,
            accountName: conn.accountName,
            accountEmail: conn.accountEmail,
            accountCurrency: conn.accountCurrency || "USD",
            livemode: conn.livemode,
            hasPublishableKey: Boolean(conn.encryptedPublishableKey),
            hasWebhookSecret: Boolean(conn.encryptedWebhookSecret),
            tokenExpiresAt: conn.tokenExpiresAt || null,
            connectedAt: conn.connectedAt || null,
            lastSyncedAt: conn.lastSyncedAt || null,
          });
        }
      } else {
        const brandUrls = resolveProviderBrandUrls(key, null);
        result.push({
          id: `prov_${key}`,
          provider: key,
          name: provider.getDisplayName(),
          iconUrl: brandUrls.iconUrl,
          logoUrl: brandUrls.logoUrl,
          status: "NOT_CONNECTED" as PaymentConnectionStatus,
          isConnected: false,
          isPlatformConfigured,
          isActive: false,
          capabilities,
          accountId: null,
          accountName: null,
          accountEmail: null,
          accountCurrency: "USD",
          livemode: false,
          hasPublishableKey: false,
          hasWebhookSecret: false,
          tokenExpiresAt: null,
          connectedAt: null,
          lastSyncedAt: null,
        });
      }
    }

    return {
      activeProvider: store?.activePaymentProvider || null,
      storeCurrency: store?.currency || "USD",
      providers: result,
    };
  }

  async initiateOAuthConnect(params: {
    storeId?: string;
    providerName: PaymentProviderType;
    redirectUri: string;
    returnUrl?: string;
    userId?: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ authorizationUrl: string; state: string }> {
    if (!params.storeId) {
      throw Object.assign(new Error("Store ID is required to initiate payment connection."), { statusCode: 400 });
    }
    const storeId = params.storeId;
    await this.ensureStore(storeId);
    const provider = this.getProvider(params.providerName);

    const state = randomBytes(24).toString("base64url");
    const codeVerifier = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    const stateObj = {
      id: randomUUID(),
      storeId,
      provider: params.providerName,
      state,
      codeVerifier,
      returnUrl: params.returnUrl || null,
      expiresAt,
      usedAt: null as Date | null,
    };

    await db.insert(paymentOAuthStatesTable).values(stateObj);

    const authorizationUrl = await provider.getAuthorizationUrl(storeId, state, params.redirectUri);

    await this.logAudit({
      storeId,
      userId: params.userId,
      action: "CONNECT_INITIATED",
      provider: params.providerName,
      details: { redirectUri: params.redirectUri },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { authorizationUrl, state };
  }

  async handleOAuthCallback(params: {
    code: string;
    state: string;
    redirectUri: string;
    userId?: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ success: boolean; provider: string; storeId: string; returnUrl?: string }> {
    const [oauthState] = await db.select().from(paymentOAuthStatesTable)
      .where(and(
        eq(paymentOAuthStatesTable.state, params.state),
        isNull(paymentOAuthStatesTable.usedAt),
        gt(paymentOAuthStatesTable.expiresAt, new Date())
      )).limit(1);

    if (!oauthState) {
      throw Object.assign(new Error("Invalid or expired OAuth state token. Please restart the connection flow."), { statusCode: 400 });
    }

    // Consume state atomically to prevent replay
    const [consumed] = await db.update(paymentOAuthStatesTable)
      .set({ usedAt: new Date() })
      .where(and(eq(paymentOAuthStatesTable.id, oauthState.id), isNull(paymentOAuthStatesTable.usedAt)))
      .returning();

    if (!consumed) {
      throw Object.assign(new Error("OAuth state token has already been used. Please restart the connection flow."), { statusCode: 400 });
    }

    const providerName = oauthState.provider as PaymentProviderType;
    const provider = this.getProvider(providerName);
    const storeId = oauthState.storeId;

    const tokenResult = await provider.handleOAuthCallback(storeId, params.code, params.state, params.redirectUri);

    const encryptedAccessToken = encryptCredential(tokenResult.accessToken);
    const encryptedRefreshToken = tokenResult.refreshToken ? encryptCredential(tokenResult.refreshToken) : null;
    const encryptedPublishableKey = tokenResult.publishableKey ? encryptCredential(tokenResult.publishableKey) : null;
    const encryptedWebhookSecret = tokenResult.webhookSecret ? encryptCredential(tokenResult.webhookSecret) : null;

    const [existing] = await db.select().from(paymentProviderConnectionsTable)
      .where(and(
        eq(paymentProviderConnectionsTable.storeId, storeId),
        eq(paymentProviderConnectionsTable.provider, providerName),
        eq(paymentProviderConnectionsTable.accountId, tokenResult.accountId)
      )).limit(1);

    const connId = existing?.id || randomUUID();

    if (existing) {
      await db.update(paymentProviderConnectionsTable).set({
        status: "CONNECTED",
        accountId: tokenResult.accountId,
        accountName: tokenResult.accountName,
        accountEmail: tokenResult.accountEmail,
        accountCurrency: tokenResult.accountCurrency || "USD",
        livemode: tokenResult.livemode,
        encryptedAccessToken,
        encryptedRefreshToken,
        encryptedPublishableKey,
        encryptedWebhookSecret,
        tokenExpiresAt: tokenResult.tokenExpiresAt,
        scope: tokenResult.scope,
        metadata: (tokenResult.raw as any) || {},
        lastSyncedAt: new Date(),
        connectedAt: new Date(),
        updatedAt: new Date(),
      }).where(and(eq(paymentProviderConnectionsTable.id, existing.id), eq(paymentProviderConnectionsTable.storeId, storeId)));
    } else {
      await db.insert(paymentProviderConnectionsTable).values({
        id: connId,
        storeId,
        provider: providerName,
        status: "CONNECTED",
        accountId: tokenResult.accountId,
        accountName: tokenResult.accountName,
        accountEmail: tokenResult.accountEmail,
        accountCurrency: tokenResult.accountCurrency || "USD",
        livemode: tokenResult.livemode,
        encryptedAccessToken,
        encryptedRefreshToken,
        encryptedPublishableKey,
        encryptedWebhookSecret,
        tokenExpiresAt: tokenResult.tokenExpiresAt,
        scope: tokenResult.scope,
        metadata: (tokenResult.raw as any) || {},
        isActive: false,
        lastSyncedAt: new Date(),
        connectedAt: new Date(),
      });
    }

    const [store] = await db.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1);
    if (!store?.activePaymentProvider || store.activePaymentProvider === "none") {
      await db.update(storesTable).set({ activePaymentProvider: providerName, updatedAt: new Date() })
        .where(eq(storesTable.id, storeId));
      await db.update(paymentProviderConnectionsTable).set({ isActive: true, updatedAt: new Date() })
        .where(and(eq(paymentProviderConnectionsTable.id, connId), eq(paymentProviderConnectionsTable.storeId, storeId)));
    }

    await this.logAudit({
      storeId,
      userId: params.userId,
      action: "CONNECTED",
      provider: providerName,
      details: { accountId: tokenResult.accountId, accountName: tokenResult.accountName },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return {
      success: true,
      provider: providerName,
      storeId,
      returnUrl: oauthState.returnUrl || undefined,
    };
  }

  async setActiveProvider(params: {
    storeId?: string;
    providerName: PaymentProviderType;
    connectionId?: string;
    userId?: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    if (!params.storeId) {
      throw Object.assign(new Error("Store ID is required to activate payment provider."), { statusCode: 400 });
    }
    const storeId = params.storeId;
    await this.ensureStore(storeId);

    if (params.connectionId) {
      const [targetConn] = await db.select().from(paymentProviderConnectionsTable)
        .where(and(
          eq(paymentProviderConnectionsTable.storeId, storeId),
          eq(paymentProviderConnectionsTable.id, params.connectionId)
        )).limit(1);

      if (!targetConn || targetConn.status !== "CONNECTED" || !targetConn.encryptedAccessToken) {
        throw Object.assign(new Error("Cannot activate a disconnected or unconfigured payment gateway."), { statusCode: 400 });
      }

      const [store] = await db.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1);
      const activeList = (store?.activePaymentProvider || "").split(",").map((s) => s.trim()).filter(Boolean);

      let nextActiveState = true;
      if (targetConn.isActive && activeList.includes(params.providerName)) {
        if (activeList.length > 1) {
          nextActiveState = false;
        }
      }

      await db.update(paymentProviderConnectionsTable)
        .set({ isActive: false, updatedAt: new Date() })
        .where(and(
          eq(paymentProviderConnectionsTable.storeId, storeId),
          eq(paymentProviderConnectionsTable.provider, params.providerName)
        ));

      await db.update(paymentProviderConnectionsTable)
        .set({ isActive: nextActiveState, updatedAt: new Date() })
        .where(and(
          eq(paymentProviderConnectionsTable.storeId, storeId),
          eq(paymentProviderConnectionsTable.id, params.connectionId)
        ));

      let nextActiveList = [...activeList];
      if (nextActiveState) {
        if (!nextActiveList.includes(params.providerName)) {
          nextActiveList.push(params.providerName);
        }
      } else {
        nextActiveList = nextActiveList.filter((p) => p !== params.providerName);
      }

      await db.update(storesTable).set({
        activePaymentProvider: nextActiveList.length > 0 ? nextActiveList.join(",") : null,
        updatedAt: new Date(),
      }).where(eq(storesTable.id, storeId));

      await this.logAudit({
        storeId,
        userId: params.userId,
        action: "SET_ACTIVE_ACCOUNT",
        provider: params.providerName,
        details: { connectionId: params.connectionId, action: nextActiveState ? "ACTIVATED" : "DEACTIVATED" },
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      });

      return { success: true, activeProvider: params.providerName, isActive: nextActiveState };
    }

    const [connected] = await db.select().from(paymentProviderConnectionsTable)
      .where(and(
        eq(paymentProviderConnectionsTable.storeId, storeId),
        eq(paymentProviderConnectionsTable.provider, params.providerName),
        eq(paymentProviderConnectionsTable.status, "CONNECTED")
      )).limit(1);

    if (!connected || !connected.encryptedAccessToken) {
      throw Object.assign(new Error(`Connect your ${params.providerName} account before activating it.`), { statusCode: 400 });
    }

    const [store] = await db.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1);
    const activeList = (store?.activePaymentProvider || "").split(",").map((s) => s.trim()).filter(Boolean);

    let nextActiveList: string[];
    let action: "ACTIVATED" | "DEACTIVATED";

    if (activeList.includes(params.providerName)) {
      nextActiveList = activeList.filter((p) => p !== params.providerName);
      action = "DEACTIVATED";
    } else {
      nextActiveList = [...activeList, params.providerName];
      action = "ACTIVATED";
    }

    const activeStr = nextActiveList.length > 0 ? nextActiveList.join(",") : null;

    await db.update(storesTable).set({
      activePaymentProvider: activeStr,
      updatedAt: new Date(),
    }).where(eq(storesTable.id, storeId));

    await db.update(paymentProviderConnectionsTable)
      .set({ isActive: false, updatedAt: new Date() })
      .where(and(
        eq(paymentProviderConnectionsTable.storeId, storeId),
        eq(paymentProviderConnectionsTable.provider, params.providerName)
      ));

    if (nextActiveList.includes(params.providerName)) {
      await db.update(paymentProviderConnectionsTable)
        .set({ isActive: true, updatedAt: new Date() })
        .where(and(
          eq(paymentProviderConnectionsTable.storeId, storeId),
          eq(paymentProviderConnectionsTable.id, connected.id)
        ));
    }

    await this.logAudit({
      storeId,
      userId: params.userId,
      action: "SET_ACTIVE",
      provider: params.providerName,
      details: { action, activeProviders: nextActiveList },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { success: true, activeProvider: activeStr };
  }

  async disconnectProvider(params: {
    storeId?: string;
    providerName: PaymentProviderType;
    connectionId?: string;
    userId?: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    if (!params.storeId) {
      throw Object.assign(new Error("Store ID is required to disconnect payment provider."), { statusCode: 400 });
    }
    const storeId = params.storeId;
    const provider = this.getProvider(params.providerName);

    let existing;
    if (params.connectionId) {
      [existing] = await db.select().from(paymentProviderConnectionsTable)
        .where(and(
          eq(paymentProviderConnectionsTable.storeId, storeId),
          eq(paymentProviderConnectionsTable.id, params.connectionId)
        )).limit(1);
    } else {
      [existing] = await db.select().from(paymentProviderConnectionsTable)
        .where(and(
          eq(paymentProviderConnectionsTable.storeId, storeId),
          eq(paymentProviderConnectionsTable.provider, params.providerName)
        )).limit(1);
    }

    if (existing) {
      try {
        const decrypted = await this.getDecryptedConnection(storeId, params.providerName, {
          connectionId: existing.id,
          allowHistorical: true,
        });
        if (decrypted) {
          await provider.disconnect(storeId, decrypted);
        }
      } catch (err) {
        console.warn(`[Payment] Disconnect hook error for ${params.providerName}:`, err);
      }

      if (params.connectionId) {
        await db.delete(paymentProviderConnectionsTable)
          .where(and(
            eq(paymentProviderConnectionsTable.storeId, storeId),
            eq(paymentProviderConnectionsTable.id, params.connectionId)
          ));
      } else {
        await db.update(paymentProviderConnectionsTable).set({
          status: "DISCONNECTED",
          encryptedAccessToken: null,
          encryptedRefreshToken: null,
          encryptedPublishableKey: null,
          encryptedWebhookSecret: null,
          isActive: false,
          updatedAt: new Date(),
        }).where(and(
          eq(paymentProviderConnectionsTable.storeId, storeId),
          eq(paymentProviderConnectionsTable.provider, params.providerName)
        ));
      }
    }

    const remainingConnections = await db.select().from(paymentProviderConnectionsTable)
      .where(and(
        eq(paymentProviderConnectionsTable.storeId, storeId),
        eq(paymentProviderConnectionsTable.provider, params.providerName),
        eq(paymentProviderConnectionsTable.status, "CONNECTED")
      ));

    if (remainingConnections.length === 0) {
      const [store] = await db.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1);
      const activeList = (store?.activePaymentProvider || "").split(",").map((s) => s.trim()).filter(Boolean);

      if (activeList.includes(params.providerName)) {
        const nextActiveList = activeList.filter((p) => p !== params.providerName);
        const nextActive = nextActiveList.length > 0 ? nextActiveList.join(",") : null;
        await db.update(storesTable).set({ activePaymentProvider: nextActive, updatedAt: new Date() })
          .where(eq(storesTable.id, storeId));
      }
    }

    await this.logAudit({
      storeId,
      userId: params.userId,
      action: "DISCONNECTED",
      provider: params.providerName,
      details: { connectionId: params.connectionId },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { success: true };
  }

  /**
   * Strict per-store credential resolution.
   * NEVER falls back to disconnected rows or global platform environment variables.
   */
  async getDecryptedConnection(
    storeId: string,
    providerName: PaymentProviderType,
    options?: { connectionId?: string; allowHistorical?: boolean }
  ): Promise<DecryptedConnection | null> {
    if (!storeId) {
      throw Object.assign(new Error("Store ID is required to load payment credentials."), { statusCode: 400 });
    }

    let row: typeof paymentProviderConnectionsTable.$inferSelect | undefined;

    if (options?.connectionId) {
      const conditions = [
        eq(paymentProviderConnectionsTable.storeId, storeId),
        eq(paymentProviderConnectionsTable.provider, providerName),
        eq(paymentProviderConnectionsTable.id, options.connectionId),
      ];
      if (!options.allowHistorical) {
        conditions.push(eq(paymentProviderConnectionsTable.status, "CONNECTED"));
      }
      [row] = await db.select().from(paymentProviderConnectionsTable)
        .where(and(...conditions))
        .limit(1);
    }

    if (!row) {
      // 1. Prioritize active AND connected store connection
      [row] = await db.select().from(paymentProviderConnectionsTable)
        .where(and(
          eq(paymentProviderConnectionsTable.storeId, storeId),
          eq(paymentProviderConnectionsTable.provider, providerName),
          eq(paymentProviderConnectionsTable.isActive, true),
          eq(paymentProviderConnectionsTable.status, "CONNECTED")
        )).limit(1);
    }

    if (!row) {
      // 2. Fallback only to another CONNECTED record for the SAME store & provider
      [row] = await db.select().from(paymentProviderConnectionsTable)
        .where(and(
          eq(paymentProviderConnectionsTable.storeId, storeId),
          eq(paymentProviderConnectionsTable.provider, providerName),
          eq(paymentProviderConnectionsTable.status, "CONNECTED")
        )).limit(1);
    }

    if (!row) {
      return null;
    }

    if (!options?.allowHistorical && row.status !== "CONNECTED") {
      return null;
    }

    return {
      id: row.id,
      storeId: row.storeId,
      provider: row.provider as PaymentProviderType,
      status: row.status as PaymentConnectionStatus,
      accountId: row.accountId,
      accountName: row.accountName,
      accountEmail: row.accountEmail,
      accountCurrency: row.accountCurrency,
      livemode: row.livemode,
      accessToken: row.encryptedAccessToken ? decryptCredential(row.encryptedAccessToken) : null,
      refreshToken: row.encryptedRefreshToken ? decryptCredential(row.encryptedRefreshToken) : null,
      publishableKey: row.encryptedPublishableKey ? decryptCredential(row.encryptedPublishableKey) : null,
      webhookSecret: row.encryptedWebhookSecret ? decryptCredential(row.encryptedWebhookSecret) : null,
      tokenExpiresAt: row.tokenExpiresAt,
      scope: row.scope,
      metadata: row.metadata,
      isActive: row.isActive,
      connectedAt: row.connectedAt,
    };
  }

  async getActiveCheckoutConfig(storeId: string) {
    if (!storeId) {
      throw Object.assign(new Error("Store ID is required."), { statusCode: 400 });
    }
    await this.ensureStore(storeId);
    const [store] = await db.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1);

    const activeDbRows = await db.select().from(paymentProviderConnectionsTable)
      .where(and(
        eq(paymentProviderConnectionsTable.storeId, storeId),
        eq(paymentProviderConnectionsTable.status, "CONNECTED"),
        eq(paymentProviderConnectionsTable.isActive, true)
      ));

    const configuredKeys = (store?.activePaymentProvider || "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => Boolean(s) && s !== "none");

    const candidateKeys = new Set<string>();
    for (const key of configuredKeys) {
      if (this.providers.has(key as PaymentProviderType)) {
        candidateKeys.add(key);
      }
    }
    for (const row of activeDbRows) {
      if (this.providers.has(row.provider as PaymentProviderType)) {
        candidateKeys.add(row.provider);
      }
    }

    const activeProviders = [];
    for (const key of candidateKeys) {
      try {
        const activeRow = activeDbRows.find((r) => r.provider === key);
        const conn = await this.getDecryptedConnection(
          storeId,
          key as PaymentProviderType,
          activeRow ? { connectionId: activeRow.id } : undefined
        );
        if (
          conn &&
          conn.status === "CONNECTED" &&
          conn.accessToken &&
          (conn.isActive || configuredKeys.includes(key))
        ) {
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
      } catch (err) {
        console.error(`[PaymentService] Failed decrypting credentials for store ${storeId} provider ${key}:`, err);
      }
    }

    const primaryProvider = activeProviders[0] || null;
    const codPolicy = await this.getStoreCodPolicy(storeId);

    return {
      activeProvider: (primaryProvider?.provider as PaymentProviderType | null) || null,
      publishableKey: primaryProvider?.publishableKey || null,
      iconUrl: primaryProvider?.iconUrl || null,
      logoUrl: primaryProvider?.logoUrl || null,
      livemode: primaryProvider?.livemode || false,
      activeProviders,
      currency: store?.currency || "USD",
      codPolicy,
    };
  }

  async getStoreCodPolicy(storeId: string): Promise<{
    enabled: boolean;
    walletEnabled: boolean;
    maxOrderCents: number;
    maxPendingPerBuyer: number;
    allowedCountries: string[];
    expiryHours: number;
    requireConfirmation: boolean;
  }> {
    const keys = [
      "cod_enabled",
      "wallet_enabled",
      "cod_max_order_cents",
      "cod_max_pending_per_buyer",
      "cod_allowed_countries",
      "cod_expiry_hours",
    ];
    const rows = await db
      .select()
      .from(appSettingsTable)
      .where(and(eq(appSettingsTable.storeId, storeId), inArray(appSettingsTable.key, keys)))
      .catch(() => []);
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));

    const enabled = map.cod_enabled === undefined ? true : map.cod_enabled.toLowerCase() !== "false";
    const walletEnabled = map.wallet_enabled === undefined ? true : map.wallet_enabled.toLowerCase() !== "false";
    const parsedMaxOrder = Number(map.cod_max_order_cents ?? 50000);
    const maxOrderCents = Number.isFinite(parsedMaxOrder) && parsedMaxOrder >= 0 ? Math.round(parsedMaxOrder) : 50000;
    const parsedMaxPending = Number(map.cod_max_pending_per_buyer ?? 2);
    const maxPendingPerBuyer =
      Number.isFinite(parsedMaxPending) && parsedMaxPending >= 1 ? Math.min(20, Math.round(parsedMaxPending)) : 2;
    const allowedCountries = (map.cod_allowed_countries || "")
      .split(",")
      .map((c) => c.trim().toUpperCase())
      .filter((c) => /^[A-Z]{2}$/.test(c));
    const parsedExpiry = Number(map.cod_expiry_hours ?? 48);
    const expiryHours =
      Number.isFinite(parsedExpiry) && parsedExpiry >= 1 ? Math.min(336, Math.round(parsedExpiry)) : 48;

    return {
      enabled,
      walletEnabled,
      maxOrderCents,
      maxPendingPerBuyer,
      allowedCountries,
      expiryHours,
      requireConfirmation: true,
    };
  }

  async updateStoreCodPolicy(params: {
    storeId: string;
    enabled: boolean;
    walletEnabled: boolean;
    maxOrderCents: number;
    maxPendingPerBuyer: number;
    allowedCountries: string[];
    expiryHours: number;
    userId?: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    await this.ensureStore(params.storeId);
    const entries: Array<[string, string]> = [
      ["cod_enabled", String(Boolean(params.enabled))],
      ["wallet_enabled", String(Boolean(params.walletEnabled))],
      ["cod_max_order_cents", String(Math.max(0, Math.round(params.maxOrderCents)))],
      ["cod_max_pending_per_buyer", String(Math.max(1, Math.min(20, Math.round(params.maxPendingPerBuyer))))],
      [
        "cod_allowed_countries",
        params.allowedCountries
          .map((c) => c.trim().toUpperCase())
          .filter((c) => /^[A-Z]{2}$/.test(c))
          .join(","),
      ],
      ["cod_expiry_hours", String(Math.max(1, Math.min(336, Math.round(params.expiryHours))))],
    ];

    for (const [key, value] of entries) {
      const [existing] = await db
        .select()
        .from(appSettingsTable)
        .where(and(eq(appSettingsTable.storeId, params.storeId), eq(appSettingsTable.key, key)))
        .limit(1);
      if (existing) {
        await db
          .update(appSettingsTable)
          .set({ value, updatedAt: new Date() })
          .where(and(eq(appSettingsTable.storeId, params.storeId), eq(appSettingsTable.key, key)));
      } else {
        await db.insert(appSettingsTable).values({
          id: randomUUID(),
          storeId: params.storeId,
          key,
          value,
          updatedAt: new Date(),
        });
      }
    }

    await this.logAudit({
      storeId: params.storeId,
      userId: params.userId,
      action: "COD_POLICY_UPDATED",
      provider: "cod",
      details: {
        enabled: params.enabled,
        walletEnabled: params.walletEnabled,
        maxOrderCents: params.maxOrderCents,
        maxPendingPerBuyer: params.maxPendingPerBuyer,
        allowedCountries: params.allowedCountries,
        expiryHours: params.expiryHours,
      },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return this.getStoreCodPolicy(params.storeId);
  }

  async initializeCheckout(params: InitializePaymentParams & { provider?: PaymentProviderType }): Promise<InitializePaymentResult> {
    if (!params.storeId) {
      throw Object.assign(new Error("Store ID is required to initialize checkout."), { statusCode: 400 });
    }
    const storeId = params.storeId;
    await this.ensureStore(storeId);
    const [store] = await db.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1);

    const configuredProviders = (store?.activePaymentProvider || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean) as PaymentProviderType[];

    const activeProviderName = params.provider || configuredProviders[0];
    if (!activeProviderName) {
      throw Object.assign(
        new Error("No payment gateway is connected for this store. Merchant must connect a payment provider before accepting online checkout."),
        { statusCode: 503 }
      );
    }

    const provider = this.getProvider(activeProviderName);
    const connection = await this.getDecryptedConnection(storeId, activeProviderName);

    // Fail closed: NEVER fall back to Looma platform credentials!
    if (!connection || connection.status !== "CONNECTED" || !connection.accessToken) {
      throw Object.assign(
        new Error(`Payment provider ${activeProviderName} is not connected for this store.`),
        { statusCode: 503 }
      );
    }

    const baseCurrency = (params.baseCurrency || store?.currency || "USD").toUpperCase();
    const initialCurrency = (params.currency || baseCurrency).toUpperCase();
    const txId = randomUUID();

    await db.insert(paymentTransactionsTable).values({
      id: txId,
      storeId,
      connectionId: connection.id,
      providerAccountId: connection.accountId || null,
      sessionId: (params.metadata?.sessionId as string) || "session-default",
      reference: params.reference,
      provider: activeProviderName,
      status: "pending",
      amount: params.amount,
      currency: baseCurrency,
      expectedSettlementAmount: params.amount,
      expectedSettlementCurrency: initialCurrency,
      email: params.customerEmail,
      callbackUrl: params.callbackUrl,
      metadata: params.metadata || {},
    });

    let result: InitializePaymentResult;
    try {
      result = await provider.initializePayment(storeId, connection, {
        ...params,
        baseCurrency,
        currency: initialCurrency,
        metadata: {
          ...(params.metadata || {}),
          storeName: store?.name || "Store",
        },
      });
    } catch (initErr) {
      await db.update(paymentTransactionsTable).set({
        status: "failed",
        updatedAt: new Date(),
      }).where(and(eq(paymentTransactionsTable.id, txId), eq(paymentTransactionsTable.storeId, storeId)));
      throw initErr;
    }

    await db.update(paymentTransactionsTable).set({
      providerTransactionId: result.providerTransactionId || null,
      providerAccountId: result.providerAccountId ?? connection.accountId ?? null,
      expectedSettlementAmount: result.chargedAmount ?? params.amount,
      expectedSettlementCurrency: (result.chargedCurrency || initialCurrency).toUpperCase(),
      rawResponse: result.raw,
      updatedAt: new Date(),
    }).where(and(eq(paymentTransactionsTable.id, txId), eq(paymentTransactionsTable.storeId, storeId)));

    await this.logAudit({
      storeId,
      action: "PAYMENT_INITIATED",
      provider: activeProviderName,
      details: {
        reference: params.reference,
        connectionId: connection.id,
        providerAccountId: result.providerAccountId ?? connection.accountId ?? null,
        amount: params.amount,
        currency: baseCurrency,
        expectedSettlementAmount: result.chargedAmount ?? params.amount,
        expectedSettlementCurrency: (result.chargedCurrency || initialCurrency).toUpperCase(),
      },
    });

    return result;
  }

  async verifyCheckout(params: VerifyPaymentParams): Promise<VerifyPaymentResult> {
    if (!params.storeId) {
      throw Object.assign(new Error("Store ID is required for transaction verification."), { statusCode: 400 });
    }
    const storeId = params.storeId;

    const [transaction] = await db.select().from(paymentTransactionsTable)
      .where(and(
        eq(paymentTransactionsTable.reference, params.reference),
        eq(paymentTransactionsTable.storeId, storeId)
      ))
      .limit(1);

    if (!transaction) {
      throw Object.assign(new Error("Transaction reference not found for this store."), { statusCode: 404 });
    }

    const providerName = transaction.provider as PaymentProviderType;
    const provider = this.getProvider(providerName);
    const connection = await this.getDecryptedConnection(storeId, providerName, {
      connectionId: transaction.connectionId || undefined,
      allowHistorical: true,
    });

    if (!connection || !connection.accessToken) {
      throw Object.assign(new Error("Store payment provider connection is unavailable for verification."), { statusCode: 503 });
    }

    const verification = await provider.verifyPayment(storeId, connection, {
      ...params,
      providerTransactionId: transaction.providerTransactionId || undefined,
    });

    const invariantCheck = validatePaymentVerificationInvariants(
      {
        reference: transaction.reference,
        storeId,
        amount: transaction.amount,
        currency: transaction.currency,
        expectedSettlementAmount: transaction.expectedSettlementAmount,
        expectedSettlementCurrency: transaction.expectedSettlementCurrency,
        providerAccountId: transaction.providerAccountId,
      },
      {
        success: verification.success,
        status: verification.status,
        reference: verification.reference,
        amount: verification.amount,
        currency: verification.currency,
        storeId: verification.storeId,
        providerAccountId: verification.providerAccountId ?? connection.accountId,
      }
    );

    if (!invariantCheck.ok) {
      await db.update(paymentTransactionsTable).set({
        status: transaction.status === "paid" ? "paid" : "failed",
        rawResponse: verification.raw,
        updatedAt: new Date(),
      }).where(and(eq(paymentTransactionsTable.id, transaction.id), eq(paymentTransactionsTable.storeId, storeId)));

      await this.logAudit({
        storeId,
        action: "PAYMENT_VERIFICATION_MISMATCH",
        provider: providerName,
        details: {
          reference: params.reference,
          reasons: invariantCheck.reasons,
          expectedAmount: invariantCheck.expectedAmount,
          expectedCurrency: invariantCheck.expectedCurrency,
          actualAmount: verification.amount,
          actualCurrency: verification.currency,
        },
      });

      return {
        ...verification,
        success: false,
        status: "verification_mismatch",
      };
    }

    await db.update(paymentTransactionsTable).set({
      status: "paid",
      providerTransactionId: verification.providerTransactionId || transaction.providerTransactionId,
      verifiedAt: new Date(),
      rawResponse: verification.raw,
      updatedAt: new Date(),
    }).where(and(eq(paymentTransactionsTable.id, transaction.id), eq(paymentTransactionsTable.storeId, storeId)));

    await this.logAudit({
      storeId,
      action: "PAYMENT_VERIFIED",
      provider: providerName,
      details: {
        reference: params.reference,
        success: true,
        amount: verification.amount,
        currency: verification.currency,
      },
    });

    return verification;
  }

  /**
   * Transactional, idempotent order + inventory + immutable financial ledger finalization.
   * Called by both synchronous GET /verify/:reference and asynchronous payment webhooks.
   */
  async finalizePaidTransactionTx(
    tx: any,
    storeId: string,
    reference: string
  ): Promise<FinalizedOrderResult> {
    const txQuery = tx.select().from(paymentTransactionsTable)
      .where(and(
        eq(paymentTransactionsTable.reference, reference),
        eq(paymentTransactionsTable.storeId, storeId)
      ))
      .limit(1);

    const [transaction] = typeof txQuery.for === "function"
      ? await txQuery.for("update")
      : await txQuery;

    if (!transaction) {
      throw Object.assign(new Error("Transaction record missing for store."), { statusCode: 404 });
    }
    if (transaction.status !== "paid") {
      throw Object.assign(new Error("Cannot finalize order for an unpaid transaction."), { statusCode: 402 });
    }

    if (transaction.orderId) {
      const [existingOrder] = await tx.select().from(ordersTable)
        .where(and(eq(ordersTable.id, transaction.orderId), eq(ordersTable.storeId, storeId)))
        .limit(1);
      if (existingOrder) {
        await this.recordCapturedLedgerTx(tx, storeId, transaction, existingOrder);
        return { order: existingOrder, alreadyFinalized: true };
      }
    }

    // Secondary idempotency check by (storeId, paymentReference)
    const [existingByRef] = await tx.select().from(ordersTable)
      .where(and(eq(ordersTable.storeId, storeId), eq(ordersTable.paymentReference, transaction.reference)))
      .limit(1);

    if (existingByRef) {
      await tx.update(paymentTransactionsTable).set({
        orderId: existingByRef.id,
        updatedAt: new Date(),
      }).where(and(eq(paymentTransactionsTable.id, transaction.id), eq(paymentTransactionsTable.storeId, storeId)));
      await this.recordCapturedLedgerTx(tx, storeId, transaction, existingByRef);
      return { order: existingByRef, alreadyFinalized: true };
    }

    const [storeRecord] = await tx.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1);
    const meta = (transaction.metadata || {}) as Record<string, any>;
    const metaItems = Array.isArray(meta.items) ? meta.items : [];

    const authoritativeItems: Array<{
      productId: string;
      variantId?: string;
      sku: string;
      name: string;
      qty: number;
      price: number;
    }> = [];
    let subtotal = 0;

    for (const item of metaItems) {
      const qty = Math.max(1, Number(item.quantity || item.qty || 1));
      const [product] = await tx.select().from(productsTable)
        .where(and(
          eq(productsTable.id, item.productId),
          eq(productsTable.status, "ACTIVE"),
          eq(productsTable.storeId, storeId)
        ))
        .limit(1);
      if (!product) {
        throw Object.assign(new Error(`Product ${item.productId} is no longer available.`), { statusCode: 409 });
      }

      if (item.variantId) {
        const [reservedVariant] = await tx.update(productVariantsTable)
          .set({
            stock: product.trackQuantity
              ? sql`${productVariantsTable.stock} - ${qty}`
              : sql`${productVariantsTable.stock}`,
          })
          .where(and(
            eq(productVariantsTable.id, item.variantId),
            eq(productVariantsTable.productId, product.id),
            eq(productVariantsTable.storeId, storeId),
            product.trackQuantity ? gte(productVariantsTable.stock, qty) : sql`true`
          ))
          .returning();
        if (!reservedVariant && product.trackQuantity) {
          throw Object.assign(new Error(`${product.name} selected variant has insufficient stock.`), { statusCode: 409 });
        }
      }

      const stockCondition = or(eq(productsTable.trackQuantity, false), gte(productsTable.stock, qty));
      const [reserved] = await tx.update(productsTable)
        .set({
          stock: product.trackQuantity
            ? sql`${productsTable.stock} - ${qty}`
            : sql`${productsTable.stock}`,
        })
        .where(and(eq(productsTable.id, product.id), eq(productsTable.storeId, storeId), stockCondition))
        .returning();

      if (!reserved) {
        throw Object.assign(new Error(`${product.name} has insufficient stock.`), { statusCode: 409 });
      }

      const unitPrice = Number(item.price || product.price || 0);
      subtotal += unitPrice * qty;
      authoritativeItems.push({
        productId: product.id,
        variantId: item.variantId || undefined,
        sku: item.sku || "",
        name: product.name,
        qty,
        price: unitPrice,
      });
    }

    let discount = 0;
    if (meta.couponCode) {
      const [coupon] = await tx.select().from(couponsTable)
        .where(and(eq(couponsTable.code, String(meta.couponCode).toUpperCase()), eq(couponsTable.storeId, storeId)))
        .limit(1);

      if (
        coupon &&
        coupon.active &&
        (!coupon.expiresAt || coupon.expiresAt > new Date()) &&
        subtotal >= Number(coupon.minOrderAmount)
      ) {
        // Atomic conditional increment enforces maxUses under concurrency
        const [claimedCoupon] = await tx.update(couponsTable)
          .set({ usedCount: sql`${couponsTable.usedCount} + 1`, updatedAt: new Date() })
          .where(and(
            eq(couponsTable.id, coupon.id),
            eq(couponsTable.storeId, storeId),
            or(isNull(couponsTable.maxUses), lt(couponsTable.usedCount, couponsTable.maxUses))
          ))
          .returning();

        if (claimedCoupon) {
          discount = coupon.discountType === "PERCENTAGE"
            ? Math.min(subtotal, Math.floor((subtotal * Number(coupon.discountValue)) / 100))
            : Math.min(subtotal, Number(coupon.discountValue));
        }
      }
    }

    const businessProfileId = meta.businessProfileId || storeRecord?.businessProfileId || null;
    const buyerFirebaseUid = typeof meta.buyerFirebaseUid === "string" ? meta.buyerFirebaseUid : null;
    const reservationExpiresAt = meta.reservationExpiresAt ? new Date(meta.reservationExpiresAt) : null;
    const shippingFee = Math.max(0, Number(meta.shippingFee || 0));

    const [created] = await tx.insert(ordersTable).values({
      id: randomUUID(),
      storeId,
      businessProfileId,
      buyerFirebaseUid,
      reservationExpiresAt,
      customerName: meta.customerName || "Customer",
      customerId: meta.customerId,
      customerEmail: meta.customerEmail || transaction.email,
      total: Math.max(0, subtotal + shippingFee - discount),
      shippingCents: Math.round(shippingFee * 100),
      paymentMethod: "card",
      note: typeof meta.note === "string" ? meta.note : "",
      status: "PROCESSING",
      paymentStatus: "PAID",
      paymentProvider: transaction.provider,
      paymentReference: transaction.reference,
      paidAt: new Date(),
      items: authoritativeItems,
      shippingAddress: meta.shippingAddress,
      billingAddress: meta.billingAddress,
    }).returning();

    if (authoritativeItems.length > 0) {
      await tx.insert(orderItemsTable).values(authoritativeItems.map((item) => ({
        id: randomUUID(),
        storeId,
        orderId: created.id,
        productId: item.productId,
        variantId: item.variantId || null,
        sku: item.sku || "",
        productName: item.name,
        unitPrice: item.price,
        quantity: item.qty,
        total: item.price * item.qty,
      })));
    }

    await tx.update(paymentTransactionsTable).set({
      status: "paid",
      orderId: created.id,
      verifiedAt: transaction.verifiedAt || new Date(),
      updatedAt: new Date(),
    }).where(and(eq(paymentTransactionsTable.id, transaction.id), eq(paymentTransactionsTable.storeId, storeId)));

    await this.recordCapturedLedgerTx(tx, storeId, transaction, created);

    if (transaction.sessionId) {
      await tx.delete(storeCartItemsTable).where(and(
        eq(storeCartItemsTable.sessionId, transaction.sessionId),
        eq(storeCartItemsTable.storeId, storeId)
      ));
    }

    for (const item of authoritativeItems) {
      await enqueueProductOutboxSnapshot(item.productId, storeId, "PRODUCT_STOCK_UPDATED", tx);
    }

    await enqueueOutboxEvent({
      aggregateType: "ORDER",
      aggregateId: created.id,
      storeId,
      eventType: "ORDER_CREATED",
      payload: {
        id: created.id,
        storeName: storeRecord?.name || "Looma Storefront",
        currency: (storeRecord?.currency || transaction.currency || "USD").toUpperCase(),
        businessProfileId,
        buyerFirebaseUid,
        customerName: created.customerName,
        total: created.total,
        status: created.status,
        paymentStatus: created.paymentStatus,
        paymentMethod: "card",
        paymentProvider: transaction.provider,
        paymentReference: transaction.reference,
      },
    }, tx);

    return { order: created, alreadyFinalized: false };
  }

  private async recordCapturedLedgerTx(
    tx: any,
    storeId: string,
    transaction: typeof paymentTransactionsTable.$inferSelect,
    order: typeof ordersTable.$inferSelect
  ): Promise<void> {
    const grossAmount = transaction.expectedSettlementAmount ?? transaction.amount;
    const currency = (transaction.expectedSettlementCurrency || transaction.currency || "USD").toUpperCase();
    const breakdown = computeCapturedLedgerBreakdown({
      grossAmount,
      commissionBps: Number(process.env.LOOMA_COMMISSION_BPS || 0),
    });

    await tx.insert(financialLedgerEntriesTable).values({
      id: randomUUID(),
      storeId,
      businessProfileId: order.businessProfileId || null,
      orderId: order.id,
      transactionId: transaction.id,
      provider: transaction.provider,
      providerReference: transaction.reference,
      entryType: "PAYMENT_CAPTURED",
      grossAmount: breakdown.grossAmount,
      loomaCommissionAmount: breakdown.loomaCommissionAmount,
      providerFeeAmount: breakdown.providerFeeAmount,
      refundAmount: breakdown.refundAmount,
      vendorPayableAmount: breakdown.vendorPayableAmount,
      settlementAmount: breakdown.settlementAmount,
      currency,
      settlementStatus: "PENDING",
      reconciliationStatus: "UNRECONCILED",
      idempotencyKey: `payment_captured:${transaction.reference}`,
      metadata: {
        reference: transaction.reference,
        providerAccountId: transaction.providerAccountId || null,
        providerTransactionId: transaction.providerTransactionId || null,
        baseAmount: transaction.amount,
        baseCurrency: transaction.currency,
      },
    }).onConflictDoNothing();
  }

  async finalizePaidTransaction(storeId: string, reference: string): Promise<FinalizedOrderResult> {
    try {
      const result = await db.transaction(async (tx) => this.finalizePaidTransactionTx(tx, storeId, reference));
      processPendingOutbox({ storeId }).catch(() => {});
      return result;
    } catch (err: any) {
      // Oversell protection: if a verified paid transaction fails inventory reservation (409),
      // trigger an automatic refund so the buyer is not left charged without an order.
      if (err?.statusCode === 409) {
        await this.handleOversellAutoRefund(storeId, reference, err?.message || "Insufficient stock after payment");
      }
      throw err;
    }
  }

  private async handleOversellAutoRefund(storeId: string, reference: string, reason: string): Promise<void> {
    try {
      const [tx] = await db
        .select()
        .from(paymentTransactionsTable)
        .where(and(eq(paymentTransactionsTable.reference, reference), eq(paymentTransactionsTable.storeId, storeId)))
        .limit(1);
      if (!tx || tx.status !== "paid" || tx.orderId) return;

      const meta = (tx.metadata || {}) as Record<string, any>;
      let autoRefunded = false;
      try {
        await this.processRefund({
          storeId,
          transactionId: tx.id,
          reference: tx.reference,
          providerTransactionId: tx.providerTransactionId || undefined,
          amount: tx.expectedSettlementAmount ?? tx.amount,
          currency: tx.expectedSettlementCurrency || tx.currency || "USD",
          reason: `Automatic oversell refund: ${reason}`,
        });
        autoRefunded = true;
      } catch (refundErr: any) {
        await db
          .update(paymentTransactionsTable)
          .set({ status: "refund_required", updatedAt: new Date() })
          .where(and(eq(paymentTransactionsTable.id, tx.id), eq(paymentTransactionsTable.storeId, storeId)));
        await this.logAudit({
          storeId,
          action: "OVERSELL_MANUAL_REFUND_REQUIRED",
          provider: tx.provider,
          details: { reference, reason, refundError: refundErr?.message || String(refundErr) },
        });
      }

      if (autoRefunded) {
        await this.logAudit({
          storeId,
          action: "OVERSELL_AUTO_REFUNDED",
          provider: tx.provider,
          details: { reference, reason },
        });
      }

      await enqueueOutboxEvent({
        aggregateType: "ORDER",
        aggregateId: reference,
        storeId,
        eventType: "OVERSELL_REFUND",
        payload: {
          id: reference,
          businessProfileId: meta.businessProfileId || null,
          buyerFirebaseUid: meta.buyerFirebaseUid || null,
          customerName: meta.customerName || "Customer",
          storeName: meta.storeName || "Looma Storefront",
          total: (tx.expectedSettlementAmount ?? tx.amount) / 100,
          currency: (tx.expectedSettlementCurrency || tx.currency || "USD").toUpperCase(),
          status: autoRefunded ? "REFUNDED" : "CANCELLED",
          paymentStatus: autoRefunded ? "REFUNDED" : "PENDING",
          mirrorOrder: false,
        },
      });
      processPendingOutbox({ storeId }).catch(() => {});
    } catch {
      // Never mask original 409 error
    }
  }

  async processRefund(params: RefundParams): Promise<RefundResult> {
    if (!params.storeId) {
      throw Object.assign(new Error("Store ID is required for refund transaction."), { statusCode: 400 });
    }
    const storeId = params.storeId;

    const [transaction] = await db.select().from(paymentTransactionsTable)
      .where(and(
        eq(paymentTransactionsTable.reference, params.reference),
        eq(paymentTransactionsTable.storeId, storeId)
      ))
      .limit(1);

    if (!transaction) {
      throw Object.assign(new Error("Transaction reference not found for this store."), { statusCode: 404 });
    }

    if (transaction.status === "refunded") {
      throw Object.assign(new Error("This transaction has already been fully refunded."), { statusCode: 409 });
    }
    if (transaction.status !== "paid" && transaction.status !== "partially_refunded") {
      throw Object.assign(
        new Error(`Only paid transactions can be refunded (current status: ${transaction.status}).`),
        { statusCode: 409 }
      );
    }

    const capturedAmount = transaction.expectedSettlementAmount ?? transaction.amount;
    const existingRefunds = await db
      .select({ amount: paymentRefundsTable.amount, status: paymentRefundsTable.status })
      .from(paymentRefundsTable)
      .where(and(eq(paymentRefundsTable.transactionId, transaction.id), eq(paymentRefundsTable.storeId, storeId)));

    const alreadyRefunded = existingRefunds
      .filter((r) => r.status !== "FAILED")
      .reduce((sum, r) => sum + Number(r.amount || 0), 0);
    const remainingRefundable = Math.max(0, capturedAmount - alreadyRefunded);

    if (remainingRefundable <= 0) {
      throw Object.assign(new Error("No refundable balance remains on this transaction."), { statusCode: 409 });
    }

    const requestedAmount = Math.round(params.amount || remainingRefundable);
    if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
      throw Object.assign(new Error("Refund amount must be greater than zero."), { statusCode: 400 });
    }
    if (requestedAmount > remainingRefundable) {
      throw Object.assign(
        new Error(
          `Refund amount (${requestedAmount}) exceeds remaining refundable balance (${remainingRefundable}).`
        ),
        { statusCode: 409 }
      );
    }

    const isFullRefund = alreadyRefunded + requestedAmount >= capturedAmount;

    const providerName = transaction.provider as PaymentProviderType;
    const provider = this.getProvider(providerName);
    const connection = await this.getDecryptedConnection(storeId, providerName, {
      connectionId: transaction.connectionId || undefined,
      allowHistorical: true,
    });

    if (!connection || !connection.accessToken) {
      throw Object.assign(new Error("Store payment provider credentials unavailable for refund."), { statusCode: 503 });
    }

    const refund = await provider.processRefund(storeId, connection, {
      ...params,
      amount: requestedAmount,
      currency: transaction.expectedSettlementCurrency || params.currency || transaction.currency,
      providerTransactionId: transaction.providerTransactionId || undefined,
    });

    let touchedRefundOrder = false;
    let notifyOrder: typeof ordersTable.$inferSelect | null = null;
    const [storeRecord] = await db.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1);

    await db.transaction(async (tx) => {
      await tx.insert(paymentRefundsTable).values({
        id: randomUUID(),
        storeId,
        transactionId: transaction.id,
        orderId: transaction.orderId,
        providerRefundId: refund.refundId,
        amount: refund.amount,
        currency: refund.currency,
        reason: params.reason,
        status: refund.status,
        rawResponse: refund.raw,
      });

      await tx.update(paymentTransactionsTable).set({
        status: isFullRefund ? "refunded" : "partially_refunded",
        updatedAt: new Date(),
      }).where(and(eq(paymentTransactionsTable.id, transaction.id), eq(paymentTransactionsTable.storeId, storeId)));

      let orderBusinessProfileId: string | null = null;
      if (transaction.orderId) {
        const [existingOrder] = await tx.select().from(ordersTable)
          .where(and(eq(ordersTable.id, transaction.orderId), eq(ordersTable.storeId, storeId)))
          .limit(1);

        if (existingOrder) {
          notifyOrder = existingOrder;
          orderBusinessProfileId = existingOrder.businessProfileId || null;
          const alreadyRestored =
            existingOrder.status === "CANCELLED" ||
            existingOrder.status === "REFUNDED" ||
            existingOrder.paymentStatus === "REFUNDED" ||
            existingOrder.paymentStatus === "FAILED";

          if (isFullRefund) {
            await tx.update(ordersTable).set({
              paymentStatus: "REFUNDED",
              status: "REFUNDED",
            }).where(and(eq(ordersTable.id, existingOrder.id), eq(ordersTable.storeId, storeId)));

            if (!alreadyRestored) {
              const touchedProducts = await restoreOrderInventoryTx(tx as any, existingOrder.id, storeId);
              for (const prodId of touchedProducts) {
                await enqueueProductOutboxSnapshot(prodId, storeId, "PRODUCT_UPSERTED", tx as any);
              }
            }
          }

          await enqueueOutboxEvent({
            aggregateType: "ORDER",
            aggregateId: existingOrder.id,
            storeId,
            eventType: "ORDER_UPDATED",
            payload: {
              id: existingOrder.id,
              storeName: storeRecord?.name || "Looma Storefront",
              currency: (refund.currency || transaction.currency || "USD").toUpperCase(),
              businessProfileId: existingOrder.businessProfileId,
              buyerFirebaseUid: existingOrder.buyerFirebaseUid,
              customerName: existingOrder.customerName,
              total: isFullRefund ? existingOrder.total : refund.amount / 100,
              status: isFullRefund ? "REFUNDED" : existingOrder.status,
              paymentStatus: isFullRefund ? "REFUNDED" : "PARTIALLY_REFUNDED",
              paymentMethod: "card",
              paymentProvider: providerName,
              paymentReference: transaction.reference,
            },
          }, tx as any);
          touchedRefundOrder = true;
        }
      }

      const refundBreakdown = computeRefundLedgerBreakdown({ refundAmount: refund.amount });
      await tx.insert(financialLedgerEntriesTable).values({
        id: randomUUID(),
        storeId,
        businessProfileId: orderBusinessProfileId,
        orderId: transaction.orderId || null,
        transactionId: transaction.id,
        provider: providerName,
        providerReference: refund.refundId || transaction.reference,
        entryType: "REFUND_ISSUED",
        grossAmount: refundBreakdown.grossAmount,
        loomaCommissionAmount: refundBreakdown.loomaCommissionAmount,
        providerFeeAmount: refundBreakdown.providerFeeAmount,
        refundAmount: refundBreakdown.refundAmount,
        vendorPayableAmount: refundBreakdown.vendorPayableAmount,
        settlementAmount: refundBreakdown.settlementAmount,
        currency: (refund.currency || transaction.currency || "USD").toUpperCase(),
        settlementStatus: "NOT_APPLICABLE",
        reconciliationStatus: "UNRECONCILED",
        idempotencyKey: `refund_issued:${refund.refundId}`,
        metadata: {
          reference: transaction.reference,
          providerAccountId: transaction.providerAccountId || connection.accountId || null,
          providerRefundId: refund.refundId,
          reason: params.reason || null,
          isPartial: !isFullRefund,
          issuedByUserId: params.userId || null,
        },
      }).onConflictDoNothing();
    });

    if (touchedRefundOrder) {
      processPendingOutbox({ storeId }).catch(() => {});
    }

    const recipientEmail = notifyOrder?.customerEmail || transaction.email;
    const recipientName = notifyOrder?.customerName || (transaction.metadata as any)?.customerName || "Customer";
    if (recipientEmail) {
      void dispatchOrderRefundNotifications({
        storeId,
        orderId: notifyOrder?.id || transaction.reference,
        customerName: recipientName,
        customerEmail: recipientEmail,
        refundAmountCents: refund.amount,
        currency: (refund.currency || transaction.currency || "USD").toUpperCase(),
        reason: params.reason,
        isPartial: !isFullRefund,
        refundReference: refund.refundId,
      });
    }

    await this.logAudit({
      storeId,
      userId: params.userId,
      action: "REFUND_CREATED",
      provider: providerName,
      details: {
        refundId: refund.refundId,
        reference: transaction.reference,
        amount: refund.amount,
        isPartial: !isFullRefund,
        reason: params.reason,
      },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return refund;
  }

  /**
   * Store-scoped, cryptographically verified, atomically idempotent webhook ingestion.
   * Never uses global platform secrets to verify vendor webhooks.
   * Finalizes orders, inventory, and financial ledger entries reliably even if customer closes browser.
   */
  async handleIncomingWebhook(
    providerName: PaymentProviderType,
    rawBody: string,
    signature: string | undefined,
    headers: Record<string, string | string[] | undefined>,
    explicitStoreId?: string
  ): Promise<WebhookEventResult> {
    const provider = this.getProvider(providerName);

    let resolvedStoreId = explicitStoreId?.trim() || "";
    let connection: DecryptedConnection | null = null;

    if (resolvedStoreId) {
      connection = await this.getDecryptedConnection(resolvedStoreId, providerName);
      if (!connection) {
        throw Object.assign(
          new Error(`No connected ${providerName} gateway configured for store ${resolvedStoreId}.`),
          { statusCode: 404 }
        );
      }
    } else if (providerName === "stripe") {
      // Only allow non-store-scoped Stripe Connect webhooks when Stripe's top-level account matches a single CONNECTED store
      let parsedAccount: string | undefined;
      try {
        const parsed = JSON.parse(rawBody) as { account?: string };
        if (typeof parsed.account === "string" && parsed.account.startsWith("acct_")) {
          parsedAccount = parsed.account;
        }
      } catch {
        throw Object.assign(new Error("Malformed webhook JSON payload."), { statusCode: 400 });
      }
      if (!parsedAccount) {
        throw Object.assign(
          new Error("Store-scoped webhook URL (/api/payments/webhooks/stripe/:storeId) is required."),
          { statusCode: 400 }
        );
      }
      const [acctRow] = await db.select().from(paymentProviderConnectionsTable)
        .where(and(
          eq(paymentProviderConnectionsTable.provider, "stripe"),
          eq(paymentProviderConnectionsTable.accountId, parsedAccount),
          eq(paymentProviderConnectionsTable.status, "CONNECTED")
        )).limit(1);
      if (!acctRow) {
        throw Object.assign(new Error("Unknown or disconnected Stripe Connect account."), { statusCode: 401 });
      }
      resolvedStoreId = acctRow.storeId;
      connection = await this.getDecryptedConnection(resolvedStoreId, "stripe", { connectionId: acctRow.id });
    } else if (providerName === "loomapay") {
      // Allow Looma Pay webhooks at either /webhooks/loomapay/:storeId or /webhooks/loomapay
      // by resolving store from metadata.storeId, transaction reference, or Looma-Account header
      let parsedPayload: Record<string, any> = {};
      try {
        parsedPayload = JSON.parse(rawBody) as Record<string, any>;
      } catch {
        throw Object.assign(new Error("Malformed webhook JSON payload."), { statusCode: 400 });
      }
      const dataObj = parsedPayload.data && typeof parsedPayload.data === "object"
        ? (parsedPayload.data as Record<string, any>)
        : parsedPayload;
      const metaObj = dataObj.metadata && typeof dataObj.metadata === "object"
        ? (dataObj.metadata as Record<string, any>)
        : {};
      const candidateStoreId = typeof metaObj.storeId === "string" ? metaObj.storeId.trim() : "";
      const candidateRef = typeof dataObj.reference === "string" ? dataObj.reference.trim() : "";
      const headerAccount =
        (typeof headers["looma-account"] === "string" ? headers["looma-account"] : undefined) ||
        (typeof headers["x-looma-account"] === "string" ? headers["x-looma-account"] : undefined) ||
        (typeof parsedPayload.looma_merchant_id === "string" ? parsedPayload.looma_merchant_id : undefined) ||
        (typeof parsedPayload.account === "string" ? parsedPayload.account : undefined);

      if (candidateStoreId) {
        resolvedStoreId = candidateStoreId;
        connection = await this.getDecryptedConnection(resolvedStoreId, "loomapay");
      }
      if (!connection && candidateRef) {
        const [txRow] = await db.select({ storeId: paymentTransactionsTable.storeId })
          .from(paymentTransactionsTable)
          .where(eq(paymentTransactionsTable.reference, candidateRef))
          .limit(1);
        if (txRow?.storeId) {
          resolvedStoreId = txRow.storeId;
          connection = await this.getDecryptedConnection(resolvedStoreId, "loomapay");
        }
      }
      if (!connection && headerAccount) {
        const [acctRow] = await db.select().from(paymentProviderConnectionsTable)
          .where(and(
            eq(paymentProviderConnectionsTable.provider, "loomapay"),
            eq(paymentProviderConnectionsTable.accountId, headerAccount.trim()),
            eq(paymentProviderConnectionsTable.status, "CONNECTED")
          )).limit(1);
        if (acctRow) {
          resolvedStoreId = acctRow.storeId;
          connection = await this.getDecryptedConnection(resolvedStoreId, "loomapay", { connectionId: acctRow.id });
        }
      }
      if (!resolvedStoreId || !connection) {
        throw Object.assign(
          new Error("Could not resolve connected store for Looma Pay webhook. Use /api/payments/webhooks/loomapay/:storeId or include metadata.storeId."),
          { statusCode: 400 }
        );
      }
    } else {
      throw Object.assign(
        new Error(`Store-scoped webhook URL (/api/payments/webhooks/${providerName}/:storeId) is required.`),
        { statusCode: 400 }
      );
    }

    if (!connection || connection.status !== "CONNECTED") {
      throw Object.assign(new Error("Payment gateway connection is disconnected or unavailable."), { statusCode: 401 });
    }

    // Resolve store-specific webhook signing secret
    const storeWebhookSecret =
      providerName === "paystack"
        ? (connection.webhookSecret || connection.accessToken || undefined)
        : providerName === "loomapay"
          ? (connection.webhookSecret || process.env.LOOMA_PAY_WEBHOOK_SECRET?.trim() || connection.accessToken || undefined)
          : (connection.webhookSecret || undefined);

    if (!storeWebhookSecret) {
      throw Object.assign(
        new Error(`Store webhook secret is not configured for ${providerName}.`),
        { statusCode: 401 }
      );
    }

    const eventResult = await provider.handleWebhook(rawBody, signature, headers, {
      secretOverride: storeWebhookSecret,
      expectedAccountId: connection.accountId,
      toleranceSeconds: DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
    });

    // Enforce store attribution consistency
    if (eventResult.storeId && eventResult.storeId !== resolvedStoreId) {
      throw Object.assign(
        new Error("Webhook payload storeId does not match target store endpoint."),
        { statusCode: 403 }
      );
    }

    // Atomic idempotent claim using unique (store_id, provider, event_id)
    const [insertedClaim] = await db.insert(paymentWebhookEventsTable).values({
      id: randomUUID(),
      storeId: resolvedStoreId,
      provider: providerName,
      eventId: eventResult.eventId,
      eventType: eventResult.eventType,
      signature: signature || null,
      payload: eventResult.raw,
      status: "PROCESSING",
    }).onConflictDoNothing().returning({ id: paymentWebhookEventsTable.id });

    let claimId = insertedClaim?.id;
    if (!claimId) {
      // Allow atomic retry ONLY if previous attempt FAILED
      const [retriedClaim] = await db.update(paymentWebhookEventsTable)
        .set({ status: "PROCESSING", error: null, updatedAt: new Date() })
        .where(and(
          eq(paymentWebhookEventsTable.storeId, resolvedStoreId),
          eq(paymentWebhookEventsTable.provider, providerName),
          eq(paymentWebhookEventsTable.eventId, eventResult.eventId),
          eq(paymentWebhookEventsTable.status, "FAILED")
        ))
        .returning({ id: paymentWebhookEventsTable.id });
      claimId = retriedClaim?.id;
    }

    if (!claimId) {
      return {
        ...eventResult,
        storeId: resolvedStoreId,
        duplicate: true,
      };
    }

    try {
      let existingTx: typeof paymentTransactionsTable.$inferSelect | undefined;
      if (eventResult.reference) {
        [existingTx] = await db.select().from(paymentTransactionsTable)
          .where(and(
            eq(paymentTransactionsTable.reference, eventResult.reference),
            eq(paymentTransactionsTable.storeId, resolvedStoreId)
          ))
          .limit(1);
      }

      let shouldFlushOutbox = false;
      if (existingTx) {
        if (eventResult.status === "paid") {
          const invariantCheck = validatePaymentVerificationInvariants(
            {
              reference: existingTx.reference,
              storeId: resolvedStoreId,
              amount: existingTx.amount,
              currency: existingTx.currency,
              expectedSettlementAmount: existingTx.expectedSettlementAmount,
              expectedSettlementCurrency: existingTx.expectedSettlementCurrency,
              providerAccountId: existingTx.providerAccountId,
            },
            {
              success: true,
              status: "paid",
              reference: eventResult.reference || "",
              amount: eventResult.amount || 0,
              currency: eventResult.currency || "",
              storeId: eventResult.storeId || resolvedStoreId,
              providerAccountId: eventResult.providerAccountId ?? connection.accountId,
            }
          );

          if (!invariantCheck.ok) {
            await db.update(paymentWebhookEventsTable).set({
              status: "REJECTED",
              error: invariantCheck.reasons.join("; "),
              processedAt: new Date(),
              updatedAt: new Date(),
            }).where(eq(paymentWebhookEventsTable.id, claimId));

            await this.logAudit({
              storeId: resolvedStoreId,
              action: "WEBHOOK_VERIFICATION_MISMATCH",
              provider: providerName,
              details: {
                eventId: eventResult.eventId,
                reference: existingTx.reference,
                reasons: invariantCheck.reasons,
              },
            });

            return { ...eventResult, storeId: resolvedStoreId, handled: false };
          }
        }

        let webhookFinalizedOrder: typeof ordersTable.$inferSelect | null = null;
        let webhookRefundedOrder: typeof ordersTable.$inferSelect | null = null;
        const [storeRecord] = await db.select().from(storesTable).where(eq(storesTable.id, resolvedStoreId)).limit(1);

        await db.transaction(async (tx) => {
          await tx.update(paymentTransactionsTable).set({
            status: eventResult.status === "disputed" ? "disputed" : eventResult.status,
            providerTransactionId: eventResult.providerTransactionId || existingTx!.providerTransactionId,
            verifiedAt: eventResult.status === "paid" ? new Date() : existingTx!.verifiedAt,
            updatedAt: new Date(),
          }).where(and(
            eq(paymentTransactionsTable.id, existingTx!.id),
            eq(paymentTransactionsTable.storeId, resolvedStoreId)
          ));

          if (eventResult.status === "paid") {
            const finalized = await this.finalizePaidTransactionTx(tx, resolvedStoreId, existingTx!.reference);
            if (!finalized.alreadyFinalized) {
              webhookFinalizedOrder = finalized.order;
            }
            shouldFlushOutbox = true;
          } else if (eventResult.status === "disputed") {
            await tx.insert(financialLedgerEntriesTable).values({
              id: randomUUID(),
              storeId: resolvedStoreId,
              businessProfileId: storeRecord?.businessProfileId || null,
              orderId: existingTx!.orderId || null,
              transactionId: existingTx!.id,
              provider: providerName,
              providerReference: eventResult.providerTransactionId || eventResult.eventId,
              entryType: "DISPUTE_OPENED",
              grossAmount: 0,
              loomaCommissionAmount: 0,
              providerFeeAmount: 0,
              refundAmount: eventResult.amount || existingTx!.expectedSettlementAmount || existingTx!.amount,
              vendorPayableAmount: -(eventResult.amount || existingTx!.expectedSettlementAmount || existingTx!.amount),
              settlementAmount: -(eventResult.amount || existingTx!.expectedSettlementAmount || existingTx!.amount),
              currency: (eventResult.currency || existingTx!.currency || "USD").toUpperCase(),
              settlementStatus: "ON_HOLD",
              reconciliationStatus: "DISPUTED",
              idempotencyKey: `webhook_dispute:${providerName}:${eventResult.eventId}`,
              metadata: {
                eventType: eventResult.eventType,
                reference: existingTx!.reference,
              },
            }).onConflictDoNothing();

            await enqueueOutboxEvent({
              aggregateType: "ORDER",
              aggregateId: existingTx!.orderId || existingTx!.reference,
              storeId: resolvedStoreId,
              eventType: "ORDER_DISPUTED",
              payload: {
                id: existingTx!.orderId || existingTx!.reference,
                storeName: storeRecord?.name || "Looma Storefront",
                businessProfileId: storeRecord?.businessProfileId || null,
                customerName: (existingTx!.metadata as any)?.customerName || existingTx!.email,
                total: (eventResult.amount || existingTx!.amount) / 100,
                currency: (eventResult.currency || existingTx!.currency || "USD").toUpperCase(),
                status: "DISPUTED",
                paymentStatus: "DISPUTED",
                mirrorOrder: false,
              },
            }, tx as any);
            shouldFlushOutbox = true;
          } else if (existingTx!.orderId) {
            const [existingOrder] = await tx.select().from(ordersTable)
              .where(and(eq(ordersTable.id, existingTx!.orderId), eq(ordersTable.storeId, resolvedStoreId)))
              .limit(1);

            if (existingOrder) {
              const alreadyRestored =
                existingOrder.status === "CANCELLED" ||
                existingOrder.status === "REFUNDED" ||
                existingOrder.paymentStatus === "REFUNDED" ||
                existingOrder.paymentStatus === "FAILED";

              if (eventResult.status === "failed") {
                await tx.update(ordersTable).set({
                  paymentStatus: "FAILED",
                  status: "CANCELLED",
                }).where(and(eq(ordersTable.id, existingOrder.id), eq(ordersTable.storeId, resolvedStoreId)));
                if (!alreadyRestored) {
                  const touchedProducts = await restoreOrderInventoryTx(tx as any, existingOrder.id, resolvedStoreId);
                  for (const prodId of touchedProducts) {
                    await enqueueProductOutboxSnapshot(prodId, resolvedStoreId, "PRODUCT_UPSERTED", tx as any);
                  }
                }
                shouldFlushOutbox = true;
              } else if (eventResult.status === "refunded") {
                webhookRefundedOrder = existingOrder;
                await tx.update(ordersTable).set({
                  paymentStatus: "REFUNDED",
                  status: "REFUNDED",
                }).where(and(eq(ordersTable.id, existingOrder.id), eq(ordersTable.storeId, resolvedStoreId)));
                if (!alreadyRestored) {
                  const touchedProducts = await restoreOrderInventoryTx(tx as any, existingOrder.id, resolvedStoreId);
                  for (const prodId of touchedProducts) {
                    await enqueueProductOutboxSnapshot(prodId, resolvedStoreId, "PRODUCT_UPSERTED", tx as any);
                  }
                }
                const refundBreakdown = computeRefundLedgerBreakdown({
                  refundAmount: eventResult.amount || existingTx!.expectedSettlementAmount || existingTx!.amount,
                });
                await tx.insert(financialLedgerEntriesTable).values({
                  id: randomUUID(),
                  storeId: resolvedStoreId,
                  businessProfileId: existingOrder.businessProfileId || null,
                  orderId: existingOrder.id,
                  transactionId: existingTx!.id,
                  provider: providerName,
                  providerReference: eventResult.providerTransactionId || eventResult.eventId,
                  entryType: "REFUND_ISSUED",
                  grossAmount: refundBreakdown.grossAmount,
                  loomaCommissionAmount: refundBreakdown.loomaCommissionAmount,
                  providerFeeAmount: refundBreakdown.providerFeeAmount,
                  refundAmount: refundBreakdown.refundAmount,
                  vendorPayableAmount: refundBreakdown.vendorPayableAmount,
                  settlementAmount: refundBreakdown.settlementAmount,
                  currency: (eventResult.currency || existingTx!.currency || "USD").toUpperCase(),
                  settlementStatus: "NOT_APPLICABLE",
                  reconciliationStatus: "UNRECONCILED",
                  idempotencyKey: `webhook_refund:${providerName}:${eventResult.eventId}`,
                  metadata: {
                    eventType: eventResult.eventType,
                    reference: existingTx!.reference,
                    providerAccountId: existingTx!.providerAccountId || connection!.accountId || null,
                    providerTransactionId: eventResult.providerTransactionId || eventResult.eventId,
                  },
                }).onConflictDoNothing();
                await enqueueOutboxEvent({
                  aggregateType: "ORDER",
                  aggregateId: existingOrder.id,
                  storeId: resolvedStoreId,
                  eventType: "ORDER_UPDATED",
                  payload: {
                    id: existingOrder.id,
                    storeName: storeRecord?.name || "Looma Storefront",
                    currency: (eventResult.currency || existingTx!.currency || "USD").toUpperCase(),
                    businessProfileId: existingOrder.businessProfileId,
                    buyerFirebaseUid: existingOrder.buyerFirebaseUid,
                    customerName: existingOrder.customerName,
                    total: existingOrder.total,
                    status: "REFUNDED",
                    paymentStatus: "REFUNDED",
                    paymentMethod: "card",
                    paymentProvider: providerName,
                    paymentReference: existingTx!.reference,
                  },
                }, tx as any);
                shouldFlushOutbox = true;
              }
            }
          }
        });

        if (shouldFlushOutbox) {
          processPendingOutbox({ storeId: resolvedStoreId }).catch(() => {});
        }

        // Send buyer confirmation receipt if webhook finalized the order (e.g., buyer closed tab after paying)
        if (webhookFinalizedOrder) {
          const ord = webhookFinalizedOrder as typeof ordersTable.$inferSelect;
          void dispatchOrderConfirmationNotifications({
            id: ord.id,
            storeId: resolvedStoreId,
            customerName: ord.customerName,
            customerEmail: ord.customerEmail,
            total: ord.total,
            status: ord.status,
            paymentMethod: ord.paymentMethod || "card",
            paymentReference: ord.paymentReference || existingTx!.reference,
            currency: (storeRecord?.currency || existingTx!.currency || "USD").toUpperCase(),
            items: ord.items,
            shippingAddress: ord.shippingAddress,
          });
        }
        if (webhookRefundedOrder) {
          const ord = webhookRefundedOrder as typeof ordersTable.$inferSelect;
          void dispatchOrderRefundNotifications({
            storeId: resolvedStoreId,
            orderId: ord.id,
            customerName: ord.customerName,
            customerEmail: ord.customerEmail,
            refundAmountCents: eventResult.amount || existingTx!.expectedSettlementAmount || existingTx!.amount,
            currency: (eventResult.currency || existingTx!.currency || "USD").toUpperCase(),
            refundReference: eventResult.providerTransactionId || eventResult.eventId,
          });
        }
      }

      await db.update(paymentWebhookEventsTable).set({
        status: "PROCESSED",
        processedAt: new Date(),
        updatedAt: new Date(),
      }).where(eq(paymentWebhookEventsTable.id, claimId));

      await this.logAudit({
        storeId: resolvedStoreId,
        action: eventResult.status === "disputed" ? "DISPUTE_OPENED" : "WEBHOOK_PROCESSED",
        provider: providerName,
        details: { eventId: eventResult.eventId, eventType: eventResult.eventType, status: eventResult.status },
      });

      return { ...eventResult, storeId: resolvedStoreId };
    } catch (procErr: any) {
      await db.update(paymentWebhookEventsTable).set({
        status: "FAILED",
        error: String(procErr?.message || procErr || "Webhook processing failed"),
        updatedAt: new Date(),
      }).where(eq(paymentWebhookEventsTable.id, claimId));

      throw Object.assign(
        new Error(procErr?.message || "Webhook processing failed."),
        { statusCode: procErr?.statusCode && procErr.statusCode >= 400 && procErr.statusCode < 500 ? procErr.statusCode : 500 }
      );
    }
  }

  async reconcileLedgerEntry(params: {
    storeId: string;
    entryId: string;
    settlementStatus?: string;
    reconciliationStatus?: string;
    userId?: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const [existing] = await db
      .select()
      .from(financialLedgerEntriesTable)
      .where(and(eq(financialLedgerEntriesTable.id, params.entryId), eq(financialLedgerEntriesTable.storeId, params.storeId)))
      .limit(1);
    if (!existing) {
      throw Object.assign(new Error("Ledger entry not found."), { statusCode: 404 });
    }

    const nextSettlement = params.settlementStatus || "SETTLED";
    const nextRecon = params.reconciliationStatus || "RECONCILED";

    const [updated] = await db
      .update(financialLedgerEntriesTable)
      .set({
        settlementStatus: nextSettlement,
        reconciliationStatus: nextRecon,
      })
      .where(and(eq(financialLedgerEntriesTable.id, params.entryId), eq(financialLedgerEntriesTable.storeId, params.storeId)))
      .returning();

    await this.logAudit({
      storeId: params.storeId,
      userId: params.userId,
      action: "LEDGER_RECONCILED",
      provider: existing.provider,
      details: { entryId: params.entryId, settlementStatus: nextSettlement, reconciliationStatus: nextRecon },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return updated;
  }

  /**
   * Scheduled maintenance job:
   * 1. Marks abandoned pending online payment transactions (> 2 hours old) as expired.
   * 2. Auto-cancels unconfirmed PENDING COD/Wallet orders past the store's cod_expiry_hours
   *    and atomically restores their reserved inventory.
   */
  async expireStaleTransactionsAndOrders(): Promise<{ expiredTransactions: number; expiredCodOrders: number }> {
    const txCutoff = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const expiredTxRows = await db
      .update(paymentTransactionsTable)
      .set({ status: "expired", updatedAt: new Date() })
      .where(and(eq(paymentTransactionsTable.status, "pending"), lt(paymentTransactionsTable.createdAt, txCutoff)))
      .returning({ id: paymentTransactionsTable.id })
      .catch(() => []);

    let expiredCodOrders = 0;
    const candidateCodOrders = await db
      .select()
      .from(ordersTable)
      .where(
        and(
          eq(ordersTable.status, "PENDING"),
          eq(ordersTable.paymentStatus, "PENDING"),
          inArray(ordersTable.paymentMethod, ["cod", "wallet"])
        )
      )
      .limit(100)
      .catch(() => []);

    const policyByStore = new Map<string, number>();
    for (const ord of candidateCodOrders) {
      let expiryHours = policyByStore.get(ord.storeId);
      if (expiryHours === undefined) {
        const policy = await this.getStoreCodPolicy(ord.storeId);
        expiryHours = policy.expiryHours;
        policyByStore.set(ord.storeId, expiryHours);
      }
      const createdMs = new Date(ord.createdAt).getTime();
      if (!Number.isFinite(createdMs) || Date.now() - createdMs < expiryHours * 60 * 60 * 1000) {
        continue;
      }

      try {
        await db.transaction(async (tx) => {
          const [cancelled] = await tx
            .update(ordersTable)
            .set({ status: "CANCELLED" })
            .where(and(eq(ordersTable.id, ord.id), eq(ordersTable.storeId, ord.storeId), eq(ordersTable.status, "PENDING")))
            .returning();
          if (!cancelled) return;

          const touchedProducts = await restoreOrderInventoryTx(tx as any, ord.id, ord.storeId);
          for (const prodId of touchedProducts) {
            await enqueueProductOutboxSnapshot(prodId, ord.storeId, "PRODUCT_UPSERTED", tx as any);
          }

          await enqueueOutboxEvent({
            aggregateType: "ORDER",
            aggregateId: ord.id,
            storeId: ord.storeId,
            eventType: "ORDER_UPDATED",
            payload: {
              id: ord.id,
              businessProfileId: ord.businessProfileId,
              buyerFirebaseUid: ord.buyerFirebaseUid,
              customerName: ord.customerName,
              total: ord.total,
              status: "CANCELLED",
              paymentStatus: "PENDING",
              paymentMethod: ord.paymentMethod,
            },
          }, tx as any);
          expiredCodOrders += 1;
        });
        processPendingOutbox({ storeId: ord.storeId }).catch(() => {});
      } catch {
        // Continue expiring remaining stale orders
      }
    }

    return {
      expiredTransactions: expiredTxRows.length,
      expiredCodOrders,
    };
  }
}

export const paymentService = new PaymentService();
