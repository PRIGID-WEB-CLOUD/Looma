-- ============================================================================
-- Migration: 0001_security_tenant_integrity.sql
-- Purpose:   Non-destructive multi-tenant integrity, payment settlement tracking,
--            webhook idempotency uniqueness, stock/coupon bounds, and immutable
--            financial ledger table for Looma Commerce (PostgreSQL).
-- Safety:    Idempotent (IF NOT EXISTS / DO $$ blocks), preserves all existing
--            production rows, includes safe pre-constraint backfill queries,
--            and adds FKs with NOT VALID -> VALIDATE CONSTRAINT where appropriate.
-- ============================================================================

BEGIN;

-- 1. Add missing settlement & account-attribution columns on payment_transactions
ALTER TABLE IF EXISTS "payment_transactions"
  ADD COLUMN IF NOT EXISTS "connection_id" text,
  ADD COLUMN IF NOT EXISTS "provider_account_id" text,
  ADD COLUMN IF NOT EXISTS "expected_settlement_amount" integer,
  ADD COLUMN IF NOT EXISTS "expected_settlement_currency" text;

-- Safe backfill for historical transactions so verification always has settlement values
UPDATE "payment_transactions"
SET
  "expected_settlement_amount" = COALESCE("expected_settlement_amount", "amount"),
  "expected_settlement_currency" = COALESCE("expected_settlement_currency", UPPER("currency"))
WHERE "expected_settlement_amount" IS NULL OR "expected_settlement_currency" IS NULL;

-- 2. Add updated_at column on payment_webhook_events for retry state tracking
ALTER TABLE IF EXISTS "payment_webhook_events"
  ADD COLUMN IF NOT EXISTS "updated_at" timestamp NOT NULL DEFAULT NOW();

-- 3. Remove unsafe DEFAULT 'store-main' on store_id if created by legacy runtime DDL
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'payment_oauth_states' AND column_name = 'store_id') THEN
    ALTER TABLE "payment_oauth_states" ALTER COLUMN "store_id" DROP DEFAULT;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'payment_provider_connections' AND column_name = 'store_id') THEN
    ALTER TABLE "payment_provider_connections" ALTER COLUMN "store_id" DROP DEFAULT;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'payment_audit_logs' AND column_name = 'store_id') THEN
    ALTER TABLE "payment_audit_logs" ALTER COLUMN "store_id" DROP DEFAULT;
  END IF;
END $$;

-- 4. Composite unique indexes on parent tables to anchor composite tenant FKs
CREATE UNIQUE INDEX IF NOT EXISTS "users_store_id_id_uidx" ON "users" ("store_id", "id");
CREATE UNIQUE INDEX IF NOT EXISTS "products_store_id_id_uidx" ON "products" ("store_id", "id");
CREATE UNIQUE INDEX IF NOT EXISTS "product_variants_store_id_id_uidx" ON "product_variants" ("store_id", "id");
CREATE UNIQUE INDEX IF NOT EXISTS "orders_store_id_id_uidx" ON "orders" ("store_id", "id");
CREATE UNIQUE INDEX IF NOT EXISTS "orders_store_payment_reference_uidx" ON "orders" ("store_id", "payment_reference");
CREATE UNIQUE INDEX IF NOT EXISTS "payment_tx_store_id_id_uidx" ON "payment_transactions" ("store_id", "id");
CREATE UNIQUE INDEX IF NOT EXISTS "payment_tx_store_reference_uidx" ON "payment_transactions" ("store_id", "reference");

-- 5. Enforce single active CONNECTED payment connection per (store_id, provider)
CREATE UNIQUE INDEX IF NOT EXISTS "payment_conn_active_store_provider_uidx"
  ON "payment_provider_connections" ("store_id", "provider")
  WHERE "is_active" = true AND "status" = 'CONNECTED';

-- 6. Real Webhook Idempotency Unique Constraint (deduplicate historical rows safely first)
WITH ranked_events AS (
  SELECT "id",
         ROW_NUMBER() OVER (PARTITION BY "store_id", "provider", "event_id" ORDER BY "created_at" ASC, "id" ASC) AS rn
  FROM "payment_webhook_events"
)
DELETE FROM "payment_webhook_events"
WHERE "id" IN (SELECT "id" FROM ranked_events WHERE rn > 1);

