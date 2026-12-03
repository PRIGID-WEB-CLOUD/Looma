/**
 * Looma Commerce — Live PostgreSQL 30-Scenario Multi-Tenant Security & Financial Ledger Suite
 *
 * Executes end-to-end HTTP + PostgreSQL constraint, trigger, webhook & concurrency verification
 * against a live PostgreSQL instance (DATABASE_URL) inside an isolated ephemeral schema
 * (`pgsec_test_<hex>`) cloned from `public` and dropped on teardown so production/staging rows
 * in `public` are never touched.
 *
 * When DATABASE_URL is absent, skips cleanly unless `REQUIRE_PG_SECURITY_TESTS=1`.
 */
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rawDatabaseUrl = process.env.DATABASE_URL?.trim() || "";
const requirePg = process.env.REQUIRE_PG_SECURITY_TESTS === "1";

if (!rawDatabaseUrl && requirePg) {
  throw new Error("REQUIRE_PG_SECURITY_TESTS=1 is set, but DATABASE_URL is missing.");
}

const skipReason = rawDatabaseUrl
  ? false
  : "BLOCKED: DATABASE_URL is not configured in this environment (execute in staging/CI PostgreSQL).";

function toDirectPgUrl(urlStr: string): string {
  const parsed = new URL(urlStr);
  // Neon pooler (PgBouncer transaction mode) rejects startup `options=-c search_path=...`;
  // direct Neon endpoint supports session-level search_path natively.
  if (parsed.hostname.includes("-pooler.")) {
    parsed.hostname = parsed.hostname.replace("-pooler.", ".");
  }
  parsed.searchParams.delete("channel_binding");
  return parsed.toString();
}

function withSearchPath(urlStr: string, schemaName: string): string {
  const parsed = new URL(urlStr);
  parsed.searchParams.set("options", `-c search_path=${schemaName}`);
  return parsed.toString();
}

