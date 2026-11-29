import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { AddressInfo } from "node:net";
import { createHash, randomUUID } from "node:crypto";

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "commerce-audit-regression-"));
const dbFilePath = path.join(tmpDir, "db.json");

const initialDb = {
  stores: [
    {
      id: "store-test-1",
      slug: "atelier-one",
      name: "Atelier One",
      businessProfileId: "bp-test-1",
      ownerFirebaseUid: "owner-uid-1",
      status: "active",
      isPublished: true,
      publishStatus: "PUBLISHED",
      publishableKey: "pk_test_one",
      secretKeyHash: "hash_sk_1",
      currency: "USD",
      planTier: "enterprise",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "store-test-2",
      slug: "maison-two",
      name: "Maison Two",
      businessProfileId: "bp-test-2",
      ownerFirebaseUid: "owner-uid-2",
      status: "active",
      isPublished: true,
      publishStatus: "PUBLISHED",
      publishableKey: "pk_test_two",
      secretKeyHash: "hash_sk_2",
      currency: "USD",
      planTier: "enterprise",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
  users: [],
  sessions: [],
  team_members: [],
  commerce_sso_codes: [],
  auth_rate_limits: [],
  app_settings: [],
  commerce_sync_outbox: [],
  products: [],
  product_variants: [],
  categories: [],
  orders: [],
  order_items: [],
  payment_transactions: [],
  coupons: [],
  blog_posts: [],
  media_items: [],
  api_keys: [],
  newsletter_campaigns: [],
  newsletter_subscribers: [],
  payment_provider_connections: [],
  reviews: [],
  user_push_tokens: [],
  messages: [],
  channel_credentials: [],
  channel_configs: [],
  channel_event_logs: [],
  channel_webhooks: [],
};

fs.writeFileSync(dbFilePath, JSON.stringify(initialDb, null, 2), "utf8");

delete process.env.DATABASE_URL;
process.env.DB_FALLBACK_FILE = dbFilePath;
process.env.COMMERCE_INTERNAL_SSO_SECRET = "regression_internal_sso_secret_12345";
process.env.CREDENTIAL_ENCRYPTION_KEY = "abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789";
process.env.LOOMA_APP_URL = "https://looma.prigidcollection.workers.dev";
process.env.VITE_FIREBASE_PROJECT_ID = "looma-test-project";
process.env.VITE_FIREBASE_API_KEY = "test-firebase-api-key";
delete process.env.SMTP_HOST;
delete process.env.SMTP_USER;
delete process.env.SMTP_PASS;
delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

function sha256Hex(v: string) {
  return createHash("sha256").update(v).digest("hex");
}

test("Production Deployment Audit Regression Suite", async () => {
  const { default: app } = await import("../app");
  const {
    db,
    sessionsTable,
    commerceSyncOutboxTable,
    productsTable,
    paymentTransactionsTable,
    channelEventLogsTable,
  } = await import("@workspace/db");
  const { encryptSecret } = await import("./channels");
  const { checkAndEmitLowStock } = await import("./low-stock");
  const { finalizePaidTransaction } = await import("./store");
  const { eq } = await import("drizzle-orm");

  const server = await new Promise<import("node:http").Server>((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  // Intercept external Graph API / Firestore mail fetches deterministically
  const originalFetch = globalThis.fetch;
  const interceptedWaPayloads: Array<{ url: string; body: any }> = [];
  const interceptedMailWrites: Array<{ url: string; body: any }> = [];
  let simulateFirestore403 = false;

  globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;

    if (url.startsWith("https://graph.facebook.com/")) {
      const parsedBody = init?.body ? JSON.parse(String(init.body)) : null;
      interceptedWaPayloads.push({ url, body: parsedBody });
      return new Response(
        JSON.stringify({ messaging_product: "whatsapp", messages: [{ id: `wamid.${randomUUID()}` }] }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    if (url.includes("firestore.googleapis.com") && url.includes("/documents/mail")) {
      const parsedBody = init?.body ? JSON.parse(String(init.body)) : null;
      if (init?.method === "POST") {
        if (simulateFirestore403) {
          return new Response(
            JSON.stringify({ error: { code: 403, message: "Missing or insufficient permissions." } }),
            { status: 403, headers: { "Content-Type": "application/json" } }
          );
        }
        interceptedMailWrites.push({ url, body: parsedBody });
        const docName = `projects/looma-test-project/databases/(default)/documents/mail/${randomUUID()}`;
        return new Response(
          JSON.stringify({ name: docName, fields: parsedBody?.fields || {} }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (!init?.method || init.method === "GET") {
        return new Response(
          JSON.stringify({
            name: url,
            fields: {
              delivery: {
                mapValue: {
                  fields: {
                    state: { stringValue: "SUCCESS" },
                  },
                },
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
    }

    return originalFetch(input, init);
  }) as typeof fetch;

  async function issueAndExchangeSso(params: {
    businessProfileId: string;
    firebaseUid: string;
    email: string;
    role: string;
  }) {
    const issueRes = await originalFetch(`${baseUrl}/api/internal/sso/issue-code`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Looma-Internal-Secret": "regression_internal_sso_secret_12345",
      },
      body: JSON.stringify(params),
    });
    assert.equal(issueRes.status, 201);
    const { code } = (await issueRes.json()) as { code: string };
    const exRes = await originalFetch(`${baseUrl}/api/auth/looma/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    assert.equal(exRes.status, 200);
    return (await exRes.json()) as {
      ok: boolean;
      sessionToken: string;
      storeId: string;
      user: { id: string; email: string; role: string; teamRole: string };
    };
  }

  try {
    // ── 1. Favicon, Service Worker & Missing Asset Checks ─────────────────────
    for (const favPath of ["/favicon.svg", "/seller/favicon.svg"]) {
      const res = await originalFetch(`${baseUrl}${favPath}`);
      assert.equal(res.status, 200, `${favPath} should return 200`);
      assert.match(res.headers.get("content-type") || "", /image\/svg\+xml/i);
      const body = await res.text();
      assert.match(body, /<svg/i);
    }

    for (const swPath of ["/sw.js", "/seller/sw.js"]) {
      const res = await originalFetch(`${baseUrl}${swPath}`);
      assert.equal(res.status, 200, `${swPath} should return 200`);
      assert.match(res.headers.get("content-type") || "", /javascript/i);
      const body = await res.text();
      assert.match(body, /unregister/i);
    }

    const missingAssetRes = await originalFetch(`${baseUrl}/seller/assets/does-not-exist.js`);
    assert.equal(missingAssetRes.status, 404);

    // ── 2. Auth Persistence, Case-Insensitive Lookup & Logout ─────────────────
    const unauthMe = await originalFetch(`${baseUrl}/api/auth/me`);
    assert.equal(unauthMe.status, 401);

    const owner1 = await issueAndExchangeSso({
      businessProfileId: "bp-test-1",
      firebaseUid: "owner-uid-1",
      email: "Owner.One@Example.COM",
      role: "OWNER",
    });
    assert.equal(owner1.storeId, "store-test-1");
    assert.equal(owner1.user.teamRole, "Owner");

    // Set idleExpiresAt closer to expiry and ensure GET /api/auth/me slides it forward
    const owner1Hash = sha256Hex(owner1.sessionToken);
    const soonIdle = new Date(Date.now() + 60_000);
    await db.update(sessionsTable).set({ idleExpiresAt: soonIdle }).where(eq(sessionsTable.token, owner1Hash));

    const meRes = await originalFetch(`${baseUrl}/api/auth/me`, {
      headers: { "X-Seller-Token": owner1.sessionToken },
    });
    assert.equal(meRes.status, 200);
    const meData = (await meRes.json()) as { teamRole: string; storeId: string };
    assert.equal(meData.teamRole, "Owner");
    assert.equal(meData.storeId, "store-test-1");

    // Wait brief tick for async idle slide write
    await new Promise((r) => setTimeout(r, 40));
    const [updatedSess] = await db.select().from(sessionsTable).where(eq(sessionsTable.token, owner1Hash)).limit(1);
    assert.ok(updatedSess?.idleExpiresAt);
    assert.ok(new Date(updatedSess.idleExpiresAt!).getTime() > soonIdle.getTime() + 10_000);

    // Editor & Owner RBAC on settings/products
    const editor1 = await issueAndExchangeSso({
      businessProfileId: "bp-test-1",
      firebaseUid: "editor-uid-1",
      email: "editor.one@example.com",
      role: "EDITOR",
    });
    assert.equal(editor1.user.teamRole, "Editor");

    const editorWriteSettings = await originalFetch(`${baseUrl}/api/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Seller-Token": editor1.sessionToken },
      body: JSON.stringify({ store_name: "Hacked Name" }),
    });
    assert.equal(editorWriteSettings.status, 403);

    const logoutEd = await originalFetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { "X-Seller-Token": editor1.sessionToken },
    });
    assert.equal(logoutEd.status, 200);
    const edMeAfterLogout = await originalFetch(`${baseUrl}/api/auth/me`, {
      headers: { "X-Seller-Token": editor1.sessionToken },
    });
    assert.equal(edMeAfterLogout.status, 401);

    // ── 3. Store-Specific Product Creation & Marketplace Sync Outbox ──────────
    const createProd1 = await originalFetch(`${baseUrl}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Seller-Token": owner1.sessionToken },
      body: JSON.stringify({
        name: "Kente Silk Coat",
        price: 420,
        stock: 2,
        trackQuantity: true,
        status: "ACTIVE",
        description: "Handwoven bespoke coat",
      }),
    });
    assert.equal(createProd1.status, 201);
    const prod1 = (await createProd1.json()) as { id: string; storeId: string; name: string };
    assert.equal(prod1.storeId, "store-test-1");

    const outboxRows = await db.select().from(commerceSyncOutboxTable);
    const prodOutbox = outboxRows.find((r) => r.aggregateId === prod1.id && r.storeId === "store-test-1");
    assert.ok(prodOutbox, "Product upsert outbox event should be enqueued for store-test-1");
    assert.equal(prodOutbox.eventType, "PRODUCT_UPSERTED");

    const mpRes = await originalFetch(`${baseUrl}/api/marketplace/products`);
    assert.equal(mpRes.status, 200);
    const mpJson = (await mpRes.json()) as { products: Array<{ id: string; storeId: string; name: string }> };
    assert.ok(mpJson.products.some((p) => p.id === prod1.id && p.storeId === "store-test-1"));

    // ── 4. Multi-Store Isolation (Products, CRM Chat & Webhooks) ──────────────
    const owner2 = await issueAndExchangeSso({
      businessProfileId: "bp-test-2",
      firebaseUid: "owner-uid-2",
      email: "owner.two@example.com",
      role: "OWNER",
    });
    assert.equal(owner2.storeId, "store-test-2");

    // Store 2 creates its own product
    const createProd2 = await originalFetch(`${baseUrl}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Seller-Token": owner2.sessionToken },
      body: JSON.stringify({
        name: "Maison Linen Tunic",
        price: 180,
        stock: 25,
        trackQuantity: true,
        status: "ACTIVE",
        description: "Linen tunic",
      }),
    });
    assert.equal(createProd2.status, 201);
    const prod2 = (await createProd2.json()) as { id: string };

    // Store 2 lists products -> sees only prod2, NOT prod1
    const store2List = (await (
      await originalFetch(`${baseUrl}/api/products`, { headers: { "X-Seller-Token": owner2.sessionToken } })
    ).json()) as Array<{ id: string }>;
    assert.equal(store2List.some((p) => p.id === prod2.id), true);
    assert.equal(store2List.some((p) => p.id === prod1.id), false);

    // Store 2 cannot mutate Store 1's product
    const crossEdit = await originalFetch(`${baseUrl}/api/products/${prod1.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Seller-Token": owner2.sessionToken },
      body: JSON.stringify({ name: "Cross Store Hijack" }),
    });
    assert.equal(crossEdit.status, 404);

    // CRM Chat isolation + WhatsApp phone validation in chat POST
    const chatPost1 = await originalFetch(`${baseUrl}/api/chat/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Seller-Token": owner1.sessionToken },
      body: JSON.stringify({
        threadId: "whatsapp_14155550111",
        text: "Hello from Atelier One",
        channel: "whatsapp",
        customerName: "VIP One",
        phone: "+14155550111",
      }),
    });
    assert.equal(chatPost1.status, 201);

    const store2Chat = (await (
      await originalFetch(`${baseUrl}/api/chat/messages`, { headers: { "X-Seller-Token": owner2.sessionToken } })
    ).json()) as Array<{ text: string }>;
    assert.equal(store2Chat.some((m) => m.text === "Hello from Atelier One"), false);

    const store2ChatHealth = (await (
      await originalFetch(`${baseUrl}/api/chat/health`, { headers: { "X-Seller-Token": owner2.sessionToken } })
    ).json()) as { ok: boolean; count: number };
    assert.equal(store2ChatHealth.ok, true);
    assert.equal(store2ChatHealth.count, 0);

    // DHL Webhook rejects unmapped requests and maps valid storeSlug strictly
    const unmappedDhl = await originalFetch(`${baseUrl}/api/shipping/dhl/webhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventCode: "PU" }),
    });
    assert.equal(unmappedDhl.status, 400);

    const mappedDhl = await originalFetch(`${baseUrl}/api/shipping/dhl/webhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storeSlug: "atelier-one", eventCode: "OK" }),
    });
    assert.equal(mappedDhl.status, 200);
    const mappedDhlJson = (await mappedDhl.json()) as { storeId: string };
    assert.equal(mappedDhlJson.storeId, "store-test-1");

    // ── 5. Email & WhatsApp Notification Routing + Honest Failures ──────────
    // Configure Store 1 WhatsApp credentials (encrypted) and notification recipients
    const waCredsRes = await originalFetch(`${baseUrl}/api/channels/credentials/whatsapp`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Seller-Token": owner1.sessionToken },
      body: JSON.stringify({
        phone_number_id: "100200300400",
        waba_id: "500600700",
        system_access_token: "test_wa_access_token_xyz",
      }),
    });
    assert.equal(waCredsRes.status, 200);

    // Save Store 1 settings (store_email, low_stock_alert_email, store_whatsapp_phone)
    const saveSettings1 = await originalFetch(`${baseUrl}/api/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Seller-Token": owner1.sessionToken },
      body: JSON.stringify({
        store_name: "Atelier One",
        store_email: "concierge@store1.test",
        low_stock_alert_email: "inventory@store1.test",
        store_whatsapp_phone: "+233201234567",
      }),
    });
    assert.equal(saveSettings1.status, 200);

    // Save Store 2 settings separately to confirm isolation
    await originalFetch(`${baseUrl}/api/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Seller-Token": owner2.sessionToken },
      body: JSON.stringify({
        store_name: "Maison Two",
        store_email: "alerts@store2.test",
        store_whatsapp_phone: "+447911123456",
      }),
    });

    // Reject false email-to-WhatsApp dispatch on /settings/test/whatsapp
    const badWaTest = await originalFetch(`${baseUrl}/api/settings/test/whatsapp`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Seller-Token": owner1.sessionToken },
      body: JSON.stringify({ to: "owner@store1.test" }),
    });
    assert.equal(badWaTest.status, 400);

    // Reject email on /whatsapp/messages/send
    const badWaSend = await originalFetch(`${baseUrl}/api/whatsapp/messages/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Seller-Token": owner1.sessionToken },
      body: JSON.stringify({ to: "not-a-phone@example.com", text: "Hello" }),
    });
    assert.equal(badWaSend.status, 400);

    // Reject unconfigured broadcast instead of simulating fake delivery
    const unconfBroadcast = await originalFetch(`${baseUrl}/api/whatsapp/broadcast`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Seller-Token": owner2.sessionToken },
      body: JSON.stringify({ text: "Promo", phones: ["+447911123456"] }),
    });
    assert.equal(unconfBroadcast.status, 400);

    // Honest Firestore 403 reporting on /settings/test/email (never returns false ok: true)
    simulateFirestore403 = true;
    const failedEmailTest = await originalFetch(`${baseUrl}/api/settings/test/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Seller-Token": owner1.sessionToken },
      body: JSON.stringify({}),
    });
    assert.equal(failedEmailTest.status, 502);
    const failedEmailJson = (await failedEmailTest.json()) as { ok: boolean; error: string };
    assert.equal(failedEmailJson.ok, false);
    assert.match(failedEmailJson.error, /403|Firestore/i);

    // Now simulate valid Firestore /mail dispatch
    simulateFirestore403 = false;
    interceptedWaPayloads.length = 0;
    interceptedMailWrites.length = 0;

    const okEmailTest = await originalFetch(`${baseUrl}/api/settings/test/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Seller-Token": owner1.sessionToken },
      body: JSON.stringify({}),
    });
    assert.equal(okEmailTest.status, 200);
    const okEmailJson = (await okEmailTest.json()) as { ok: boolean; sentTo: string; deliveryState: string };
    assert.equal(okEmailJson.ok, true);
    assert.equal(okEmailJson.sentTo, "inventory@store1.test");
    assert.equal(okEmailJson.deliveryState, "SUCCESS");

    const okWaTest = await originalFetch(`${baseUrl}/api/settings/test/whatsapp`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Seller-Token": owner1.sessionToken },
      body: JSON.stringify({}),
    });
    assert.equal(okWaTest.status, 200);
    assert.equal(interceptedWaPayloads.length, 1);
    assert.equal(interceptedWaPayloads[0].body.to, "233201234567");

    // ── 6. Inventory Threshold Alert Routing & Store Isolation ────────────────
    interceptedWaPayloads.length = 0;
    interceptedMailWrites.length = 0;
    await checkAndEmitLowStock("store-test-1");
    await new Promise((r) => setTimeout(r, 50));

    assert.equal(interceptedMailWrites.length, 1, "Low-stock alert should dispatch exactly 1 email for store-test-1");
    const mailTo = interceptedMailWrites[0].body?.fields?.to?.stringValue;
    assert.equal(mailTo, "inventory@store1.test");

    assert.equal(interceptedWaPayloads.length, 1, "Low-stock alert should dispatch 1 WhatsApp to E.164 phone");
    assert.equal(interceptedWaPayloads[0].body.to, "233201234567");
    assert.match(interceptedWaPayloads[0].body.text.body, /\/seller\/catalog/);
    assert.doesNotMatch(interceptedWaPayloads[0].body.text.body, /\/seller\/products/);

    // ── 7. Order Creation & Customer Notification Routing ─────────────────────
    interceptedWaPayloads.length = 0;
    interceptedMailWrites.length = 0;

    const txRef = `ref_${randomUUID()}`;
    await db.insert(paymentTransactionsTable).values({
      id: randomUUID(),
      storeId: "store-test-1",
      provider: "paystack",
      reference: txRef,
      amount: 42000,
      currency: "USD",
      status: "pending",
      customerEmail: "vip.buyer2025@example.com",
      metadata: {
        customerName: "Ada Lovelace",
        customerEmail: "vip.buyer2025@example.com",
        items: [{ productId: prod1.id, name: "Kente Silk Coat", price: 420, quantity: 1 }],
        shippingAddress: { address: "10 Oxford St", city: "Accra", phone: "+1 (415) 555-0199" },
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const createdOrder = await finalizePaidTransaction(txRef, { amount: 42000, status: "success" }, "store-test-1");
    assert.equal(createdOrder.storeId, "store-test-1");
    assert.equal(createdOrder.paymentStatus, "PAID");
    await new Promise((r) => setTimeout(r, 80));

    // Order confirmation email went to customerEmail; WhatsApp went to shipping phone (NOT email digits!)
    const orderEmailWrite = interceptedMailWrites.find(
      (m) => m.body?.fields?.to?.stringValue === "vip.buyer2025@example.com"
    );
    assert.ok(orderEmailWrite, "Order confirmation email should go to customer email");
    assert.equal(interceptedWaPayloads.length, 1);
    assert.equal(interceptedWaPayloads[0].body.to, "14155550199");

    // Decremented stock of prod1
    const [updatedProd1] = await db.select().from(productsTable).where(eq(productsTable.id, prod1.id)).limit(1);
    assert.equal(updatedProd1?.stock, 1);

    // Ensure no channel logs leaked from store-test-1 into store-test-2
    const store2Events = await db.select().from(channelEventLogsTable).where(eq(channelEventLogsTable.storeId, "store-test-2"));
    assert.equal(store2Events.length, 0);

    // Silence unused import lint
    void encryptSecret;
  } finally {
    globalThis.fetch = originalFetch;
    await new Promise<void>((resolve) => server.close(() => resolve()));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