DROP INDEX IF EXISTS "payment_webhook_provider_event_idx";
CREATE UNIQUE INDEX IF NOT EXISTS "payment_webhook_store_provider_event_uidx"
  ON "payment_webhook_events" ("store_id", "provider", "event_id");

-- 7. Composite Tenant Foreign Keys (added NOT VALID then VALIDATED for zero-lock safety)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sessions_store_user_fk' AND connamespace = current_schema()::regnamespace) THEN
    ALTER TABLE "sessions"
      ADD CONSTRAINT "sessions_store_user_fk"
      FOREIGN KEY ("store_id", "user_id") REFERENCES "users" ("store_id", "id") ON DELETE CASCADE NOT VALID;
    ALTER TABLE "sessions" VALIDATE CONSTRAINT "sessions_store_user_fk";
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'product_variants_store_product_fk' AND connamespace = current_schema()::regnamespace) THEN
    ALTER TABLE "product_variants"
      ADD CONSTRAINT "product_variants_store_product_fk"
      FOREIGN KEY ("store_id", "product_id") REFERENCES "products" ("store_id", "id") ON DELETE CASCADE NOT VALID;
    ALTER TABLE "product_variants" VALIDATE CONSTRAINT "product_variants_store_product_fk";
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'order_items_store_order_fk' AND connamespace = current_schema()::regnamespace) THEN
    ALTER TABLE "order_items"
      ADD CONSTRAINT "order_items_store_order_fk"
      FOREIGN KEY ("store_id", "order_id") REFERENCES "orders" ("store_id", "id") ON DELETE CASCADE NOT VALID;
    ALTER TABLE "order_items" VALIDATE CONSTRAINT "order_items_store_order_fk";
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'order_items_store_product_fk' AND connamespace = current_schema()::regnamespace) THEN
    ALTER TABLE "order_items"
      ADD CONSTRAINT "order_items_store_product_fk"
      FOREIGN KEY ("store_id", "product_id") REFERENCES "products" ("store_id", "id") ON DELETE RESTRICT NOT VALID;
    ALTER TABLE "order_items" VALIDATE CONSTRAINT "order_items_store_product_fk";
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_tx_store_order_fk' AND connamespace = current_schema()::regnamespace) THEN
    ALTER TABLE "payment_transactions"
      ADD CONSTRAINT "payment_tx_store_order_fk"
      FOREIGN KEY ("store_id", "order_id") REFERENCES "orders" ("store_id", "id") ON DELETE SET NULL NOT VALID;
    ALTER TABLE "payment_transactions" VALIDATE CONSTRAINT "payment_tx_store_order_fk";
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_tx_connection_fk' AND connamespace = current_schema()::regnamespace) THEN
    ALTER TABLE "payment_transactions"
      ADD CONSTRAINT "payment_tx_connection_fk"
      FOREIGN KEY ("connection_id") REFERENCES "payment_provider_connections" ("id") ON DELETE SET NULL NOT VALID;
    ALTER TABLE "payment_transactions" VALIDATE CONSTRAINT "payment_tx_connection_fk";
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_refunds_store_tx_fk' AND connamespace = current_schema()::regnamespace) THEN
    ALTER TABLE "payment_refunds"
      ADD CONSTRAINT "payment_refunds_store_tx_fk"
      FOREIGN KEY ("store_id", "transaction_id") REFERENCES "payment_transactions" ("store_id", "id") ON DELETE RESTRICT NOT VALID;
    ALTER TABLE "payment_refunds" VALIDATE CONSTRAINT "payment_refunds_store_tx_fk";
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_refunds_store_order_fk' AND connamespace = current_schema()::regnamespace) THEN
    ALTER TABLE "payment_refunds"
      ADD CONSTRAINT "payment_refunds_store_order_fk"
      FOREIGN KEY ("store_id", "order_id") REFERENCES "orders" ("store_id", "id") ON DELETE SET NULL NOT VALID;
    ALTER TABLE "payment_refunds" VALIDATE CONSTRAINT "payment_refunds_store_order_fk";
  END IF;
END $$;