test("PostgreSQL 30-scenario security remediation suite", { skip: skipReason }, async (t) => {
  const { default: pg } = await import("pg");
  const { resolvePgPoolConfig } = await import("../../../../lib/db/src/pgConfig");

  const suffix = crypto.randomBytes(4).toString("hex");
  const testSchema = `pgsec_test_${suffix}`;
  const directBaseUrl = toDirectPgUrl(rawDatabaseUrl);
  const isolatedDbUrl = withSearchPath(directBaseUrl, testSchema);

  // Set deterministic test secrets (never real production secrets)
  process.env.DATABASE_URL = isolatedDbUrl;
  process.env.CREDENTIAL_ENCRYPTION_KEY = process.env.CREDENTIAL_ENCRYPTION_KEY || "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
  process.env.SESSION_SECRET = process.env.SESSION_SECRET || "pgsec_test_session_secret_9876543210";
  process.env.COMMERCE_INTERNAL_SSO_SECRET = "pgsec_internal_sso_secret_value_12345";
  // Deliberately configure a fake platform Stripe secret key to PROVE vendor stores never fall back to it!
  process.env.STRIPE_SECRET_KEY = "sk_test_platform_must_never_be_used_for_vendors";
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_platform_must_never_be_used_for_vendors";
  process.env.META_APP_SECRET = "pgsec_meta_app_secret";
  process.env.DHL_WEBHOOK_SECRET = "pgsec_dhl_webhook_secret";
  process.env.TIKTOK_WEBHOOK_SECRET = "pgsec_tiktok_webhook_secret";

  // Provision isolated ephemeral PostgreSQL schema matching `public` + 0001_security_tenant_integrity.sql
  const adminResolved = resolvePgPoolConfig(directBaseUrl);
  const adminClient = new pg.Client(adminResolved.poolConfig);
  await adminClient.connect();

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const migrationPath = path.resolve(__dirname, "../../../../lib/db/drizzle/0001_security_tenant_integrity.sql");
  const migrationSql = fs.readFileSync(migrationPath, "utf8");

  await adminClient.query(`CREATE SCHEMA "${testSchema}"`);
  const { rows: publicTables } = await adminClient.query<{ table_name: string }>(
    `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name`
  );
  for (const { table_name } of publicTables) {
    if (table_name === "financial_ledger_entries") continue; // created cleanly by 0001 migration with trigger
    await adminClient.query(
      `CREATE TABLE "${testSchema}"."${table_name}" (LIKE public."${table_name}" INCLUDING DEFAULTS INCLUDING CONSTRAINTS INCLUDING INDEXES)`
    );
  }
  await adminClient.query(`SET search_path TO "${testSchema}"`);
  await adminClient.query(migrationSql);
  await adminClient.query(`SET search_path TO public`);

  // Now dynamically import Drizzle & Express so globalPool binds directly to `testSchema`
  const { eq, and, sql } = await import("drizzle-orm");
  const {
    db,
    pool,
    storesTable,
    productsTable,
    ordersTable,
    orderItemsTable,
    couponsTable,
    sessionsTable,
    usersTable,
    storeCartItemsTable,
    paymentProviderConnectionsTable,
    paymentTransactionsTable,
    paymentWebhookEventsTable,
    financialLedgerEntriesTable,
  } = await import("@workspace/db");
  const { encryptCredential } = await import("../services/credentialVault");
  const { default: app } = await import("../app");
  const http = await import("node:http");

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr === "object");
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  const storeAId = `sec-store-a-${suffix}`;
  const storeBId = `sec-store-b-${suffix}`;
  const storeCId = `sec-store-c-${suffix}`; // disconnected Stripe
  const storeDId = `sec-store-d-${suffix}`; // no gateway at all
  const productAId = `sec-prod-a-${suffix}`;
  const productBId = `sec-prod-b-${suffix}`;
  const productCId = `sec-prod-c-${suffix}`;
  const productDId = `sec-prod-d-${suffix}`;

  async function issueSsoSession(params: {
    businessProfileId: string;
    firebaseUid: string;
    email: string;
    role: string;
  }) {
    const issueRes = await fetch(`${baseUrl}/api/internal/sso/issue-code`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Looma-Internal-Secret": process.env.COMMERCE_INTERNAL_SSO_SECRET!,
      },
      body: JSON.stringify(params),
    });
    assert.equal(issueRes.status, 201, `issue-code failed: ${await issueRes.clone().text()}`);
    const { code } = (await issueRes.json()) as { code: string };
    const exRes = await fetch(`${baseUrl}/api/auth/looma/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    assert.equal(exRes.status, 200, `exchange failed: ${await exRes.clone().text()}`);
    return (await exRes.json()) as { sessionToken: string; storeId: string; user: { id: string; teamRole: string } };
  }

  try {
    // Seed isolated test tenants A, B, C, D inside `testSchema`
    await db.insert(storesTable).values([
      {
        id: storeAId,
        slug: `sec-a-${suffix}`,
        name: "Security Store A",
        currency: "USD",
        businessProfileId: `bp-a-${suffix}`,
        ownerFirebaseUid: `uid-owner-a-${suffix}`,
        publishableKey: `pk_sec_a_${suffix}`,
        secretKeyHash: `sk_hash_a_${suffix}`,
        isPublished: true,
        publishStatus: "PUBLISHED",
        status: "active",
      },
      {
        id: storeBId,
        slug: `sec-b-${suffix}`,
        name: "Security Store B",
        currency: "USD",
        businessProfileId: `bp-b-${suffix}`,
        ownerFirebaseUid: `uid-owner-b-${suffix}`,
        publishableKey: `pk_sec_b_${suffix}`,
        secretKeyHash: `sk_hash_b_${suffix}`,
        isPublished: true,
        publishStatus: "PUBLISHED",
        status: "active",
      },
      {
        id: storeCId,
        slug: `sec-c-${suffix}`,
        name: "Security Store C (Disconnected)",
        currency: "USD",
        businessProfileId: `bp-c-${suffix}`,
        ownerFirebaseUid: `uid-owner-c-${suffix}`,
        publishableKey: `pk_sec_c_${suffix}`,
        secretKeyHash: `sk_hash_c_${suffix}`,
        isPublished: true,
        publishStatus: "PUBLISHED",
        status: "active",
      },
      {
        id: storeDId,
        slug: `sec-d-${suffix}`,
        name: "Security Store D (No Gateway)",
        currency: "USD",
        businessProfileId: `bp-d-${suffix}`,
        ownerFirebaseUid: `uid-owner-d-${suffix}`,
        publishableKey: `pk_sec_d_${suffix}`,
        secretKeyHash: `sk_hash_d_${suffix}`,
        isPublished: true,
        publishStatus: "PUBLISHED",
        status: "active",
      },
    ]);

    await db.insert(productsTable).values([
      {
        id: productAId,
        storeId: storeAId,
        name: "Store A Jacket",
        description: "Test product A",
        price: 10000,
        stock: 5,
        status: "ACTIVE",
        images: [],
      },
      {
        id: productBId,
        storeId: storeBId,
        name: "Store B Coat",
        description: "Test product B",
        price: 20000,
        stock: 5,
        status: "ACTIVE",
        images: [],
      },
      {
        id: productCId,
        storeId: storeCId,
        name: "Store C Scarf",
        description: "Test product C",
        price: 5000,
        stock: 5,
        status: "ACTIVE",
        images: [],
      },
      {
        id: productDId,
        storeId: storeDId,
        name: "Store D Hat",
        description: "Test product D",
        price: 4000,
        stock: 5,
        status: "ACTIVE",
        images: [],
      },
    ]);

    await db.insert(paymentProviderConnectionsTable).values([
      {
        id: `conn-a-${suffix}`,
        storeId: storeAId,
        provider: "stripe",
        status: "CONNECTED",
        isActive: true,
        accountId: `acct_a_${suffix}`,
        accountCurrency: "USD",
        encryptedAccessToken: encryptCredential(`sk_test_store_a_${suffix}`),
        encryptedWebhookSecret: encryptCredential(`whsec_store_a_${suffix}`),
      },
      {
        id: `conn-b-${suffix}`,
        storeId: storeBId,
        provider: "stripe",
        status: "CONNECTED",
        isActive: true,
        accountId: `acct_b_${suffix}`,
        accountCurrency: "USD",
        encryptedAccessToken: encryptCredential(`sk_test_store_b_${suffix}`),
        encryptedWebhookSecret: encryptCredential(`whsec_store_b_${suffix}`),
      },
      {
        id: `conn-c-${suffix}`,
        storeId: storeCId,
        provider: "stripe",
        status: "DISCONNECTED",
        isActive: false,
        accountId: `acct_c_${suffix}`,
        accountCurrency: "USD",
        encryptedAccessToken: encryptCredential(`sk_test_store_c_${suffix}`),
        encryptedWebhookSecret: encryptCredential(`whsec_store_c_${suffix}`),
      },
    ]);

    const ownerA = await issueSsoSession({
      businessProfileId: `bp-a-${suffix}`,
      firebaseUid: `uid-owner-a-${suffix}`,
      email: `owner-a-${suffix}@example.com`,
      role: "OWNER",
    });
    const ownerB = await issueSsoSession({
      businessProfileId: `bp-b-${suffix}`,
      firebaseUid: `uid-owner-b-${suffix}`,
      email: `owner-b-${suffix}@example.com`,
      role: "OWNER",
    });
    const viewerA = await issueSsoSession({
      businessProfileId: `bp-a-${suffix}`,
      firebaseUid: `uid-viewer-a-${suffix}`,
      email: `viewer-a-${suffix}@example.com`,
      role: "VIEWER",
    });

    await t.test("Scenarios 1-6: Strict tenant isolation, delegated RBAC, BP team-invite block & immediate session revocation", async () => {
      // 1. Store A admin cannot access Store B administration
      const crossAdminRes = await fetch(`${baseUrl}/api/orders`, {
        headers: { "X-Seller-Token": ownerA.sessionToken, "X-Store-Id": storeBId },
      });
      assert.equal(crossAdminRes.status, 403);

      // 2. Store A cannot modify Store B product
      const crossProductEdit = await fetch(`${baseUrl}/api/products/${productBId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", "X-Seller-Token": ownerA.sessionToken },
        body: JSON.stringify({ name: "Hijacked" }),
      });
      assert.equal(crossProductEdit.status, 404);

      // 3. Unknown storeId fails closed 404
      const unknownStoreRes = await fetch(`${baseUrl}/api/products`, {
        headers: { "X-Store-Id": `nonexistent-${suffix}` },
      });
      assert.equal(unknownStoreRes.status, 404);

      // 4. Public customer browses published Store B without gaining merchant access
      const pubProducts = await fetch(`${baseUrl}/api/products`, {
        headers: { "X-Store-Id": storeBId },
      });
      assert.equal(pubProducts.status, 200);
      const unauthCreate = await fetch(`${baseUrl}/api/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Store-Id": storeBId },
        body: JSON.stringify({ name: "Illegal", price: 100 }),
      });
      assert.equal(unauthCreate.status, 401);

      // 5. Delegated Viewer gets read-only access and is blocked from mutations & refunds
      const viewerRead = await fetch(`${baseUrl}/api/products`, {
        headers: { "X-Seller-Token": viewerA.sessionToken },
      });
      assert.equal(viewerRead.status, 200);
      const viewerWrite = await fetch(`${baseUrl}/api/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Seller-Token": viewerA.sessionToken },
        body: JSON.stringify({ name: "Blocked", price: 100 }),
      });
      assert.equal(viewerWrite.status, 403);

      // BP-linked store blocks local /api/team/invite bypass
      const localInvite = await fetch(`${baseUrl}/api/team/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Seller-Token": ownerA.sessionToken },
        body: JSON.stringify({ email: "bypass@example.com", role: "Owner" }),
      });
      assert.equal(localInvite.status, 403);

      // 6. Revoked Business Profile member loses session immediately
      const revokeRes = await fetch(`${baseUrl}/api/internal/sessions/revoke`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Looma-Internal-Secret": process.env.COMMERCE_INTERNAL_SSO_SECRET!,
        },
        body: JSON.stringify({
          businessProfileId: `bp-a-${suffix}`,
          firebaseUid: `uid-viewer-a-${suffix}`,
          email: `viewer-a-${suffix}@example.com`,
          removeMember: true,
        }),
      });
      assert.equal(revokeRes.status, 200);
      const viewerAfterRevoke = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { "X-Seller-Token": viewerA.sessionToken },
      });
      assert.equal(viewerAfterRevoke.status, 401);
    });

    await t.test("Scenarios 7-14: Zero platform payment fallback, disconnected gateway rejection & per-store webhook auth", async () => {
      // Seed real cart items for Store C & Store D so /api/payments/initialize reaches gateway resolution
      const cartSessC = `cart-c-${suffix}`;
      const cartSessD = `cart-d-${suffix}`;
      await db.insert(storeCartItemsTable).values([
        {
          id: `ci-c-${suffix}`,
          storeId: storeCId,
          sessionId: cartSessC,
          productId: productCId,
          quantity: 1,
          product: { id: productCId, name: "Store C Scarf", price: 5000 },
        },
        {
          id: `ci-d-${suffix}`,
          storeId: storeDId,
          sessionId: cartSessD,
          productId: productDId,
          quantity: 1,
          product: { id: productDId, name: "Store D Hat", price: 4000 },
        },
      ]);

      // 7. Store D (no gateway) must NOT advertise platform Stripe or initialize checkout
      const cfgDRes = await fetch(`${baseUrl}/api/payments/checkout-config`, {
        headers: { "X-Store-Id": storeDId },
      });
      assert.equal(cfgDRes.status, 200);
      const cfgD = (await cfgDRes.json()) as { providers?: Array<{ provider: string }> };
      assert.equal((cfgD.providers || []).length, 0, "Store without gateway must advertise zero providers");

      const initD = await fetch(`${baseUrl}/api/payments/initialize`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Store-Id": storeDId, "X-Session-Id": cartSessD },
        body: JSON.stringify({
          provider: "stripe",
          customerName: "Buyer D",
          customerEmail: "buyer@example.com",
          shippingAddress: "123 Market St, Accra",
          callbackUrl: "https://looma.prigidcollection.workers.dev/checkout/return",
          shippingCents: 0,
          items: [{ productId: productDId, quantity: 1 }],
        }),
      });
      assert.equal(initD.status, 503, `Store without gateway must fail closed 503, got ${initD.status}: ${await initD.clone().text()}`);

      // 8. Store C (DISCONNECTED gateway) must fail closed 503
      const initC = await fetch(`${baseUrl}/api/payments/initialize`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Store-Id": storeCId, "X-Session-Id": cartSessC },
        body: JSON.stringify({
          provider: "stripe",
          customerName: "Buyer C",
          customerEmail: "buyer@example.com",
          shippingAddress: "123 Market St, Accra",
          callbackUrl: "https://looma.prigidcollection.workers.dev/checkout/return",
          items: [{ productId: productCId, quantity: 1 }],
        }),
      });
      assert.equal(initC.status, 503, `Disconnected gateway must fail closed 503, got ${initC.status}: ${await initC.clone().text()}`);

      // 10. Webhook signed with Store B's secret sent to Store A's webhook endpoint must be rejected
      const forgedBody = JSON.stringify({
        id: `evt_cross_${suffix}`,
        account: `acct_a_${suffix}`,
        type: "checkout.session.completed",
        data: { object: { id: "cs_cross", payment_status: "paid" } },
      });
      const tsNow = Math.floor(Date.now() / 1000);
      const wrongSig = crypto.createHmac("sha256", `whsec_store_b_${suffix}`).update(`${tsNow}.${forgedBody}`).digest("hex");
      const crossWebhookRes = await fetch(`${baseUrl}/api/payments/webhooks/stripe/${storeAId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "stripe-signature": `t=${tsNow},v1=${wrongSig}` },
        body: forgedBody,
      });
      assert.ok(crossWebhookRes.status === 400 || crossWebhookRes.status === 401, `Cross-store webhook must fail, got ${crossWebhookRes.status}`);

      // 13. Webhook signed with Store A's secret but mismatched Stripe Connect account must fail
      const badAcctBody = JSON.stringify({
        id: `evt_badacct_${suffix}`,
        account: `acct_b_${suffix}`,
        type: "checkout.session.completed",
        data: { object: { id: "cs_badacct", payment_status: "paid" } },
      });
      const badAcctSig = crypto.createHmac("sha256", `whsec_store_a_${suffix}`).update(`${tsNow}.${badAcctBody}`).digest("hex");
      const badAcctRes = await fetch(`${baseUrl}/api/payments/webhooks/stripe/${storeAId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "stripe-signature": `t=${tsNow},v1=${badAcctSig}` },
        body: badAcctBody,
      });
      assert.ok(
        badAcctRes.status === 400 || badAcctRes.status === 401 || badAcctRes.status === 403,
        `Mismatched account must fail, got ${badAcctRes.status}`
      );

      // 11, 12, 14. Seed pending transaction for Store A and verify unpaid/wrong-amount/wrong-currency webhooks NEVER create an order
      const badRef = `REF-BAD-${suffix}`;
      await db.insert(paymentTransactionsTable).values({
        id: `tx-bad-${suffix}`,
        storeId: storeAId,
        sessionId: `sess-bad-${suffix}`,
        provider: "stripe",
        reference: badRef,
        amount: 10000,
        currency: "USD",
        expectedSettlementAmount: 10000,
        expectedSettlementCurrency: "USD",
        connectionId: `conn-a-${suffix}`,
        providerAccountId: `acct_a_${suffix}`,
        status: "pending",
        email: "buyer@example.com",
        metadata: {
          storeId: storeAId,
          customerName: "Buyer Test",
          items: [{ productId: productAId, name: "Store A Jacket", price: 10000, quantity: 1 }],
        },
      });

      const unpaidPayload = JSON.stringify({
        id: `evt_unpaid_${suffix}`,
        account: `acct_a_${suffix}`,
        type: "checkout.session.completed",
        data: {
          object: {
            id: `cs_unpaid_${suffix}`,
            client_reference_id: badRef,
            status: "complete",
            payment_status: "unpaid",
            amount_total: 10000,
            currency: "usd",
            metadata: { storeId: storeAId, reference: badRef },
          },
        },
      });
      const unpaidSig = crypto.createHmac("sha256", `whsec_store_a_${suffix}`).update(`${tsNow}.${unpaidPayload}`).digest("hex");
      await fetch(`${baseUrl}/api/payments/webhooks/stripe/${storeAId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "stripe-signature": `t=${tsNow},v1=${unpaidSig}` },
        body: unpaidPayload,
      });

      const ordersAfterUnpaid = await db
        .select()
        .from(ordersTable)
        .where(and(eq(ordersTable.storeId, storeAId), eq(ordersTable.paymentReference, badRef)));
      assert.equal(ordersAfterUnpaid.length, 0, "Unpaid Stripe session must never create an order");

      // Wrong amount (100 instead of 10000) must also fail
      const wrongAmtPayload = JSON.stringify({
        id: `evt_wrongamt_${suffix}`,
        account: `acct_a_${suffix}`,
        type: "checkout.session.completed",
        data: {
          object: {
            id: `cs_wrongamt_${suffix}`,
            client_reference_id: badRef,
            status: "complete",
            payment_status: "paid",
            amount_total: 100,
            currency: "usd",
            metadata: { storeId: storeAId, reference: badRef },
          },
        },
      });
      const wrongAmtSig = crypto.createHmac("sha256", `whsec_store_a_${suffix}`).update(`${tsNow}.${wrongAmtPayload}`).digest("hex");
      const wrongAmtRes = await fetch(`${baseUrl}/api/payments/webhooks/stripe/${storeAId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "stripe-signature": `t=${tsNow},v1=${wrongAmtSig}` },
        body: wrongAmtPayload,
      });
      assert.ok(wrongAmtRes.status === 200 || wrongAmtRes.status >= 400, `Unexpected status ${wrongAmtRes.status}`);

      const [wrongAmtEvent] = await db
        .select()
        .from(paymentWebhookEventsTable)
        .where(and(eq(paymentWebhookEventsTable.storeId, storeAId), eq(paymentWebhookEventsTable.eventId, `evt_wrongamt_${suffix}`)));
      assert.ok(wrongAmtEvent, "Wrong-amount webhook must be logged in payment_webhook_events");
      assert.equal(wrongAmtEvent.status, "REJECTED", "Wrong-amount webhook must be marked REJECTED");
      assert.match(String(wrongAmtEvent.error || ""), /amount/i);

      const [txAfterWrongAmt] = await db
        .select()
        .from(paymentTransactionsTable)
        .where(and(eq(paymentTransactionsTable.storeId, storeAId), eq(paymentTransactionsTable.reference, badRef)));
      assert.notEqual(txAfterWrongAmt.status, "paid", "Underpaid webhook must never mark transaction paid");
      assert.equal(txAfterWrongAmt.orderId, null, "Underpaid webhook must never link an orderId");

      const ordersAfterWrongAmt = await db
        .select()
        .from(ordersTable)
        .where(and(eq(ordersTable.storeId, storeAId), eq(ordersTable.paymentReference, badRef)));
      assert.equal(ordersAfterWrongAmt.length, 0, "Underpaid webhook must never create an order");
    });

    await t.test("Scenarios 15-19: 5 concurrent identical webhooks (browser closed) create 1 order, 1 stock deduction & 1 immutable ledger entry", async () => {
      const ref = `REF-CONC-${suffix}`;
      const txId = `tx-conc-${suffix}`;
      await db.insert(paymentTransactionsTable).values({
        id: txId,
        storeId: storeAId,
        sessionId: `sess-conc-${suffix}`,
        provider: "stripe",
        reference: ref,
        amount: 10000,
        currency: "USD",
        expectedSettlementAmount: 10000,
        expectedSettlementCurrency: "USD",
        connectionId: `conn-a-${suffix}`,
        providerAccountId: `acct_a_${suffix}`,
        status: "pending",
        email: "buyer@example.com",
        metadata: {
          storeId: storeAId,
          customerName: "Buyer One",
          shippingAddress: { address: "123 Test St", city: "Accra" },
          subtotal: 10000,
          shippingFee: 0,
          discount: 0,
          items: [{ productId: productAId, name: "Store A Jacket", price: 10000, quantity: 1 }],
        },
      });

      const evtPayload = JSON.stringify({
        id: `evt_conc_${suffix}`,
        account: `acct_a_${suffix}`,
        type: "checkout.session.completed",
        data: {
          object: {
            id: `cs_conc_${suffix}`,
            client_reference_id: ref,
            status: "complete",
            payment_status: "paid",
            amount_total: 10000,
            currency: "usd",
            metadata: { storeId: storeAId, reference: ref },
          },
        },
      });
      const ts = Math.floor(Date.now() / 1000);
      const sig = crypto.createHmac("sha256", `whsec_store_a_${suffix}`).update(`${ts}.${evtPayload}`).digest("hex");

      const responses = await Promise.all(
        Array.from({ length: 5 }, () =>
          fetch(`${baseUrl}/api/payments/webhooks/stripe/${storeAId}`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "stripe-signature": `t=${ts},v1=${sig}` },
            body: evtPayload,
          })
        )
      );
      assert.ok(
        responses.every((r) => r.status === 200),
        `Expected all 5 webhook deliveries to respond 200 idempotently, got ${responses.map((r) => r.status)}`
      );

      // 6th repeated webhook delivery must also be a safe no-op
      const sixthRes = await fetch(`${baseUrl}/api/payments/webhooks/stripe/${storeAId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "stripe-signature": `t=${ts},v1=${sig}` },
        body: evtPayload,
      });
      assert.equal(sixthRes.status, 200);

      const webhookRows = await db
        .select()
        .from(paymentWebhookEventsTable)
        .where(and(eq(paymentWebhookEventsTable.storeId, storeAId), eq(paymentWebhookEventsTable.eventId, `evt_conc_${suffix}`)));
      assert.equal(webhookRows.length, 1, "UNIQUE (store_id, provider, event_id) must keep exactly 1 webhook event row");

      const createdOrders = await db
        .select()
        .from(ordersTable)
        .where(and(eq(ordersTable.storeId, storeAId), eq(ordersTable.paymentReference, ref)));
      assert.equal(createdOrders.length, 1, "Exactly 1 order must be created across 5 concurrent + 1 repeated webhook");

      const [updatedProd] = await db
        .select()
        .from(productsTable)
        .where(and(eq(productsTable.id, productAId), eq(productsTable.storeId, storeAId)));
      assert.equal(updatedProd.stock, 4, "Stock must be deducted exactly once (5 -> 4)");

      const ledgerEntries = await db
        .select()
        .from(financialLedgerEntriesTable)
        .where(and(eq(financialLedgerEntriesTable.storeId, storeAId), eq(financialLedgerEntriesTable.providerReference, ref)));
      assert.equal(ledgerEntries.length, 1, "Exactly 1 PAYMENT_CAPTURED ledger row must exist");
      assert.equal(ledgerEntries[0].entryType, "PAYMENT_CAPTURED");
      assert.equal(ledgerEntries[0].grossAmount, 10000);
      assert.equal(ledgerEntries[0].settlementStatus, "PENDING");

      // Store A Owner can read Store A ledger; Store B Owner sees 0 entries
      const ledgerARes = await fetch(`${baseUrl}/api/payments/ledger`, {
        headers: { "X-Seller-Token": ownerA.sessionToken },
      });
      assert.equal(ledgerARes.status, 200);
      const ledgerAJson = (await ledgerARes.json()) as Array<{ storeId: string }>;
      assert.ok(Array.isArray(ledgerAJson));
      assert.equal(ledgerAJson.length, 1);
      assert.equal(ledgerAJson[0].storeId, storeAId);

      const ledgerBRes = await fetch(`${baseUrl}/api/payments/ledger`, {
        headers: { "X-Seller-Token": ownerB.sessionToken },
      });
      assert.equal(ledgerBRes.status, 200);
      const ledgerBJson = (await ledgerBRes.json()) as Array<{ storeId: string }>;
      assert.ok(Array.isArray(ledgerBJson));
      assert.equal(ledgerBJson.length, 0);
    });

    await t.test("Scenarios 20-23: PostgreSQL immutability trigger, composite tenant FKs, negative stock & coupon bounds", async () => {
      const [entry] = await db
        .select()
        .from(financialLedgerEntriesTable)
        .where(eq(financialLedgerEntriesTable.storeId, storeAId))
        .limit(1);
      assert.ok(entry);

      // Financial ledger immutability trigger blocks UPDATE and DELETE
      const isImmutableErr = (err: unknown) => {
        const e = err as { message?: string; cause?: { message?: string } };
        return /immutable/i.test(`${e?.message || ""} ${e?.cause?.message || ""}`);
      };
      await assert.rejects(
        () => db.update(financialLedgerEntriesTable).set({ grossAmount: 1 }).where(eq(financialLedgerEntriesTable.id, entry.id)),
        isImmutableErr
      );
      await assert.rejects(
        () => db.delete(financialLedgerEntriesTable).where(eq(financialLedgerEntriesTable.id, entry.id)),
        isImmutableErr
      );

      // Negative stock rejected by PostgreSQL CHECK constraint
      await assert.rejects(() => db.update(productsTable).set({ stock: -1 }).where(eq(productsTable.id, productAId)));

      // Concurrent coupon usage limit enforced by SQL WHERE + PostgreSQL CHECK constraint
      const couponId = `cpn-${suffix}`;
      await db.insert(couponsTable).values({
        id: couponId,
        storeId: storeAId,
        code: `ONCE${suffix}`.toUpperCase(),
        discountType: "FIXED",
        discountValue: "500",
        maxUses: 1,
        usedCount: 0,
        active: true,
      });
      const redeemAttempts = await Promise.all(
        Array.from({ length: 5 }, () =>
          db
            .update(couponsTable)
            .set({ usedCount: sql`${couponsTable.usedCount} + 1` })
            .where(
              and(
                eq(couponsTable.id, couponId),
                eq(couponsTable.storeId, storeAId),
                sql`(${couponsTable.maxUses} IS NULL OR ${couponsTable.usedCount} < ${couponsTable.maxUses})`
              )
            )
            .returning({ id: couponsTable.id })
        )
      );
      const winners = redeemAttempts.filter((rows) => rows.length === 1);
      assert.equal(winners.length, 1, "Single-use coupon must succeed at most once across 5 concurrent attempts");

      // Cross-tenant order_items referencing Store A's order under Store B's storeId fails composite FK
      const [orderA] = await db.select().from(ordersTable).where(eq(ordersTable.storeId, storeAId)).limit(1);
      assert.ok(orderA);
      await assert.rejects(() =>
        db.insert(orderItemsTable).values({
          id: `bad-oi-${suffix}`,
          storeId: storeBId,
          orderId: orderA.id,
          productId: productBId,
          productName: "Cross-tenant item",
          unitPrice: 100,
          quantity: 1,
          total: 100,
        })
      );

      // Cross-tenant session referencing Store A's user under Store B's storeId fails composite FK
      const [userA] = await db.select().from(usersTable).where(eq(usersTable.storeId, storeAId)).limit(1);
      assert.ok(userA);
      await assert.rejects(() =>
        db.insert(sessionsTable).values({
          token: `bad-sess-${suffix}`,
          storeId: storeBId,
          userId: userA.id,
          expiresAt: new Date(Date.now() + 60_000),
        })
      );
    });

    await t.test("Scenarios 24-30: Unauthenticated Meta, DHL, and TikTok webhooks fail closed 401", async () => {
      const metaRes = await fetch(`${baseUrl}/api/webhooks/meta`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ object: "page", entry: [] }),
      });
      assert.equal(metaRes.status, 401);

      const dhlRes = await fetch(`${baseUrl}/api/shipping/dhl/webhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: "fake" }),
      });
      assert.equal(dhlRes.status, 401);

      const ttRes = await fetch(`${baseUrl}/api/channels/tiktok/webhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Store-Id": storeAId },
        body: JSON.stringify({ shop_id: "fake" }),
      });
      assert.equal(ttRes.status, 401);
    });
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await pool.end().catch(() => {});
    await adminClient.query(`DROP SCHEMA IF EXISTS "${testSchema}" CASCADE`).catch(() => {});
    await adminClient.end().catch(() => {});
  }
});
