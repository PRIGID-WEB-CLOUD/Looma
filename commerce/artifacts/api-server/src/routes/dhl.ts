import { Router, type Response } from "express";
import { requireAdmin } from "../middleware/requireAdmin";
import { db, appSettingsTable, storesTable, ordersTable } from "@workspace/db";
import { addEvent } from "./channels";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "crypto";
import { type TenantRequest } from "../middleware/tenantContext";

const router = Router();

// Public webhook for DHL express flight scans and parcel updates
router.post("/shipping/dhl/webhook", async (req: TenantRequest, res: Response) => {
  try {
    const payload = (req.body || {}) as Record<string, any>;
    let storeId = req.storeId;

    const candidateStoreRef =
      (typeof req.query.storeId === "string" ? req.query.storeId : undefined) ||
      (typeof req.headers["x-store-id"] === "string" ? req.headers["x-store-id"] : undefined) ||
      (typeof payload.storeId === "string" ? payload.storeId : undefined);

    if (!storeId && candidateStoreRef?.trim()) {
      const [storeRow] = await db
        .select({ id: storesTable.id })
        .from(storesTable)
        .where(eq(storesTable.id, candidateStoreRef.trim()))
        .limit(1);
      storeId = storeRow?.id;
    }

    if (!storeId && typeof payload.storeSlug === "string" && payload.storeSlug.trim()) {
      const [storeRow] = await db
        .select({ id: storesTable.id })
        .from(storesTable)
        .where(eq(storesTable.slug, payload.storeSlug.trim().toLowerCase()))
        .limit(1);
      storeId = storeRow?.id;
    }

    const orderRef =
      (typeof payload.orderId === "string" ? payload.orderId : undefined) ||
      (typeof payload.orderReference === "string" ? payload.orderReference : undefined);
    if (!storeId && orderRef?.trim()) {
      const [orderRow] = await db
        .select({ storeId: ordersTable.storeId })
        .from(ordersTable)
        .where(eq(ordersTable.id, orderRef.trim()))
        .limit(1);
      storeId = orderRow?.storeId;
    }

    if (!storeId) {
      return res.status(400).json({
        error: "Unable to map DHL webhook event to a store tenant.",
        code: "UNMAPPED_TENANT",
      });
    }

    await addEvent(
      "dhl",
      "Scan Update",
      `DHL Express event: ${payload?.eventCode || "transit_scan"}`,
      "sync",
      storeId
    );
    return res.json({ status: "ACKNOWLEDGED", storeId });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Admin-only DHL logistics endpoints
router.use("/shipping/dhl", requireAdmin);

router.get("/shipping/dhl/config", async (req: TenantRequest, res: Response) => {
  try {
    const storeId = req.storeId!;
    const rows = await db.select().from(appSettingsTable).where(eq(appSettingsTable.storeId, storeId));
    const settings = Object.fromEntries(rows.map((r) => [r.key, r.value]));

    return res.json({
      apiKey: settings.dhl_api_key || "",
      apiSecretConfigured: Boolean(settings.dhl_api_secret),
      accountNumber: settings.dhl_account_number || "",
      pickupLocation: settings.dhl_pickup_location || "PARIS-CDG-CENTRAL",
      paperlessTrade: settings.dhl_paperless_trade !== "false",
      signatureRequired: settings.dhl_signature_required !== "false",
      connected: Boolean(settings.dhl_api_key && settings.dhl_account_number),
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post("/shipping/dhl/config", async (req: TenantRequest, res: Response) => {
  try {
    const storeId = req.storeId!;
    const { apiKey, apiSecret, accountNumber, pickupLocation, paperlessTrade, signatureRequired } = req.body;

    const entries = [
      ["dhl_api_key", apiKey],
      ["dhl_account_number", accountNumber],
      ["dhl_pickup_location", pickupLocation || "PARIS-CDG-CENTRAL"],
      ["dhl_paperless_trade", String(paperlessTrade ?? true)],
      ["dhl_signature_required", String(signatureRequired ?? true)],
    ];

    if (apiSecret && apiSecret !== "●●●●●●●●") {
      entries.push(["dhl_api_secret", apiSecret]);
    }

    for (const [key, value] of entries) {
      if (value !== undefined) {
        await db
          .insert(appSettingsTable)
          .values({ id: randomUUID(), storeId, key, value, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: [appSettingsTable.storeId, appSettingsTable.key],
            set: { value, updatedAt: new Date() },
          });
      }
    }

    await addEvent(
      "dhl",
      "Settings updated",
      "DHL Express Worldwide Logistics connector settings updated",
      "info",
      storeId
    );

    return res.json({ success: true, message: "DHL Express settings saved successfully" });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post("/shipping/dhl/generate-waybill", async (req: TenantRequest, res: Response) => {
  try {
    const storeId = req.storeId!;
    const { orderId } = req.body;
    const trackingNumber = `DHL-${Math.floor(1000000000 + Math.random() * 9000000000)}`;

    await addEvent(
      "dhl",
      "Air Waybill Generated",
      `Generated DHL Air Waybill #${trackingNumber} for Order #${orderId || "TEST"}`,
      "sync",
      storeId
    );

    return res.json({
      success: true,
      trackingNumber,
      carrier: "DHL Express Worldwide",
      estimatedDelivery: "24-48 Hours Priority Air",
      commercialInvoiceUrl: `/api/shipping/dhl/invoices/${trackingNumber}.pdf`,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