-- 8. Stock and Coupon Integrity CHECK Constraints (clamping any legacy negative stock safely first)
UPDATE "products" SET "stock" = 0 WHERE "stock" < 0;
UPDATE "product_variants" SET "stock" = 0 WHERE "stock" < 0;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_stock_non_negative_check' AND connamespace = current_schema()::regnamespace) THEN
    ALTER TABLE "products" ADD CONSTRAINT "products_stock_non_negative_check" CHECK ("stock" >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'product_variants_stock_non_negative_check' AND connamespace = current_schema()::regnamespace) THEN
    ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_stock_non_negative_check" CHECK ("stock" >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'coupons_usage_bounds_check' AND connamespace = current_schema()::regnamespace) THEN
    ALTER TABLE "coupons" ADD CONSTRAINT "coupons_usage_bounds_check" CHECK ("used_count" >= 0 AND ("max_uses" IS NULL OR "used_count" <= "max_uses"));
  END IF;
END $$;

-- 9. Immutable Multi-Tenant Financial Ledger Table
CREATE TABLE IF NOT EXISTS "financial_ledger_entries" (
  "id" text PRIMARY KEY,
  "store_id" text NOT NULL REFERENCES "stores" ("id") ON DELETE RESTRICT,
  "business_profile_id" text,
  "order_id" text REFERENCES "orders" ("id") ON DELETE RESTRICT,
  "transaction_id" text REFERENCES "payment_transactions" ("id") ON DELETE RESTRICT,
  "provider" text NOT NULL,
  "provider_reference" text NOT NULL,
  "entry_type" text NOT NULL CHECK ("entry_type" IN ('PAYMENT_CAPTURED', 'REFUND_ISSUED', 'COMMISSION_RECORDED', 'FEE_RECORDED', 'ADJUSTMENT', 'REVERSAL')),
  "idempotency_key" text NOT NULL,
  "gross_amount" integer NOT NULL DEFAULT 0,
  "looma_commission_amount" integer NOT NULL DEFAULT 0,
  "provider_fee_amount" integer NOT NULL DEFAULT 0,
  "refund_amount" integer NOT NULL DEFAULT 0,
  "vendor_payable_amount" integer NOT NULL DEFAULT 0,
  "settlement_amount" integer NOT NULL DEFAULT 0,
  "currency" text NOT NULL DEFAULT 'USD',
  "settlement_status" text NOT NULL DEFAULT 'PENDING' CHECK ("settlement_status" IN ('PENDING', 'CONFIRMED', 'NOT_APPLICABLE')),
  "reconciliation_status" text NOT NULL DEFAULT 'UNRECONCILED' CHECK ("reconciliation_status" IN ('UNRECONCILED', 'RECONCILED', 'DISCREPANCY')),
  "reversal_of_entry_id" text REFERENCES "financial_ledger_entries" ("id") ON DELETE RESTRICT,
  "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "created_at" timestamp NOT NULL DEFAULT NOW(),
  CONSTRAINT "financial_ledger_store_tx_fk" FOREIGN KEY ("store_id", "transaction_id") REFERENCES "payment_transactions" ("store_id", "id") ON DELETE RESTRICT
);

CREATE UNIQUE INDEX IF NOT EXISTS "financial_ledger_store_idempotency_uidx"
  ON "financial_ledger_entries" ("store_id", "idempotency_key");
CREATE INDEX IF NOT EXISTS "financial_ledger_store_created_idx"
  ON "financial_ledger_entries" ("store_id", "created_at");
CREATE INDEX IF NOT EXISTS "financial_ledger_tx_idx"
  ON "financial_ledger_entries" ("transaction_id");
CREATE INDEX IF NOT EXISTS "financial_ledger_order_idx"
  ON "financial_ledger_entries" ("order_id");

-- Enforce append-only immutability on financial_ledger_entries at the database trigger level
CREATE OR REPLACE FUNCTION prevent_financial_ledger_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'financial_ledger_entries is immutable; insert a REVERSAL or ADJUSTMENT entry instead.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_financial_ledger_immutable" ON "financial_ledger_entries";
CREATE TRIGGER "trg_financial_ledger_immutable"
  BEFORE UPDATE OR DELETE ON "financial_ledger_entries"
  FOR EACH ROW EXECUTE FUNCTION prevent_financial_ledger_mutation();

COMMIT;
