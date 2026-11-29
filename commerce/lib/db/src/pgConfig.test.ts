import test from "node:test";
import assert from "node:assert/strict";
import { resolvePgPoolConfig } from "./pgConfig";

test("resolvePgPoolConfig defaults remote Postgres hosts to strict TLS verification and strips ambiguous sslmode", () => {
  const res = resolvePgPoolConfig(
    "postgresql://user:pass@dpg-12345.oregon-postgres.render.com/looma?sslmode=require",
    {}
  );

  assert.equal(res.sslEnabled, true);
  assert.equal(res.rejectUnauthorized, true);
  assert.equal(res.sslMode, "require");
  assert.deepEqual(res.poolConfig.ssl, { rejectUnauthorized: true });
  assert.equal(
    res.poolConfig.connectionString,
    "postgresql://user:pass@dpg-12345.oregon-postgres.render.com/looma"
  );
});

test("resolvePgPoolConfig honors explicit verify-full and custom inline CA certificate", () => {
  const fakeCa = "-----BEGIN CERTIFICATE-----\\nABC123\\n-----END CERTIFICATE-----";
  const res = resolvePgPoolConfig(
    "postgresql://user:pass@db.example.com:5432/prod?sslmode=verify-full",
    { DATABASE_SSL_CA: fakeCa }
  );

  assert.equal(res.sslEnabled, true);
  assert.equal(res.rejectUnauthorized, true);
  assert.equal(res.hasCustomCa, true);
  assert.deepEqual(res.poolConfig.ssl, {
    rejectUnauthorized: true,
    ca: "-----BEGIN CERTIFICATE-----\nABC123\n-----END CERTIFICATE-----",
  });
});

test("resolvePgPoolConfig disables SSL by default only for local hosts unless requested", () => {
  const localDefault = resolvePgPoolConfig("postgresql://postgres:postgres@127.0.0.1:5432/app", {});
  assert.equal(localDefault.sslEnabled, false);
  assert.equal(localDefault.poolConfig.ssl, false);

  const localForced = resolvePgPoolConfig(
    "postgresql://postgres:postgres@localhost:5432/app?sslmode=verify-full",
    {}
  );
  assert.equal(localForced.sslEnabled, true);
  assert.equal(localForced.rejectUnauthorized, true);
});

test("resolvePgPoolConfig allows explicit PGSSLMODE=disable or no-verify only when explicitly configured", () => {
  const disabled = resolvePgPoolConfig("postgresql://user:pass@dpg-internal/app", {
    PGSSLMODE: "disable",
  });
  assert.equal(disabled.sslEnabled, false);
  assert.equal(disabled.poolConfig.ssl, false);

  const noVerify = resolvePgPoolConfig(
    "postgresql://user:pass@dpg-internal/app?sslmode=no-verify",
    {}
  );
  assert.equal(noVerify.sslEnabled, true);
  assert.equal(noVerify.rejectUnauthorized, false);
  assert.deepEqual(noVerify.poolConfig.ssl, { rejectUnauthorized: false });
});

test("resolvePgPoolConfig uses ssl: false for Cloudflare Hyperdrive internal proxy hosts while enforcing strict TLS for direct Neon hosts", () => {
  const hyperdrive = resolvePgPoolConfig(
    "postgresql://neondb_owner:secret@42733ba1ed544ceb9ab1d29b0b6d0b5e.hyperdrive.local:5432/neondb",
    {}
  );
  assert.equal(hyperdrive.sslEnabled, false);
  assert.equal(hyperdrive.poolConfig.ssl, false);

  const directNeon = resolvePgPoolConfig(
    "postgresql://neondb_owner:secret@ep-odd-frog-be1jb7ws-pooler.c-9.us-east-2.aws.neon.tech:5432/neondb?sslmode=require",
    {}
  );
  assert.equal(directNeon.sslEnabled, true);
  assert.equal(directNeon.rejectUnauthorized, true);
  assert.deepEqual(directNeon.poolConfig.ssl, { rejectUnauthorized: true });
});
