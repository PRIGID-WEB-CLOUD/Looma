import { Router, type Response } from "express";
import { requireAdmin } from "../middleware/requireAdmin";
import { db, appSettingsTable, ordersTable } from "@workspace/db";
import { addEvent } from "./channels";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";
import { type TenantRequest } from "../middleware/tenantContext";
import { encryptCredential, isEncryptedCredential } from "../services/credentialVault";
import { verifyDhlWebhookSignature } from "../services/externalWebhookSecurity";

const router = Router();

// Public webhook for DHL express flight scans and parcel updates (HMAC-verified, fail-closed)
router.post("/shipping/dhl/webhook", async (req: TenantRequest, res: Response) => {
  try {
    const rawBody = (req as unknown as { rawBody?: string }).rawBody ?? JSON.stringify(req.body ?? {});
    const sigHeader =
      (req.get("x-dhl-signature") || req.get("x-webhook-signature") || "").trim() || undefined;
    const verification = verifyDhlWebhookSignature(
      rawBody,
      sigHeader,
      process.env.DHL_WEBHOOK_SECRET
    );
    if (!verification.valid) {
      return res.status(401).json({
        error: verification.reason || "Unauthorized DHL webhook signature.",
        code: "INVALID_WEBHOOK_SIGNATURE",
      });
    }

    const payload = (req.body || {}) as Record<string, any>;
    const orderRef =
      (typeof payload.orderId === "string" ? payload.orderId : undefined) ||
      (typeof payload.orderReference === "string" ? payload.orderReference : undefined);

    // Derive store strictly from a real persisted order record (never trust unverified storeId/storeSlug)
    let storeId: string | undefined;
    if (orderRef?.trim()) {
      const [orderRow] = await db
        .select({ storeId: ordersTable.storeId })
        .from(ordersTable)
        .where(eq(ordersTable.id, orderRef.trim()))
        .limit(1);
      storeId = orderRow?.storeId;
    }

    if (!storeId) {
      return res.status(400).json({
        error: "Unable to map DHL webhook event to a verified order/store tenant.",
        code: "UNMAPPED_TENANT",
      });
    }

    await addEvent(
      "dhl",
      "Scan Update",
      `DHL Express event: ${String(payload?.eventCode || "transit_scan").slice(0, 80)}`,
      "sync",
      storeId
    );
    return res.json({ status: "ACKNOWLEDGED", storeId });
  } catch (err: any) {
    return res.status(500).json({ error: "Failed to process DHL webhook." });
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

    if (apiSecret && typeof apiSecret === "string" && apiSecret !== "●●●●●●●●") {
      const encryptedSecret = isEncryptedCredential(apiSecret)
        ? apiSecret
        : encryptCredential(apiSecret);
      entries.push(["dhl_api_secret", encryptedSecret]);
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
