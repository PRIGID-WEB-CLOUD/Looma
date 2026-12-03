-- Migration 0002: Soft-delete support for buyer marketplace order history
-- Preserves orders for sellers, admins, receipts, refunds, payment transactions,
-- and append-only financial_ledger_entries (ON DELETE RESTRICT).

ALTER TABLE "orders"
  ADD COLUMN IF NOT EXISTS "deleted_by_buyer_at" timestamp;

CREATE INDEX IF NOT EXISTS "orders_buyer_deleted_idx"
  ON "orders" ("buyer_firebase_uid", "deleted_by_buyer_at");
