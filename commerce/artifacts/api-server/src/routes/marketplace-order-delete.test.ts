import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { AddressInfo } from "node:net";
import { eq } from "drizzle-orm";

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "marketplace-order-delete-"));
const dbFilePath = path.join(tmpDir, "db.json");

const TEST_PROJECT_ID = "test-looma-project";
const TEST_KID = "test-kid-1";
const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
});
const publicKeyPem = publicKey.export({ type: "spki", format: "pem" }).toString();

function signTestFirebaseToken(uid: string, email: string): string {
  const header = Buffer.from(JSON.stringify({ alg: "RS256", kid: TEST_KID, typ: "JWT" })).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({
      iss: `https://securetoken.google.com/${TEST_PROJECT_ID}`,
      aud: TEST_PROJECT_ID,
      sub: uid,
      email,
      email_verified: true,
      iat: now,
      exp: now + 3600,
    })
  ).toString("base64url");
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(`${header}.${payload}`);
  const signature = signer.sign(privateKey, "base64url");
  return `${header}.${payload}.${signature}`;
}

const BUYER_A_UID = "buyer_uid_alpha_secret_001";
const BUYER_B_UID = "buyer_uid_beta_secret_002";
const SELLER_UID = "seller_uid_maison_001";
const STORE_ID = "store-soft-delete-1";

const nowIso = new Date().toISOString();

