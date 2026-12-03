import { randomUUID } from "crypto";
import { Router } from "express";
import { requireAdmin } from "../middleware/requireAdmin";
import { db, appSettingsTable } from "@workspace/db";
import { addEvent } from "./channels";
import { eq } from "drizzle-orm";
import { type TenantRequest } from "../middleware/tenantContext";
import { encryptCredential, isEncryptedCredential } from "../services/credentialVault";

const router = Router();

// Public config for storefront PayPal checkout rendering (SDK client ID)
router.get("/payments/paypal/public-config", async (req: TenantRequest, res) => {
  const storeId = req.storeId;
  if (!storeId) {
    return res.status(404).json({ error: "Store context not found." });
  }
  try {
    const rows = await db.select().from(appSettingsTable).where(eq(appSettingsTable.storeId, storeId));
    const settings = Object.fromEntries(rows.map((r) => [r.key, r.value]));

    return res.json({
      clientId: settings.paypal_client_id || "",
      currency: settings.paypal_currency || "USD",
      environment: settings.paypal_environment || "sandbox",
      payIn4Enabled: settings.paypal_pay_in_4 !== "false",
      enabled: Boolean(settings.paypal_client_id),
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Admin-only PayPal management endpoints
router.use("/payments/paypal", requireAdmin);

router.get("/payments/paypal/config", async (req: TenantRequest, res) => {
  const storeId = req.storeId!;
  try {
    const rows = await db.select().from(appSettingsTable).where(eq(appSettingsTable.storeId, storeId));
    const settings = Object.fromEntries(rows.map((r) => [r.key, r.value]));

    return res.json({
      clientId: settings.paypal_client_id || "",
      clientSecretConfigured: Boolean(settings.paypal_client_secret),
      environment: settings.paypal_environment || "sandbox",
      currency: settings.paypal_currency || "USD",
      payIn4Enabled: settings.paypal_pay_in_4 !== "false",
      autoCapture: settings.paypal_auto_capture !== "false",
      connected: Boolean(settings.paypal_client_id && settings.paypal_client_secret),
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.post("/payments/paypal/config", async (req: TenantRequest, res) => {
  const storeId = req.storeId!;
  try {
    const { clientId, clientSecret, environment, currency, payIn4Enabled, autoCapture } = req.body;

    const entries = [
      ["paypal_client_id", clientId],
      ["paypal_environment", environment || "sandbox"],
      ["paypal_currency", currency || "USD"],
      ["paypal_pay_in_4", String(payIn4Enabled ?? true)],
      ["paypal_auto_capture", String(autoCapture ?? true)],
    ];

    if (clientSecret && typeof clientSecret === "string" && clientSecret !== "●●●●●●●●") {
      const encryptedSecret = isEncryptedCredential(clientSecret)
        ? clientSecret
        : encryptCredential(clientSecret);
      entries.push(["paypal_client_secret", encryptedSecret]);
    }

    for (const [key, value] of entries) {
      if (value !== undefined) {
        await db
          .insert(appSettingsTable)
          .values({ id: randomUUID(), key, value, storeId, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: [appSettingsTable.storeId, appSettingsTable.key],
            set: { value, updatedAt: new Date() },
          });
      }
    }

    await addEvent(
      "paypal",
      "Configuration updated",
      "PayPal & Pay in 4 gateway configuration updated",
      "info",
      storeId
    );

    return res.json({ success: true, message: "PayPal settings saved successfully" });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