const initialDb = {
  stores: [
    {
      id: STORE_ID,
      slug: "maison-soft-delete",
      name: "Maison Soft Delete",
      businessProfileId: "bp-soft-delete",
      ownerFirebaseUid: SELLER_UID,
      status: "active",
      isPublished: true,
      publishStatus: "PUBLISHED",
      publishableKey: "pk_test_soft_delete",
      secretKeyHash: "hash_sk_soft_delete",
      currency: "USD",
      planTier: "enterprise",
      createdAt: nowIso,
      updatedAt: nowIso,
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
  orders: [
    {
      id: "ord-delivered-a",
      storeId: STORE_ID,
      buyerFirebaseUid: BUYER_A_UID,
      customerEmail: "buyer.a@example.com",
      customerName: "Buyer Alpha",
      status: "DELIVERED",
      paymentStatus: "PAID",
      paymentProvider: "loomapay",
      paymentReference: "ref-delivered-a",
      total: 120,
      shippingCents: 0,
      paymentMethod: "card",
      note: "",
      items: [{ productId: "p1", name: "Silk Scarf", qty: 1, price: 120 }],
      deletedByBuyerAt: null,
      createdAt: nowIso,
    },
    {
      id: "ord-cancelled-a",
      storeId: STORE_ID,
      buyerFirebaseUid: BUYER_A_UID,
      customerEmail: "buyer.a@example.com",
      customerName: "Buyer Alpha",
      status: "CANCELLED",
      paymentStatus: "PENDING",
      paymentProvider: null,
      paymentReference: null,
      total: 55,
      shippingCents: 0,
      paymentMethod: "cod",
      note: "",
      items: [{ productId: "p2", name: "Linen Shirt", qty: 1, price: 55 }],
      deletedByBuyerAt: null,
      createdAt: nowIso,
    },
    {
      id: "ord-refunded-a",
      storeId: STORE_ID,
      buyerFirebaseUid: BUYER_A_UID,
      customerEmail: "buyer.a@example.com",
      customerName: "Buyer Alpha",
      status: "REFUNDED",
      paymentStatus: "REFUNDED",
      paymentProvider: "loomapay",
      paymentReference: "ref-refunded-a",
      total: 200,
      shippingCents: 0,
      paymentMethod: "card",
      note: "",
      items: [{ productId: "p3", name: "Leather Tote", qty: 1, price: 200 }],
      deletedByBuyerAt: null,
      createdAt: nowIso,
    },
    {
      id: "ord-confirmed-paid-a",
      storeId: STORE_ID,
      buyerFirebaseUid: BUYER_A_UID,
      customerEmail: "buyer.a@example.com",
      customerName: "Buyer Alpha",
      status: "PROCESSING",
      paymentStatus: "PAID",
      paymentProvider: "loomapay",
      paymentReference: "ref-confirmed-a",
      total: 310,
      shippingCents: 0,
      paymentMethod: "card",
      note: "",
      items: [{ productId: "p4", name: "Chronograph Watch", qty: 1, price: 310 }],
      deletedByBuyerAt: null,
      createdAt: nowIso,
    },
    {
      id: "ord-shipped-a",
      storeId: STORE_ID,
      buyerFirebaseUid: BUYER_A_UID,
      customerEmail: "buyer.a@example.com",
      customerName: "Buyer Alpha",
      status: "SHIPPED",
      paymentStatus: "PAID",
      paymentProvider: "loomapay",
      paymentReference: "ref-shipped-a",
      total: 90,
      shippingCents: 0,
      paymentMethod: "card",
      note: "",
      items: [{ productId: "p5", name: "Cashmere Beanie", qty: 1, price: 90 }],
      deletedByBuyerAt: null,
      createdAt: nowIso,
    },
    {
      id: "ord-delivered-b",
      storeId: STORE_ID,
      buyerFirebaseUid: BUYER_B_UID,
      customerEmail: "buyer.b@example.com",
      customerName: "Buyer Beta",
      status: "DELIVERED",
      paymentStatus: "PAID",
      paymentProvider: "loomapay",
      paymentReference: "ref-delivered-b",
      total: 80,
      shippingCents: 0,
      paymentMethod: "card",
      note: "",
      items: [{ productId: "p6", name: "Wool Coat", qty: 1, price: 80 }],
      deletedByBuyerAt: null,
      createdAt: nowIso,
    },
  ],
  order_items: [],
  payment_transactions: [],
  payment_refunds: [],
  financial_ledger_entries: [],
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
process.env.FIREBASE_PROJECT_ID = TEST_PROJECT_ID;
process.env.LOG_LEVEL = "silent";

const originalFetch = globalThis.fetch;
globalThis.fetch = (async (input: any, init?: any) => {
  const url = typeof input === "string" ? input : input?.url || "";
  if (url.includes("securetoken@system.gserviceaccount.com")) {
    return new Response(JSON.stringify({ [TEST_KID]: publicKeyPem }), {
      status: 200,
      headers: {
        "content-type": "application/json",
        "cache-control": "public, max-age=3600",
      },
    });
  }
  return originalFetch(input, init);
}) as typeof fetch;

const { default: app } = await import("../app");
const { db, ordersTable } = await import("@workspace/db");
const { logger } = await import("../lib/logger");
const {
  isOrderDeletableByBuyer,
  extractPostgresErrorDetails,
} = await import("../lib/buyerOrderDelete");

const server = app.listen(0);
await new Promise<void>((resolve) => server.once("listening", () => resolve()));
const port = (server.address() as AddressInfo).port;
const baseUrl = `http://127.0.0.1:${port}`;

test.after(async () => {
  globalThis.fetch = originalFetch;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test("pure helpers enforce buyer delete eligibility and extract Drizzle err.cause Postgres fields", () => {
  assert.equal(isOrderDeletableByBuyer({ status: "CANCELLED", paymentStatus: "PENDING" }), true);
  assert.equal(isOrderDeletableByBuyer({ status: "REFUNDED", paymentStatus: "REFUNDED" }), true);
  assert.equal(isOrderDeletableByBuyer({ status: "DELIVERED", paymentStatus: "PAID" }), true);
  assert.equal(isOrderDeletableByBuyer({ status: "PROCESSING", paymentStatus: "REFUNDED" }), true);

  assert.equal(isOrderDeletableByBuyer({ status: "PENDING", paymentStatus: "PENDING" }), false);
  assert.equal(isOrderDeletableByBuyer({ status: "PROCESSING", paymentStatus: "PAID" }), false);
  assert.equal(isOrderDeletableByBuyer({ status: "CONFIRMED", paymentStatus: "PAID" }), false);
  assert.equal(isOrderDeletableByBuyer({ status: "SHIPPED", paymentStatus: "PAID" }), false);

  const drizzleErr = Object.assign(
    new Error(
      'Failed query: delete from "orders" where ("orders"."id" = $1 and "orders"."buyer_firebase_uid" = $2)'
    ),
    {
      cause: {
        code: "23503",
        constraint: "financial_ledger_entries_order_id_fkey",
        message:
          'update or delete on table "orders" violates foreign key constraint "financial_ledger_entries_order_id_fkey" on table "financial_ledger_entries"',
        detail: 'Key (id)=(ord-delivered-a) is still referenced from table "financial_ledger_entries".',
        table: "financial_ledger_entries",
      },
    }
  );

  const extracted = extractPostgresErrorDetails(drizzleErr);
  assert.equal(extracted.code, "23503");
  assert.equal(extracted.constraint, "financial_ledger_entries_order_id_fkey");
  assert.match(extracted.message || "", /violates foreign key constraint/);
  assert.equal(extracted.table, "financial_ledger_entries");
});

test("deleting an eligible order soft-deletes it for buyer only while preserving seller, admin, receipt, and refund visibility", async () => {
  const buyerAToken = signTestFirebaseToken(BUYER_A_UID, "buyer.a@example.com");
  const sellerToken = signTestFirebaseToken(SELLER_UID, "seller@example.com");

  // Delete DELIVERED and CANCELLED orders for Buyer A
  for (const orderId of ["ord-delivered-a", "ord-cancelled-a"]) {
    const delRes = await originalFetch(`${baseUrl}/api/marketplace/orders/${orderId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${buyerAToken}` },
    });
    assert.equal(delRes.status, 200);
    const delJson = (await delRes.json()) as any;
    assert.equal(delJson.success, true);
    assert.equal(delJson.deletedOrderId, orderId);
  }

  // Buyer's order list MUST hide the soft-deleted orders
  const buyerListRes = await originalFetch(`${baseUrl}/api/marketplace/orders/mine`, {
    headers: { Authorization: `Bearer ${buyerAToken}` },
  });
  assert.equal(buyerListRes.status, 200);
  const buyerListJson = (await buyerListRes.json()) as any;
  const buyerIds = buyerListJson.orders.map((o: any) => o.id);
  assert.ok(!buyerIds.includes("ord-delivered-a"), "delivered soft-deleted order must be hidden from buyer");
  assert.ok(!buyerIds.includes("ord-cancelled-a"), "cancelled soft-deleted order must be hidden from buyer");
  assert.ok(buyerIds.includes("ord-refunded-a"), "non-deleted refunded order must remain visible");
  assert.ok(buyerIds.includes("ord-confirmed-paid-a"), "in-progress order must remain visible");

  // Seller's order list MUST still include soft-deleted orders
  const sellerListRes = await originalFetch(`${baseUrl}/api/marketplace/orders/selling`, {
    headers: { Authorization: `Bearer ${sellerToken}` },
  });
  assert.equal(sellerListRes.status, 200);
  const sellerListJson = (await sellerListRes.json()) as any;
  const sellerIds = sellerListJson.orders.map((o: any) => o.id);
  assert.ok(sellerIds.includes("ord-delivered-a"), "seller must still see buyer-deleted delivered order");
  assert.ok(sellerIds.includes("ord-cancelled-a"), "seller must still see buyer-deleted cancelled order");

  // Direct DB read (used by admin, receipt, and refund queries) MUST still have the row with deletedByBuyerAt set
  const [persisted] = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.id, "ord-delivered-a"))
    .limit(1);
  assert.ok(persisted, "soft-deleted order row must remain in orders table");
  assert.ok(persisted.deletedByBuyerAt, "deletedByBuyerAt timestamp must be set");
  assert.equal(persisted.paymentReference, "ref-delivered-a");
});

test("deleting someone else's order fails with 403 and leaves it untouched", async () => {
  const buyerAToken = signTestFirebaseToken(BUYER_A_UID, "buyer.a@example.com");

  const res = await originalFetch(`${baseUrl}/api/marketplace/orders/ord-delivered-b`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${buyerAToken}` },
  });
  assert.equal(res.status, 403);
  const body = (await res.json()) as any;
  assert.equal(body.code, "ORDER_FORBIDDEN");
  assert.ok(!JSON.stringify(body).includes(BUYER_B_UID), "response must not leak other buyer UID");
  assert.ok(!JSON.stringify(body).includes(BUYER_A_UID), "response must not leak caller UID");

  const [stillActive] = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.id, "ord-delivered-b"))
    .limit(1);
  assert.equal(stillActive.deletedByBuyerAt ?? null, null);
});

test("deleting a confirmed/paid or shipped order is rejected with 409 ORDER_NOT_DELETABLE", async () => {
  const buyerAToken = signTestFirebaseToken(BUYER_A_UID, "buyer.a@example.com");

  for (const orderId of ["ord-confirmed-paid-a", "ord-shipped-a"]) {
    const res = await originalFetch(`${baseUrl}/api/marketplace/orders/${orderId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${buyerAToken}` },
    });
    assert.equal(res.status, 409);
    const body = (await res.json()) as any;
    assert.equal(body.code, "ORDER_NOT_DELETABLE");
    assert.match(body.error, /cancelled, refunded, or delivered/i);

    const [row] = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.id, orderId))
      .limit(1);
    assert.equal(row.deletedByBuyerAt ?? null, null);
  }
});

test("unexpected database error logs err.cause fields server-side and returns generic error without leaking SQL or Firebase UID", async () => {
  const { logAndFormatBuyerOrderDeleteError } = await import("../lib/buyerOrderDelete");

  // 1. Verify Drizzle-wrapped Postgres 23503 FK error logs cause fields server-side and sanitizes client response
  const capturedLogs: Array<{ meta: any; msg: string }> = [];
  const drizzleErr = Object.assign(
    new Error(
      `Failed query: delete from "orders" where ("orders"."id" = $1 and "orders"."buyer_firebase_uid" = $2)\nparams: ord-refunded-a,${BUYER_A_UID}`
    ),
    {
      cause: {
        code: "23503",
        constraint: "financial_ledger_entries_order_id_fkey",
        message: 'violates foreign key constraint "financial_ledger_entries_order_id_fkey"',
        detail: 'Key (id)=(ord-refunded-a) is still referenced from table "financial_ledger_entries".',
        table: "financial_ledger_entries",
      },
    }
  );

  const formatted = logAndFormatBuyerOrderDeleteError(drizzleErr, "ord-refunded-a", {
    error: (meta, msg) => capturedLogs.push({ meta, msg }),
  });
  const serializedFormatted = JSON.stringify(formatted.body);

  assert.equal(formatted.status, 500);
  assert.equal(formatted.body.error, "Couldn't delete this order");
  assert.equal(formatted.body.code, "ORDER_DELETE_FAILED");
  assert.ok(!serializedFormatted.includes("Failed query"), "must never leak SQL");
  assert.ok(!serializedFormatted.includes("buyer_firebase_uid"), "must never leak column names");
  assert.ok(!serializedFormatted.includes(BUYER_A_UID), "must never leak Firebase UID");
  assert.ok(!serializedFormatted.includes("23503"), "must never leak raw PG code to client");

  assert.equal(capturedLogs.length, 1);
  assert.equal(capturedLogs[0].meta.causeCode, "23503");
  assert.equal(capturedLogs[0].meta.causeConstraint, "financial_ledger_entries_order_id_fkey");
  assert.match(capturedLogs[0].meta.causeMessage, /financial_ledger_entries_order_id_fkey/);

  // 2. Verify end-to-end Express DELETE route catches Drizzle DB errors, logs cause fields, and returns generic HTTP 500 JSON
  const buyerAToken = signTestFirebaseToken(BUYER_A_UID, "buyer.a@example.com");
  const originalLoggerError = logger.error.bind(logger);
  const routeLogs: Array<{ meta: any; msg: string }> = [];
  (logger as any).error = (meta: any, msg?: string) => {
    routeLogs.push({ meta, msg: String(msg || "") });
  };

  const queryChainProto = Object.getPrototypeOf(db.update(ordersTable));
  const originalThen = queryChainProto.then;
  queryChainProto.then = function (this: any, resolve: any, reject: any) {
    if (this?.operation === "update") {
      return Promise.reject(drizzleErr).then(resolve, reject);
    }
    return originalThen.call(this, resolve, reject);
  };

  try {
    const res = await originalFetch(`${baseUrl}/api/marketplace/orders/ord-refunded-a`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${buyerAToken}` },
    });
    assert.equal(res.status, 500);
    const rawText = await res.text();
    const body = JSON.parse(rawText);

    assert.equal(body.error, "Couldn't delete this order");
    assert.equal(body.code, "ORDER_DELETE_FAILED");
    assert.ok(!rawText.includes("Failed query"), "must not leak SQL");
    assert.ok(!rawText.includes("buyer_firebase_uid"), "must not leak column names");
    assert.ok(!rawText.includes("23503"), "must not leak PG code");
    assert.ok(!rawText.includes(BUYER_A_UID), "must not leak Firebase UID");
    assert.equal(routeLogs.length, 1);
    assert.equal(routeLogs[0].meta.orderId, "ord-refunded-a");
    assert.equal(routeLogs[0].meta.causeCode, "23503");
    assert.equal(routeLogs[0].meta.causeConstraint, "financial_ledger_entries_order_id_fkey");
    assert.match(routeLogs[0].meta.causeMessage, /financial_ledger_entries_order_id_fkey/);
  } finally {
    queryChainProto.then = originalThen;
    (logger as any).error = originalLoggerError;
  }
});
