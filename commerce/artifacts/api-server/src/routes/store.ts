import { Router, type Request, type Response } from "express";
import { randomBytes, randomUUID } from "crypto";
import {
  db, productsTable, categoriesTable, ordersTable, productVariantsTable,
  mediaItemsTable, blogPostsTable, couponsTable, usersTable, teamMembersTable, sessionsTable,
  paymentTransactionsTable, orderItemsTable, appSettingsTable,
  messagesTable, showroomLocationsTable, storesTable,
  type AddressSnapshot, type OrderItem,
} from "@workspace/db";
import { and, eq, ne, desc, sql, like, gte, gt, isNull, lt, or, inArray } from "drizzle-orm";
import { eprolo } from "../services/eprolo";
import { getEproloConfig } from "./eprolo";
import { getSessionUser, requireAdmin } from "../middleware/requireAdmin";
import { validate } from "../middleware/validate";
import { z } from "zod";
import { eventBus } from "../lib/eventBus";
import { cartPricing } from "./ecommerce";
import { sendEmail, buildOrderConfirmationEmail, buildOrderStatusUpdateEmail, getStoreUrl, loadBrandingCache } from "../services/mailer";
import { checkAndEmitLowStock } from "./low-stock";
import { checkProductQuota, checkTeamQuota } from "../lib/tenantLimits";
import {
  sendWhatsAppNotification,
  buildWhatsAppOrderConfirmationMessage,
  buildWhatsAppOrderStatusUpdateMessage,
} from "../services/whatsappService";
import { enqueueOutboxEvent, processPendingOutbox } from "../services/firestoreSyncWorker";
import { enqueueProductOutboxSnapshot, restoreOrderInventoryTx } from "../services/inventoryService";
import { paymentService } from "../services/payments";
import { type TenantRequest } from "../middleware/tenantContext";
import { isHttpsRequest } from "../lib/cookieConfig";
import { countryCodeToCallingCode, resolveOrderCustomerPhone } from "../lib/notifications";
import {
  ensureDefaultMotherCategoriesForStore,
  isDefaultMotherCategory,
  slugifyCategoryName,
} from "../lib/marketplaceCategories";

const router = Router();
const CART_COOKIE = "luxe_cart";

const BOUTIQUE_METADATA: Record<string, {
  name: string;
  short_name: string;
  tagline: string;
  primary_color: string;
  bg_color: string;
  typography: string;
  hero_headline: string;
  hero_subheadline: string;
  hero_image: string;
  valet: string;
  hospitality: string;
  currency: string;
}> = {
  "maison-moretti": {
    name: "Maison Moretti Milano",
    short_name: "MORETTI",
    tagline: "Florentine Bespoke Leathercraft & Footwear",
    primary_color: "#854d0e",
    bg_color: "#18181b",
    typography: "'Playfair Display', Georgia, serif",
    hero_headline: "Hand-Burnished <br /><span class=\"italic font-light\">Florentine Leather</span>",
    hero_subheadline: "Master craftsmen hand-stitching Louisiana alligator, Tuscan calfskin, and bespoke weekender luggage in Milan.",
    hero_image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?q=80&w=2012&auto=format&fit=crop",
    valet: "Chauffeured arrival service at Via Montenapoleone salon entrance.",
    hospitality: "Bespoke leather monogramming and espresso bar upon your arrival.",
    currency: "EUR",
  },
  "aurelia-jewels": {
    name: "Aurelia Haute Joaillerie",
    short_name: "AURELIA",
    tagline: "High Jewelry, Rare Diamonds & Solitaires",
    primary_color: "#b45309",
    bg_color: "#0f172a",
    typography: "'Cinzel', 'Playfair Display', serif",
    hero_headline: "Brilliance in <br /><span class=\"italic font-light\">Pure Platinum & Gold</span>",
    hero_subheadline: "Ethically sourced certified diamonds, untreated Ceylon sapphires, and bespoke heirloom commissions.",
    hero_image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?q=80&w=2070&auto=format&fit=crop",
    valet: "Discreet subterranean security entrance and armored courier dispatch.",
    hospitality: "Private gemological viewing vault with dedicated master jeweler consultation.",
    currency: "USD",
  },
  "kurogane": {
    name: "Kurogane Horology",
    short_name: "KUROGANE",
    tagline: "Precision Haute Horlogerie & Complications",
    primary_color: "#0284c7",
    bg_color: "#090d16",
    typography: "'Manrope', 'Inter', sans-serif",
    hero_headline: "The Art of <br /><span class=\"italic font-light\">Micro-Mechanical Mastery</span>",
    hero_subheadline: "Handcrafted complications, skeleton tourbillons, and titanium cases engineered to one-tenth of a micron in Tokyo.",
    hero_image: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?q=80&w=2087&auto=format&fit=crop",
    valet: "Private Ginza penthouse reception and executive transfer service.",
    hospitality: "Master watchmaker bench preview and ceremonial matcha service.",
    currency: "USD",
  },
  "atelier-celeste": {
    name: "Atelier Céleste",
    short_name: "CÉLESTE",
    tagline: "Haute Couture, Silk Eveningwear & Tailoring",
    primary_color: "#4338ca",
    bg_color: "#09090b",
    typography: "'Noto Serif', 'Georgia', serif",
    hero_headline: "Silk Georgette & <br /><span class=\"italic font-light\">Bespoke Silhouettes</span>",
    hero_subheadline: "Made-to-measure evening gowns, double-breasted tuxedo suiting, and pure Grade-A Mongolian cashmere.",
    hero_image: "https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=2076&auto=format&fit=crop",
    valet: "Complimentary private concierge and valet available at Mayfair Atelier entrance.",
    hospitality: "Private salon fittings and vintage champagne service upon arrival.",
    currency: "GBP",
  },
  "luxe-boutique": {
    name: "Luxe Boutique Ateliers",
    short_name: "LUXE",
    tagline: "Flagship Luxury Fashion, Objects & Decor",
    primary_color: "#006c49",
    bg_color: "#0f172a",
    typography: "'Playfair Display', Georgia, serif",
    hero_headline: "Architectural <br /><span class=\"italic font-light\">Elegance</span>",
    hero_subheadline: "Discover our latest release: A study in precision tailoring, fine leathercraft, and sculptural decor.",
    hero_image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=2070&auto=format&fit=crop",
    valet: "Complimentary valet parking is available at the main entrance.",
    hospitality: "Enjoy our signature champagne service upon your arrival.",
    currency: "USD",
  },
};

router.get("/store/branding", async (req: TenantRequest, res: Response) => {
  try {
    const store = req.store;
    if (!store) return res.status(404).json({ error: "Store not found" });

    const user = await getSessionUser(req, store.id).catch(() => null);
    const isAdmin = user && (user.role === "BUSINESS" || user.role === "BUSINESS_OWNER" || user.role === "PLATFORM_ADMIN");

    const rows = await db
      .select()
      .from(appSettingsTable)
      .where(eq(appSettingsTable.storeId, store.id))
      .catch(() => []);
    const settings = Object.fromEntries(rows.map((r) => [r.key, r.value]));

    const neutralMeta = {
      name: store.name || "Boutique",
      short_name: (store.name || "BOUTIQUE").slice(0, 12).toUpperCase(),
      tagline: "Curated Collections & Luxury Atelier",
      primary_color: "#006c49",
      bg_color: "#0f172a",
      typography: "'Playfair Display', Georgia, serif",
      hero_headline: `${store.name || "Curated"} <br /><span class="italic font-light">Collections</span>`,
      hero_subheadline: "Discover our curated seasonal pieces, craftsmanship, and signature objects.",
      hero_image: "",
      valet: "Complimentary arrival assistance available.",
      hospitality: "Private client styling and hospitality available by appointment.",
      currency: store.currency || "USD",
    };

    const meta = BOUTIQUE_METADATA[store.slug] || neutralMeta;

    return res.json({
      store_id: store.id,
      store_slug: store.slug,
      store_name: settings.store_name || store.name || meta.name,
      brand_logo_text: settings.brand_logo_text || meta.short_name,
      brand_tagline: settings.brand_tagline || meta.tagline,
      store_email: settings.store_email || "",
      store_currency: settings.store_currency || store.currency || meta.currency || "USD",
      store_timezone: settings.store_timezone || "UTC",
      store_country: settings.store_country || settings.country || "",
      store_country_code: (settings.store_country_code || settings.country_code || "").toUpperCase(),
      store_location: settings.store_location || settings.store_city || settings.brand_location || "",
      isPublished: store.publishStatus === "PUBLISHED" || store.isPublished === true,
      isAdmin: Boolean(isAdmin),
      brand_primary_color: settings.brand_primary_color || meta.primary_color,
      brand_bg_color: settings.brand_bg_color || meta.bg_color,
      brand_logo_url: settings.brand_logo_url || "",
      brand_typography: settings.brand_typography || meta.typography,
      brand_hero_headline: settings.brand_hero_headline || meta.hero_headline,
      brand_hero_subheadline: settings.brand_hero_subheadline || meta.hero_subheadline,
      brand_hero_image: settings.brand_hero_image || meta.hero_image,
      brand_valet_instructions: settings.brand_valet_instructions || meta.valet,
      brand_hospitality_notes: settings.brand_hospitality_notes || meta.hospitality,
    });
  } catch (error) {
    console.error("[Branding Error]", error);
    return res.status(500).json({ error: "Failed to fetch store branding." });
  }
});

async function checkoutSessionId(req: TenantRequest, res: Response) {
  const user = await getSessionUser(req, req.storeId);
  if (user) return `user:${user.id}`;
  const existing = req.cookies?.[CART_COOKIE] as string | undefined;
  if (existing && /^[A-Za-z0-9_-]{40,}$/.test(existing)) return `anon:${existing}`;
  const token = randomBytes(32).toString("base64url");
  res.cookie(CART_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(req),
    maxAge: 180 * 24 * 60 * 60 * 1000,
  });
  return `anon:${token}`;
}

// ── Products ──────────────────────────────────────────────────────────────────

async function enrichProduct(p: typeof productsTable.$inferSelect, storeId: string) {
  const cat = p.categoryId
    ? (await db.select().from(categoriesTable).where(and(eq(categoriesTable.id, p.categoryId), eq(categoriesTable.storeId, storeId))).limit(1))[0]
    : null;
  const variants = await db.select().from(productVariantsTable)
    .where(and(eq(productVariantsTable.productId, p.id), eq(productVariantsTable.storeId, storeId)));
  return {
    ...p,
    category: cat ? { id: cat.id, name: cat.name } : null,
    variants,
  };
}

const productSchema = z.object({
  name: z.preprocess(
    (val) => (typeof val === "string" ? val.trim() : String(val ?? "")),
    z.string().min(1, "Product name is required")
  ),
  price: z.preprocess((val) => {
    if (typeof val === "number") return val;
    if (typeof val === "string") {
      const parsed = parseFloat(val);
      return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  }, z.number().min(0, "Price must be a valid non-negative number")),
  categoryId: z.preprocess(
    (val) => (val === "" || val === "null" || val === undefined ? null : String(val)),
    z.string().nullable().optional()
  ),
  stock: z.preprocess((val) => {
    if (typeof val === "number") return Math.round(val);
    if (typeof val === "string") {
      const parsed = parseInt(val, 10);
      return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  }, z.number().int().min(0, "Stock must be a non-negative integer")),
  trackQuantity: z.preprocess(
    (val) => (typeof val === "boolean" ? val : Boolean(val)),
    z.boolean().optional().default(true)
  ),
  status: z.preprocess((val) => {
    if (typeof val === "string") {
      const upper = val.toUpperCase();
      if (["ACTIVE", "DRAFT", "ARCHIVED"].includes(upper)) return upper;
    }
    return "ACTIVE";
  }, z.enum(["ACTIVE", "DRAFT", "ARCHIVED"]).optional().default("ACTIVE")),
  imageUrl: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? null : String(val)),
    z.string().nullable().optional()
  ),
  description: z.preprocess(
    (val) => (val == null ? "" : String(val)),
    z.string().optional().default("")
  ),
  tags: z.preprocess((val) => {
    if (Array.isArray(val)) return JSON.stringify(val);
    if (typeof val === "string") return val;
    return null;
  }, z.string().nullable().optional()),
  metaSyncEnabled: z.preprocess(
    (val) => (typeof val === "boolean" ? val : Boolean(val)),
    z.boolean().optional().default(true)
  ),
  eproloProductId: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? null : String(val)),
    z.string().trim().max(200).nullable().optional()
  ),
  compareAtPrice: z.preprocess(
    (val) => (val === "" || val == null ? null : typeof val === "string" ? parseFloat(val) || null : typeof val === "number" ? val : null),
    z.number().nullable().optional()
  ),
  images: z.preprocess((val) => {
    if (Array.isArray(val)) return val.map((item) => String(item || "").trim()).filter(Boolean);
    if (typeof val === "string") {
      const trimmed = val.trim();
      if (!trimmed) return [];
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.map((item) => String(item || "").trim()).filter(Boolean);
      } catch {
        return [trimmed];
      }
    }
    return undefined;
  }, z.array(z.string()).nullable().optional()),
  seoTitle: z.preprocess(
    (val) => (val === "" || val == null ? null : String(val)),
    z.string().nullable().optional()
  ),
  seoDescription: z.preprocess(
    (val) => (val === "" || val == null ? null : String(val)),
    z.string().nullable().optional()
  ),
});

const variantSchema = z.object({
  size: z.string().trim().max(100).optional(),
  color: z.string().trim().max(100).optional(),
  stock: z.preprocess((val) => {
    if (typeof val === "number") return Math.round(val);
    if (typeof val === "string") return parseInt(val, 10) || 0;
    return 0;
  }, z.number().int().min(0).optional()),
  price: z.preprocess((val) => {
    if (val === null || val === undefined || val === "") return null;
    if (typeof val === "number") return val;
    if (typeof val === "string") return parseFloat(val) || 0;
    return null;
  }, z.number().min(0).nullable().optional()),
  sku: z.string().trim().max(100).optional(),
  eproloProductId: z.string().trim().max(200).nullable().optional(),
  eproloVariantId: z.string().trim().max(200).nullable().optional(),
});

router.get("/products", async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const user = await getSessionUser(req, storeId);
  const canManage = user && (user.role === "BUSINESS" || user.role === "BUSINESS_OWNER" || user.role === "PLATFORM_ADMIN");

  const prods = await db.select().from(productsTable)
    .where(and(
      eq(productsTable.storeId, storeId),
      canManage ? undefined : ne(productsTable.status, "ARCHIVED")
    ))
    .orderBy(desc(productsTable.createdAt));
  const enriched = await Promise.all(prods.map(p => enrichProduct(p, storeId)));
  res.json(enriched);
});

router.post("/products", requireAdmin, validate(productSchema), async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const quota = await checkProductQuota(storeId, req.store);
  if (!quota.allowed) {
    return res.status(403).json({
      error: `Product limit (${quota.limit}) reached for your ${quota.planTier} plan. Upgrade your plan to add more products.`,
      code: "PLAN_QUOTA_EXCEEDED",
    });
  }

  const body = req.body as z.infer<typeof productSchema>;
  const allowed = [
    "name", "price", "compareAtPrice", "categoryId", "stock", "trackQuantity",
    "status", "imageUrl", "images", "description", "tags", "seoTitle", "seoDescription",
    "metaSyncEnabled", "eproloProductId",
  ];
  const insertData: Record<string, unknown> = { 
    id: randomUUID(),
    storeId,
  };
  for (const k of allowed) {
    if (k in body && (body as Record<string, unknown>)[k] !== undefined) {
      insertData[k] = (body as Record<string, unknown>)[k];
    }
  }
  const [p] = await db.insert(productsTable).values(insertData as typeof productsTable.$inferInsert).returning();
  checkAndEmitLowStock(storeId).catch(() => {});
  await enqueueProductOutboxSnapshot(p.id, storeId, "PRODUCT_UPSERTED").catch(() => {});
  processPendingOutbox({ storeId }).catch(() => {});
  return res.status(201).json(await enrichProduct(p, storeId));
});

router.get("/products/:id", async (req: TenantRequest, res: Response) => {
  const productId = req.params.id as string;
  const storeId = req.storeId!;
  const user = await getSessionUser(req, storeId);
  const canManage = user && (user.role === "BUSINESS" || user.role === "BUSINESS_OWNER" || user.role === "PLATFORM_ADMIN");

  const rows = await db.select().from(productsTable).where(and(
    eq(productsTable.id, productId),
    eq(productsTable.storeId, storeId),
    ...(canManage ? [] : [ne(productsTable.status, "ARCHIVED")]),
  )).limit(1);
  if (!rows[0]) return res.status(404).json({ error: "Product not found" });
  return res.json(await enrichProduct(rows[0], storeId));
});

router.put("/products/:id", requireAdmin, async (req: TenantRequest, res: Response) => {
  const productId = req.params.id as string;
  const storeId = req.storeId!;
  
  const parsed = productSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    const issueDetails = parsed.error.issues.map(i => `${i.path.join(".") || "field"}: ${i.message}`).join(", ");
    return res.status(400).json({ error: `Invalid product fields: ${issueDetails}`, details: parsed.error.flatten(), issues: parsed.error.issues });
  }
  const allowed = [
    "name", "price", "compareAtPrice", "categoryId", "stock", "trackQuantity",
    "status", "imageUrl", "images", "description", "tags", "seoTitle", "seoDescription",
    "metaSyncEnabled", "eproloProductId",
  ];
  const updates: Record<string, unknown> = {};
  for (const k of allowed) {
    if (k in parsed.data && (parsed.data as Record<string, unknown>)[k] !== undefined) {
      updates[k] = (parsed.data as Record<string, unknown>)[k];
    }
  }
  const rows = await db.update(productsTable)
    .set(updates)
    .where(and(eq(productsTable.id, productId), eq(productsTable.storeId, storeId)))
    .returning();
  if (!rows[0]) return res.status(404).json({ error: "Product not found" });
  checkAndEmitLowStock(storeId).catch(() => {});
  await enqueueProductOutboxSnapshot(productId, storeId, "PRODUCT_UPSERTED").catch(() => {});
  processPendingOutbox({ storeId }).catch(() => {});
  return res.json(await enrichProduct(rows[0], storeId));
});

router.delete("/products/:id", requireAdmin, async (req: TenantRequest, res: Response) => {
  const productId = req.params.id as string;
  const storeId = req.storeId!;
  await db.delete(productsTable).where(and(eq(productsTable.id, productId), eq(productsTable.storeId, storeId)));
  checkAndEmitLowStock(storeId).catch(() => {});
  await enqueueProductOutboxSnapshot(productId, storeId, "PRODUCT_DELETED").catch(() => {});
  processPendingOutbox({ storeId }).catch(() => {});
  return res.json({ ok: true });
});

// ── Manual sync (stamp updatedAt to mark as manually synced) ──────────────────
router.post("/products/:id/sync", requireAdmin, async (req: TenantRequest, res: Response) => {
  const productId = req.params.id as string;
  const storeId = req.storeId!;
  const rows = await db.select().from(productsTable).where(and(eq(productsTable.id, productId), eq(productsTable.storeId, storeId))).limit(1);
  if (!rows[0]) return res.status(404).json({ error: "Product not found" });
  const updates = req.body as Partial<typeof productsTable.$inferInsert>;
  const allowed = ["name", "price", "compareAtPrice", "stock", "status", "imageUrl", "images", "description", "tags", "seoTitle", "seoDescription"];
  const patch: Record<string, unknown> = {};
  for (const k of allowed) if (k in updates) patch[k] = (updates as Record<string, unknown>)[k];
  const [updated] = await db.update(productsTable).set(patch).where(and(eq(productsTable.id, productId), eq(productsTable.storeId, storeId))).returning();
  await enqueueProductOutboxSnapshot(productId, storeId, "PRODUCT_UPSERTED").catch(() => {});
  processPendingOutbox({ storeId }).catch(() => {});
  return res.json({ ok: true, product: updated, syncedAt: new Date().toISOString() });
});

// ── Product Variants ──────────────────────────────────────────────────────────

// Helper to keep parent product stock synchronized with variant totals & check low stock
async function syncVariantStockToProduct(productId: string, storeId: string) {
  try {
    const variants = await db.select().from(productVariantsTable).where(and(eq(productVariantsTable.productId, productId), eq(productVariantsTable.storeId, storeId)));
    if (variants.length > 0) {
      const totalStock = variants.reduce((acc, v) => acc + (v.stock ?? 0), 0);
      await db.update(productsTable).set({ stock: totalStock }).where(and(eq(productsTable.id, productId), eq(productsTable.storeId, storeId)));
    }
    await checkAndEmitLowStock(storeId);
    await enqueueProductOutboxSnapshot(productId, storeId, "PRODUCT_UPSERTED").catch(() => {});
    processPendingOutbox({ storeId }).catch(() => {});
  } catch (err) {
    console.error("Failed to sync variant stock:", err);
  }
}

router.get("/products/:id/variants", async (req: TenantRequest, res) => {
  const productId = req.params.id as string;
  const storeId = req.storeId!;
  const rows = await db.select().from(productsTable).where(and(eq(productsTable.id, productId), eq(productsTable.storeId, storeId))).limit(1);
  if (!rows[0]) return res.status(404).json({ error: "Product not found" });
  return res.json(await db.select().from(productVariantsTable).where(and(eq(productVariantsTable.productId, productId), eq(productVariantsTable.storeId, storeId))));
});

router.post("/products/:id/variants", requireAdmin, async (req: TenantRequest, res) => {
  const productId = req.params.id as string;
  const storeId = req.storeId!;
  const rows = await db.select().from(productsTable).where(and(eq(productsTable.id, productId), eq(productsTable.storeId, storeId))).limit(1);
  if (!rows[0]) return res.status(404).json({ error: "Product not found" });
  const parsed = variantSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid variant fields.", details: parsed.error.flatten() });
  const [variant] = await db.insert(productVariantsTable).values({
    id: randomUUID(),
    storeId,
    productId,
    size: parsed.data.size ?? "",
    color: parsed.data.color ?? "",
    stock: parsed.data.stock ?? 0,
    price: parsed.data.price ?? null,
    sku: parsed.data.sku ?? "",
    eproloProductId: parsed.data.eproloProductId ?? null,
    eproloVariantId: parsed.data.eproloVariantId ?? null,
  }).returning();

  syncVariantStockToProduct(productId, storeId).catch(() => {});
  return res.status(201).json(variant);
});

router.put("/products/:id/variants/:variantId", requireAdmin, async (req: TenantRequest, res) => {
  const productId = req.params.id as string;
  const variantId = req.params.variantId as string;
  const storeId = req.storeId!;
  const parsed = variantSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid variant fields.", details: parsed.error.flatten() });
  const updates: Record<string, unknown> = parsed.data;
  const [updated] = await db.update(productVariantsTable)
    .set(updates)
    .where(and(eq(productVariantsTable.id, variantId), eq(productVariantsTable.productId, productId), eq(productVariantsTable.storeId, storeId)))
    .returning();
  if (!updated) return res.status(404).json({ error: "Variant not found" });

  syncVariantStockToProduct(productId, storeId).catch(() => {});
  return res.json(updated);
});

router.delete("/products/:id/variants/:variantId", requireAdmin, async (req: TenantRequest, res) => {
  const productId = req.params.id as string;
  const storeId = req.storeId!;
  await db.delete(productVariantsTable).where(and(
    eq(productVariantsTable.id, req.params.variantId as string),
    eq(productVariantsTable.productId, productId),
    eq(productVariantsTable.storeId, storeId)
  ));

  syncVariantStockToProduct(productId, storeId).catch(() => {});
  return res.json({ ok: true });
});

const generateMatrixSchema = z.object({
  sizes: z.array(z.string().trim().min(1)).min(1),
  colors: z.array(z.string().trim().min(1)).min(1),
  defaultPrice: z.number().int().min(0).optional().nullable(),
  defaultStock: z.number().int().min(0).optional().default(10),
});

router.post("/products/:id/generate-variants", requireAdmin, async (req: TenantRequest, res) => {
  const productId = req.params.id as string;
  const storeId = req.storeId!;
  const [product] = await db.select().from(productsTable).where(and(eq(productsTable.id, productId), eq(productsTable.storeId, storeId))).limit(1);
  if (!product) return res.status(404).json({ error: "Product not found" });

  const parsed = generateMatrixSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Sizes and colors lists are required." });

  const { sizes, colors, defaultPrice, defaultStock } = parsed.data;

  // Existing variants check to avoid duplicates
  const existing = await db.select().from(productVariantsTable).where(and(eq(productVariantsTable.productId, productId), eq(productVariantsTable.storeId, storeId)));
  const existingKeySet = new Set(existing.map(v => `${v.size.toLowerCase()}_${v.color.toLowerCase()}`));

  const newVariantsToInsert: Array<typeof productVariantsTable.$inferInsert> = [];

  for (const size of sizes) {
    for (const color of colors) {
      const key = `${size.toLowerCase()}_${color.toLowerCase()}`;
      if (!existingKeySet.has(key)) {
        const cleanName = product.name.replace(/[^a-zA-Z0-9]/g, "").substring(0, 4).toUpperCase();
        const cleanSize = size.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
        const cleanColor = color.replace(/[^a-zA-Z0-9]/g, "").substring(0, 3).toUpperCase();
        const sku = `${cleanName}-${cleanSize}-${cleanColor}`;

        newVariantsToInsert.push({
          id: randomUUID(),
          storeId,
          productId,
          size,
          color,
          price: defaultPrice ?? product.price,
          stock: defaultStock,
          sku,
        });
      }
    }
  }

  if (newVariantsToInsert.length > 0) {
    await db.insert(productVariantsTable).values(newVariantsToInsert);
  }

  syncVariantStockToProduct(productId, storeId).catch(() => {});

  const allVariants = await db.select().from(productVariantsTable).where(and(eq(productVariantsTable.productId, productId), eq(productVariantsTable.storeId, storeId)));
  return res.json({
    createdCount: newVariantsToInsert.length,
    variants: allVariants,
  });
});

// ── Orders ────────────────────────────────────────────────────────────────────

router.get("/orders", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const rows = await db.select().from(ordersTable)
    .where(eq(ordersTable.storeId, storeId))
    .orderBy(desc(ordersTable.createdAt));
  return res.json(rows);
});

router.get("/admin/notifications/unread-count", requireAdmin, async (req: TenantRequest, res: Response) => {
  try {
    const storeId = req.storeId!;
    const rows = await db.select({
      id: ordersTable.id,
      status: ordersTable.status,
    }).from(ordersTable)
      .where(eq(ordersTable.storeId, storeId));
    
    const seenIdsQuery = (req.query.seenIds as string ?? "");
    const seenIdsSet = new Set(seenIdsQuery.split(",").filter(Boolean));
    
    const actionableOrders = rows.filter((o) => {
      return o.status === "PENDING" || o.status === "PROCESSING" || o.status === "PAID";
    });

    const unreadCount = actionableOrders.filter(o => !seenIdsSet.has(o.id)).length;
    const actionableIds = actionableOrders.map(o => o.id);

    return res.json({ unreadCount, actionableIds });
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch unread count from database." });
  }
});

router.get("/orders/:id", requireAdmin, async (req: TenantRequest, res: Response) => {
  const orderId = req.params.id as string;
  const storeId = req.storeId!;
  const rows = await db.select().from(ordersTable)
    .where(and(eq(ordersTable.id, orderId), eq(ordersTable.storeId, storeId)))
    .limit(1);
  if (!rows[0]) return res.status(404).json({ error: "Order not found" });
  return res.json(rows[0]);
});

// ── Payments and checkout lifecycle ──────────────────────────────────────────
type CheckoutAddress = AddressSnapshot;
type PendingCheckout = {
  customerId?: string;
  customerName: string;
  customerEmail: string;
  items: Array<{ productId: string; quantity: number; price: number; name: string }>;
  couponCode?: string;
  shippingAddress: CheckoutAddress;
  billingAddress?: CheckoutAddress;
};

const checkoutAddressSchema = z.record(z.string().trim().min(1).max(200));
const checkoutItemSchema = z.object({
  productId: z.string().trim().min(1).max(200),
  quantity: z.number().int().min(1).max(100),
});
const checkoutSchema = z.object({
  customerName: z.string().trim().min(1).max(120).default("Guest"),
  customerEmail: z.string().trim().toLowerCase().email(),
  items: z.array(checkoutItemSchema).min(1).max(100).optional(),
  couponCode: z.string().trim().max(64).optional(),
  shippingAddress: z.union([z.string().trim().min(10).max(1000), checkoutAddressSchema]),
  billingAddress: checkoutAddressSchema.optional(),
  paystackRef: z.string().trim().max(200).optional(),
});
const paymentInitializeSchema = z.object({
  customerName: z.string().trim().min(1).max(120).default("Guest"),
  customerEmail: z.string().trim().toLowerCase().email(),
  provider: z.literal("paystack").default("paystack"),
  couponCode: z.string().trim().max(64).optional(),
  shippingAddress: z.union([z.string().trim().min(10).max(1000), checkoutAddressSchema]),
  billingAddress: checkoutAddressSchema.optional(),
  callbackUrl: z.string().url().max(1000),
});

function addressSnapshot(value: string | Record<string, string>): CheckoutAddress {
  return typeof value === "string" ? { address: value.trim() } : Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, item.trim()]).filter(([, item]) => item),
  );
}

async function tryAutoForwardToEprolo(order: typeof ordersTable.$inferSelect) {
  if (order.paymentStatus !== "PAID") return;
  const cfg = await getEproloConfig(order.storeId);
  if (!cfg) return;
  const address = order.shippingAddress;
  if (!address || !address.name || !address.phone || !(address.address || address.line1) || !address.city ||
      !(address.state || address.province) || !(address.postalCode || address.postCode) ||
      !address.country || !address.countryCode) {
    console.warn(`[Eprolo] Skipping order ${order.id}: complete shipping address is required.`);
    return;
  }
  const items = Array.isArray(order.items) ? order.items : [];
  const fulfillmentItems = items
    .filter((item) => item.eproloVariantId && item.qty > 0)
    .map((item) => ({ variantId: item.eproloVariantId!, quantity: item.qty }));
  if (!fulfillmentItems.length) return;

  try {
    const eproloOrderId = await eprolo.createOrder(cfg, {
      orderId: order.id,
      customer: {
        name: address.name,
        phone: address.phone,
        address: address.address || address.line1,
        city: address.city,
        province: address.state || address.province,
        provinceCode: address.stateCode || address.provinceCode || address.state || address.province,
        postCode: address.postalCode || address.postCode,
        country: address.country,
        countryCode: address.countryCode,
      },
      items: fulfillmentItems,
    });
    console.log(`[Eprolo] Auto-forwarded paid order ${order.id} → Eprolo order ${eproloOrderId}`);
  } catch (err) {
    console.error(`[Eprolo] Auto-forward failed for paid order ${order.id}:`, err instanceof Error ? err.message : err);
  }
}

function dispatchOrderConfirmationSideEffects(order: typeof ordersTable.$inferSelect) {
  eventBus.publish({
    type: "new_order",
    storeId: order.storeId,
    payload: {
      id: order.id,
      storeId: order.storeId,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      total: order.total,
      status: order.status,
      createdAt: new Date(order.createdAt).toISOString(),
    },
  });
  void tryAutoForwardToEprolo(order);

  // Dispatch order confirmation email & WhatsApp notification asynchronously
  Promise.all([getStoreUrl(order.storeId), loadBrandingCache(order.storeId)]).then(([storeUrl, brand]) => {
    const storeName = brand?.store_name;
    const items = Array.isArray(order.items) ? order.items.map((i: any) => ({ name: i.name, qty: i.qty ?? i.quantity ?? 1, price: i.price ?? 0 })) : [];
    const emailData = buildOrderConfirmationEmail({
      orderId: order.id,
      customerName: order.customerName,
      items,
      total: order.total,
      storeUrl,
      storeId: order.storeId,
      storeName,
    });
    sendEmail({ to: order.customerEmail, ...emailData, storeId: order.storeId }).then((res) => {
      if (!res.ok) console.warn(`[Order Email] Failed for order ${order.id}: ${res.error}`);
    }).catch(() => {});

    const customerPhone = resolveOrderCustomerPhone(order as any, {
      defaultCallingCode: countryCodeToCallingCode(brand?.store_country_code),
    });
    if (customerPhone) {
      const itemSummary = items.map((i) => `${i.name} (x${i.qty})`).join(", ");
      const waText = buildWhatsAppOrderConfirmationMessage({
        orderId: order.id,
        recipientName: order.customerName,
        total: order.total,
        itemSummary,
        orderUrl: `${storeUrl}/account/orders`,
        storeName,
      });
      sendWhatsAppNotification(customerPhone.e164, waText, order.storeId).catch(() => {});
    }
  }).catch(() => {});
}

export async function finalizePaidTransaction(reference: string, gatewayData: Record<string, unknown>, expectedStoreId?: string) {
  const [transaction] = await db.select().from(paymentTransactionsTable)
    .where(expectedStoreId
      ? and(eq(paymentTransactionsTable.reference, reference), eq(paymentTransactionsTable.storeId, expectedStoreId))
      : eq(paymentTransactionsTable.reference, reference))
    .limit(1);
  if (!transaction) throw Object.assign(new Error("Payment transaction not found."), { statusCode: 404 });
  const storeId = transaction.storeId;
  if (!storeId) throw Object.assign(new Error("Payment transaction missing store context."), { statusCode: 400 });
  if (transaction.status === "failed") throw Object.assign(new Error("This payment transaction has failed."), { statusCode: 409 });

  if (gatewayData.status !== "success" && gatewayData.status !== "paid") {
    await db.update(paymentTransactionsTable).set({ status: "failed", updatedAt: new Date() })
      .where(and(eq(paymentTransactionsTable.id, transaction.id), eq(paymentTransactionsTable.storeId, storeId)));
    throw Object.assign(new Error("Payment was not successful."), { statusCode: 402 });
  }
  const expectedAmount = transaction.expectedSettlementAmount ?? transaction.amount;
  if (Number(gatewayData.amount) !== expectedAmount) {
    throw Object.assign(new Error("Payment amount does not match the checkout total."), { statusCode: 400 });
  }
  if (typeof gatewayData.currency === "string" && gatewayData.currency.trim()) {
    const expectedCurrency = (transaction.expectedSettlementCurrency || transaction.currency || "USD").toUpperCase();
    if (gatewayData.currency.trim().toUpperCase() !== expectedCurrency) {
      throw Object.assign(new Error("Payment currency does not match the checkout currency."), { statusCode: 400 });
    }
  }

  if (transaction.status !== "paid") {
    await db.update(paymentTransactionsTable).set({
      status: "paid",
      verifiedAt: transaction.verifiedAt || new Date(),
      updatedAt: new Date(),
    }).where(and(eq(paymentTransactionsTable.id, transaction.id), eq(paymentTransactionsTable.storeId, storeId)));
  }

  // Delegate to authoritative PaymentService finalizer (row-locking, inventory reservation,
  // coupon enforcement, and immutable financial_ledger_entries recording).
  const { order, alreadyFinalized } = await paymentService.finalizePaidTransaction(storeId, reference);
  if (!alreadyFinalized) {
    dispatchOrderConfirmationSideEffects(order);
  }
  return order;
}

// Payment endpoints are unified and handled via paymentsRouter (/api/payments/*).
// Order creation is strictly payment-gated through PaymentService verification & ledger finalization.
router.post("/orders", async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success || !parsed.data.paystackRef) {
    return res.status(402).json({ error: "Complete payment before creating an order." });
  }
  const reference = parsed.data.paystackRef;
  const verification = await paymentService.verifyCheckout({
    storeId,
    reference,
  });
  if (!verification.success) {
    return res.status(402).json({ error: "Payment verification was unsuccessful." });
  }
  const { order, alreadyFinalized } = await paymentService.finalizePaidTransaction(storeId, reference);
  if (!alreadyFinalized) {
    dispatchOrderConfirmationSideEffects(order);
  }
  return res.status(200).json(order);
});

const updateOrderStatusSchema = z.object({
  status: z.enum(["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"]).optional(),
  paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]).optional(),
  orderId: z.string().optional(),
  id: z.string().optional(),
});

router.put("/orders/:id", requireAdmin, async (req: TenantRequest, res) => {
  const orderId = req.params.id as string;
  const storeId = req.storeId!;
  const parsed = updateOrderStatusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid order status.", details: parsed.error.flatten() });
  const updates: Record<string, unknown> = {};
  if (parsed.data.status) updates.status = parsed.data.status;
  if (parsed.data.paymentStatus) updates.paymentStatus = parsed.data.paymentStatus;
  if (Object.keys(updates).length === 0) return res.status(400).json({ error: "No valid fields to update." });

  const updatedOrder = await db.transaction(async (tx) => {
    const [existingOrder] = await tx.select().from(ordersTable)
      .where(and(eq(ordersTable.id, orderId), eq(ordersTable.storeId, storeId)))
      .limit(1);
    if (!existingOrder) return null;

    const wasRestored =
      existingOrder.status === "CANCELLED" ||
      existingOrder.status === "REFUNDED" ||
      existingOrder.paymentStatus === "REFUNDED" ||
      existingOrder.paymentStatus === "FAILED";

    const [row] = await tx.update(ordersTable).set(updates)
      .where(and(eq(ordersTable.id, orderId), eq(ordersTable.storeId, storeId)))
      .returning();
    if (!row) return null;

    const nowRestored =
      row.status === "CANCELLED" ||
      row.status === "REFUNDED" ||
      row.paymentStatus === "REFUNDED" ||
      row.paymentStatus === "FAILED";

    if (!wasRestored && nowRestored) {
      const touchedProducts = await restoreOrderInventoryTx(tx as any, row.id, storeId);
      for (const prodId of touchedProducts) {
        await enqueueProductOutboxSnapshot(prodId, storeId, "PRODUCT_UPSERTED", tx as any);
      }
    }

    await enqueueOutboxEvent({
      aggregateType: "ORDER",
      aggregateId: row.id,
      storeId,
      eventType: "ORDER_UPDATED",
      payload: {
        id: row.id,
        businessProfileId: row.businessProfileId,
        buyerFirebaseUid: row.buyerFirebaseUid,
        customerName: row.customerName,
        total: row.total,
        status: row.status,
        paymentStatus: row.paymentStatus,
      },
    }, tx as any);

    return row;
  });

  if (!updatedOrder) return res.status(404).json({ error: "Order not found" });
  processPendingOutbox({ storeId }).catch(() => {});
  eventBus.publish({ type: "order_updated", storeId, payload: { id: updatedOrder.id, storeId, status: updatedOrder.status } });

  if (parsed.data.status) {
    Promise.all([getStoreUrl(storeId), loadBrandingCache(storeId)]).then(([storeUrl, brand]) => {
      const storeName = brand?.store_name;
      const emailData = buildOrderStatusUpdateEmail({
        orderId: updatedOrder.id,
        customerName: updatedOrder.customerName,
        status: updatedOrder.status,
        storeUrl,
        storeId,
        storeName,
      });
      sendEmail({ to: updatedOrder.customerEmail, ...emailData, storeId }).then((emailRes) => {
        if (!emailRes.ok) console.warn(`[Order Status Email] Failed for order ${updatedOrder.id}: ${emailRes.error}`);
      }).catch(() => {});

      const customerPhone = resolveOrderCustomerPhone(updatedOrder as any, {
        defaultCallingCode: countryCodeToCallingCode(brand?.store_country_code),
      });
      if (customerPhone) {
        const waText = buildWhatsAppOrderStatusUpdateMessage({
          orderId: updatedOrder.id,
          recipientName: updatedOrder.customerName,
          status: updatedOrder.status,
          orderUrl: `${storeUrl}/account/orders`,
          storeName,
        });
        sendWhatsAppNotification(customerPhone.e164, waText, storeId).catch(() => {});
      }
    }).catch(() => {});
  }

  return res.json(updatedOrder);
});

router.put("/orders", requireAdmin, async (req: TenantRequest, res) => {
  const parsed = updateOrderStatusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid order status.", details: parsed.error.flatten() });
  const orderId = parsed.data.orderId || parsed.data.id;
  const storeId = req.storeId!;
  if (!orderId) return res.status(400).json({ error: "Order ID is required." });
  const updates: Record<string, unknown> = {};
  if (parsed.data.status) updates.status = parsed.data.status;
  if (parsed.data.paymentStatus) updates.paymentStatus = parsed.data.paymentStatus;
  if (Object.keys(updates).length === 0) return res.status(400).json({ error: "No valid fields to update." });

  const updatedOrder = await db.transaction(async (tx) => {
    const [existingOrder] = await tx.select().from(ordersTable)
      .where(and(eq(ordersTable.id, orderId), eq(ordersTable.storeId, storeId)))
      .limit(1);
    if (!existingOrder) return null;

    const wasRestored =
      existingOrder.status === "CANCELLED" ||
      existingOrder.status === "REFUNDED" ||
      existingOrder.paymentStatus === "REFUNDED" ||
      existingOrder.paymentStatus === "FAILED";

    const [row] = await tx.update(ordersTable).set(updates)
      .where(and(eq(ordersTable.id, orderId), eq(ordersTable.storeId, storeId)))
      .returning();
    if (!row) return null;

    const nowRestored =
      row.status === "CANCELLED" ||
      row.status === "REFUNDED" ||
      row.paymentStatus === "REFUNDED" ||
      row.paymentStatus === "FAILED";

    if (!wasRestored && nowRestored) {
      const touchedProducts = await restoreOrderInventoryTx(tx as any, row.id, storeId);
      for (const prodId of touchedProducts) {
        await enqueueProductOutboxSnapshot(prodId, storeId, "PRODUCT_UPSERTED", tx as any);
      }
    }

    await enqueueOutboxEvent({
      aggregateType: "ORDER",
      aggregateId: row.id,
      storeId,
      eventType: "ORDER_UPDATED",
      payload: {
        id: row.id,
        businessProfileId: row.businessProfileId,
        buyerFirebaseUid: row.buyerFirebaseUid,
        customerName: row.customerName,
        total: row.total,
        status: row.status,
        paymentStatus: row.paymentStatus,
      },
    }, tx as any);

    return row;
  });

  if (!updatedOrder) return res.status(404).json({ error: "Order not found" });
  processPendingOutbox({ storeId }).catch(() => {});
  eventBus.publish({ type: "order_updated", storeId, payload: { id: updatedOrder.id, storeId, status: updatedOrder.status } });

  if (parsed.data.status) {
    Promise.all([getStoreUrl(storeId), loadBrandingCache(storeId)]).then(([storeUrl, brand]) => {
      const storeName = brand?.store_name;
      const emailData = buildOrderStatusUpdateEmail({
        orderId: updatedOrder.id,
        customerName: updatedOrder.customerName,
        status: updatedOrder.status,
        storeUrl,
        storeId,
        storeName,
      });
      sendEmail({ to: updatedOrder.customerEmail, ...emailData, storeId }).then((emailRes) => {
        if (!emailRes.ok) console.warn(`[Order Status Email] Failed for order ${updatedOrder.id}: ${emailRes.error}`);
      }).catch(() => {});

      const customerPhone = resolveOrderCustomerPhone(updatedOrder as any, {
        defaultCallingCode: countryCodeToCallingCode(brand?.store_country_code),
      });
      if (customerPhone) {
        const waText = buildWhatsAppOrderStatusUpdateMessage({
          orderId: updatedOrder.id,
          recipientName: updatedOrder.customerName,
          status: updatedOrder.status,
          orderUrl: `${storeUrl}/account/orders`,
          storeName,
        });
        sendWhatsAppNotification(customerPhone.e164, waText, storeId).catch(() => {});
      }
    }).catch(() => {});
  }

  return res.json(updatedOrder);
});

// ── Categories ────────────────────────────────────────────────────────────────

router.get("/categories", async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  await ensureDefaultMotherCategoriesForStore(storeId);

  const [rows, countRows] = await Promise.all([
    db
      .select()
      .from(categoriesTable)
      .where(eq(categoriesTable.storeId, storeId)),
    db
      .select({
        categoryId: productsTable.categoryId,
        count: sql<number>`count(*)::int`,
      })
      .from(productsTable)
      .where(eq(productsTable.storeId, storeId))
      .groupBy(productsTable.categoryId),
  ]);

  const countByCatId = new Map<string, number>();
  for (const row of countRows) {
    if (row.categoryId) {
      countByCatId.set(row.categoryId, Number(row.count || 0));
    }
  }

  const enriched = rows
    .map((c) => {
      const systemDefault = isDefaultMotherCategory(c);
      return {
        ...c,
        parentId: c.parentId ?? null,
        isSystemDefault: systemDefault,
        sortOrder: Number(c.sortOrder ?? 0),
        productCount: countByCatId.get(c.id) ?? 0,
      };
    })
    .sort((a, b) => {
      if (a.isSystemDefault !== b.isSystemDefault) {
        return a.isSystemDefault ? -1 : 1;
      }
      if (a.sortOrder !== b.sortOrder) {
        return a.sortOrder - b.sortOrder;
      }
      return a.name.localeCompare(b.name);
    });

  return res.json(enriched);
});

router.post("/categories", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  await ensureDefaultMotherCategoriesForStore(storeId);

  const body = (req.body || {}) as {
    name?: string;
    description?: string;
    parentId?: string | null;
  };
  const cleanName = typeof body.name === "string" ? body.name.trim() : "";
  if (!cleanName) {
    return res.status(400).json({ error: "Category name is required." });
  }
  const cleanDescription =
    typeof body.description === "string" ? body.description.trim() : "";
  const rawParentId =
    typeof body.parentId === "string" && body.parentId.trim()
      ? body.parentId.trim()
      : null;

  let parentCategory: typeof categoriesTable.$inferSelect | null = null;
  if (rawParentId) {
    const [parent] = await db
      .select()
      .from(categoriesTable)
      .where(and(eq(categoriesTable.id, rawParentId), eq(categoriesTable.storeId, storeId)))
      .limit(1);
    if (!parent) {
      return res.status(400).json({ error: "Selected parent category was not found." });
    }
    if (parent.parentId) {
      return res.status(400).json({
        error: "Subcategories can only be created under top-level mother categories.",
      });
    }
    parentCategory = parent;
  }

  const existingStoreCats = await db
    .select({ id: categoriesTable.id, slug: categoriesTable.slug, parentId: categoriesTable.parentId })
    .from(categoriesTable)
    .where(eq(categoriesTable.storeId, storeId));
  const usedSlugs = new Set(existingStoreCats.map((c) => c.slug.toLowerCase()));

  const baseSlug = slugifyCategoryName(cleanName) || "category";
  let finalSlug = baseSlug;

  if (parentCategory) {
    if (usedSlugs.has(finalSlug)) {
      finalSlug = `${parentCategory.slug}-${baseSlug}`;
    }
    let suffix = 2;
    while (usedSlugs.has(finalSlug)) {
      finalSlug = `${parentCategory.slug}-${baseSlug}-${suffix}`;
      suffix += 1;
    }
  } else if (usedSlugs.has(finalSlug)) {
    return res.status(409).json({
      error: "A category with this name already exists. Create a subcategory under a mother category instead.",
    });
  }

  const [cat] = await db
    .insert(categoriesTable)
    .values({
      id: randomUUID(),
      storeId,
      parentId: parentCategory ? parentCategory.id : null,
      name: cleanName,
      slug: finalSlug,
      description: cleanDescription,
      isSystemDefault: false,
      sortOrder: 100,
    })
    .returning();

  return res.status(201).json({
    ...cat,
    parentId: cat.parentId ?? null,
    isSystemDefault: false,
    productCount: 0,
  });
});

router.put("/categories/:id", requireAdmin, async (req: TenantRequest, res: Response) => {
  const categoryId = req.params.id as string;
  const storeId = req.storeId!;

  const [existing] = await db
    .select()
    .from(categoriesTable)
    .where(and(eq(categoriesTable.id, categoryId), eq(categoriesTable.storeId, storeId)))
    .limit(1);

  if (!existing) {
    return res.status(404).json({ error: "Category not found" });
  }

  if (isDefaultMotherCategory(existing)) {
    return res.status(403).json({
      error: "Default marketplace mother categories cannot be edited or deleted. Create subcategories under them instead.",
    });
  }

  const body = (req.body || {}) as {
    name?: string;
    description?: string;
    parentId?: string | null;
  };
  const updates: Record<string, unknown> = {};

  if (typeof body.description === "string") {
    updates.description = body.description.trim();
  }

  let nextParent: typeof categoriesTable.$inferSelect | null = null;
  if ("parentId" in body) {
    const rawParentId =
      typeof body.parentId === "string" && body.parentId.trim()
        ? body.parentId.trim()
        : null;
    if (rawParentId === categoryId) {
      return res.status(400).json({ error: "A category cannot be its own parent." });
    }
    if (rawParentId) {
      const [parent] = await db
        .select()
        .from(categoriesTable)
        .where(and(eq(categoriesTable.id, rawParentId), eq(categoriesTable.storeId, storeId)))
        .limit(1);
      if (!parent) {
        return res.status(400).json({ error: "Selected parent category was not found." });
      }
      if (parent.parentId) {
        return res.status(400).json({
          error: "Subcategories can only be placed under top-level mother categories.",
        });
      }
      nextParent = parent;
    }
    updates.parentId = rawParentId;
  } else if (existing.parentId) {
    const [parent] = await db
      .select()
      .from(categoriesTable)
      .where(and(eq(categoriesTable.id, existing.parentId), eq(categoriesTable.storeId, storeId)))
      .limit(1);
    nextParent = parent || null;
  }

  if (typeof body.name === "string") {
    const cleanName = body.name.trim();
    if (!cleanName) {
      return res.status(400).json({ error: "Category name cannot be empty." });
    }
    updates.name = cleanName;
    const baseSlug = slugifyCategoryName(cleanName) || "category";
    const otherCats = await db
      .select({ id: categoriesTable.id, slug: categoriesTable.slug })
      .from(categoriesTable)
      .where(and(eq(categoriesTable.storeId, storeId), ne(categoriesTable.id, categoryId)));
    const usedSlugs = new Set(otherCats.map((c) => c.slug.toLowerCase()));

    let finalSlug = baseSlug;
    if (nextParent) {
      if (usedSlugs.has(finalSlug)) {
        finalSlug = `${nextParent.slug}-${baseSlug}`;
      }
      let suffix = 2;
      while (usedSlugs.has(finalSlug)) {
        finalSlug = `${nextParent.slug}-${baseSlug}-${suffix}`;
        suffix += 1;
      }
    } else if (usedSlugs.has(finalSlug)) {
      return res.status(409).json({
        error: "Another category with this name already exists.",
      });
    }
    updates.slug = finalSlug;
  }

  if (Object.keys(updates).length === 0) {
    return res.json(existing);
  }

  const [updated] = await db
    .update(categoriesTable)
    .set(updates)
    .where(and(eq(categoriesTable.id, categoryId), eq(categoriesTable.storeId, storeId)))
    .returning();

  if (!updated) return res.status(404).json({ error: "Category not found" });
  return res.json(updated);
});

router.delete("/categories/:id", requireAdmin, async (req: TenantRequest, res: Response) => {
  const categoryId = req.params.id as string;
  const storeId = req.storeId!;

  const [existing] = await db
    .select()
    .from(categoriesTable)
    .where(and(eq(categoriesTable.id, categoryId), eq(categoriesTable.storeId, storeId)))
    .limit(1);

  if (!existing) {
    return res.status(404).json({ error: "Category not found" });
  }

  if (isDefaultMotherCategory(existing)) {
    return res.status(403).json({
      error: "Default marketplace mother categories cannot be deleted. You can create subcategories under them instead.",
    });
  }

  await db
    .update(categoriesTable)
    .set({ parentId: null })
    .where(and(eq(categoriesTable.storeId, storeId), eq(categoriesTable.parentId, categoryId)));

  await db
    .delete(categoriesTable)
    .where(and(eq(categoriesTable.id, categoryId), eq(categoriesTable.storeId, storeId)));

  return res.json({ ok: true });
});

// ── Blog Posts ────────────────────────────────────────────────────────────────

router.get("/posts", async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  return res.json(await db.select().from(blogPostsTable)
    .where(eq(blogPostsTable.storeId, storeId))
    .orderBy(desc(blogPostsTable.createdAt)));
});

router.post("/posts", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const { title, content, status, authorName } = req.body as { title?: string; content?: string; status?: string; authorName?: string };
  const slug = (title ?? "post").toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
  const [post] = await db.insert(blogPostsTable).values({
    id: randomUUID(), 
    storeId,
    title: title ?? "", 
    slug, 
    content: content ?? "",
    status: status ?? "DRAFT", 
    authorName: authorName ?? "Admin",
    publishedAt: status === "PUBLISHED" ? new Date() : null,
  }).returning();
  return res.status(201).json(post);
});

router.get("/posts/:id", async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const [p] = await db.select().from(blogPostsTable)
    .where(and(eq(blogPostsTable.id, req.params.id as string), eq(blogPostsTable.storeId, storeId)))
    .limit(1);
  if (!p) return res.status(404).json({ error: "Post not found" });
  return res.json(p);
});

router.put("/posts/:id", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  for (const key of ["title", "content", "status", "authorName"]) {
    if (key in req.body) updates[key] = req.body[key];
  }
  if (req.body.title) updates.slug = String(req.body.title).toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
  if (req.body.status === "PUBLISHED") updates.publishedAt = new Date();
  const [updated] = await db.update(blogPostsTable)
    .set(updates)
    .where(and(eq(blogPostsTable.id, req.params.id as string), eq(blogPostsTable.storeId, storeId)))
    .returning();
  if (!updated) return res.status(404).json({ error: "Post not found" });
  return res.json(updated);
});

router.delete("/posts/:id", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  await db.delete(blogPostsTable).where(and(eq(blogPostsTable.id, req.params.id as string), eq(blogPostsTable.storeId, storeId)));
  return res.json({ ok: true });
});

// ── Media ─────────────────────────────────────────────────────────────────────

router.get("/media", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const items = await db.select().from(mediaItemsTable)
    .where(eq(mediaItemsTable.storeId, storeId))
    .orderBy(desc(mediaItemsTable.createdAt));
  const assets = items.map((i) => ({
    id: i.id,
    publicId: i.id,
    url: i.url,
    secureUrl: i.url,
    originalName: i.filename,
    format: i.filename.split(".").pop() || "jpg",
    width: null,
    height: null,
    bytes: i.size,
    folder: "uploads",
    createdAt: new Date(i.createdAt).toISOString(),
  }));
  return res.json({
    assets,
    items,
    cloudinaryConfigured: true,
  });
});

router.delete("/media/:id", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  await db.delete(mediaItemsTable).where(and(eq(mediaItemsTable.id, req.params.id as string), eq(mediaItemsTable.storeId, storeId)));
  return res.json({ ok: true });
});

// ── Users / Customers ─────────────────────────────────────────────────────────

router.get("/users", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const customers = await db.select()
    .from(usersTable)
    .where(and(
      eq(usersTable.storeId, storeId),
      ne(usersTable.role, "BUSINESS"),
      ne(usersTable.role, "BUSINESS_OWNER"),
      ne(usersTable.role, "PLATFORM_ADMIN")
    ))
    .orderBy(desc(usersTable.createdAt));
  return res.json(customers);
});

router.delete("/users/bulk", requireAdmin, async (req: TenantRequest, res: Response) => {
  const { ids } = req.body as { ids?: string[] };
  const storeId = req.storeId!;
  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: "No user IDs provided" });
  }
  try {
    await db.delete(usersTable).where(and(inArray(usersTable.id, ids), eq(usersTable.storeId, storeId)));
    return res.json({ success: true, message: `Deleted ${ids.length} users` });
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
});

router.put("/users/bulk", requireAdmin, async (req: TenantRequest, res: Response) => {
  const { ids, role } = req.body as { ids?: string[], role?: string };
  const storeId = req.storeId!;
  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: "No user IDs provided" });
  }
  const normalizedRole = (role || "").trim().toUpperCase();
  if (normalizedRole !== "CUSTOMER") {
    return res.status(403).json({ error: "Customer bulk updates cannot assign privileged merchant roles." });
  }
  try {
    await db.update(usersTable)
      .set({ role: "CUSTOMER" })
      .where(and(inArray(usersTable.id, ids), eq(usersTable.storeId, storeId), eq(usersTable.role, "CUSTOMER")));
    return res.json({ success: true, message: `Updated ${ids.length} users` });
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
});

router.delete("/users/:id", requireAdmin, async (req: TenantRequest, res: Response) => {
  const userId = req.params.id as string;
  const storeId = req.storeId!;
  try {
    await db.delete(usersTable).where(and(eq(usersTable.id, userId), eq(usersTable.storeId, storeId)));
    return res.json({ success: true, message: "User deleted" });
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
});

// ── Coupons ───────────────────────────────────────────────────────────────────

router.get("/coupons", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  return res.json(await db.select().from(couponsTable)
    .where(eq(couponsTable.storeId, storeId))
    .orderBy(desc(couponsTable.createdAt)));
});

router.post("/coupons", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const [coupon] = await db.insert(couponsTable).values({
    id: randomUUID(),
    storeId,
    code: String(req.body.code ?? "").trim().toUpperCase(),
    description: String(req.body.description ?? ""),
    discountType: req.body.discountType ?? "PERCENTAGE",
    discountValue: Number(req.body.discountValue ?? 0),
    minOrderAmount: Number(req.body.minOrderAmount ?? 0),
    maxUses: req.body.maxUses == null ? null : Number(req.body.maxUses),
    usedCount: 0,
    active: req.body.active ?? true,
    expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null,
  }).returning();
  return res.status(201).json(coupon);
});

router.put("/coupons/:id", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  for (const key of ["description", "discountType", "active"]) if (key in req.body) updates[key] = req.body[key];
  for (const key of ["discountValue", "minOrderAmount", "maxUses", "usedCount"]) {
    if (key in req.body) updates[key] = req.body[key] == null ? null : Number(req.body[key]);
  }
  if ("expiresAt" in req.body) updates.expiresAt = req.body.expiresAt ? new Date(req.body.expiresAt) : null;
  const [updated] = await db.update(couponsTable)
    .set(updates)
    .where(and(eq(couponsTable.id, req.params.id as string), eq(couponsTable.storeId, storeId)))
    .returning();
  if (!updated) return res.status(404).json({ error: "Coupon not found" });
  return res.json(updated);
});

router.delete("/coupons/:id", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  await db.delete(couponsTable).where(and(eq(couponsTable.id, req.params.id as string), eq(couponsTable.storeId, storeId)));
  return res.json({ ok: true });
});

// ── Team ──────────────────────────────────────────────────────────────────────

function normalizeTeamStatus(rawStatus?: string | null): string {
  const s = (rawStatus || "active").toLowerCase();
  if (s === "invited") return "pending";
  return s;
}

function normalizeValidatedTeamRole(rawRole?: string): "Owner" | "Business" | "Editor" | "Viewer" | null {
  switch ((rawRole || "").trim().toLowerCase()) {
    case "owner":
      return "Owner";
    case "business":
    case "admin":
    case "seller":
      return "Business";
    case "editor":
      return "Editor";
    case "viewer":
      return "Viewer";
    default:
      return null;
  }
}

function normalizeValidatedTeamStatus(rawStatus?: string): "Active" | "Invited" | "Disabled" | "Revoked" | null {
  switch ((rawStatus || "").trim().toLowerCase()) {
    case "active":
      return "Active";
    case "invited":
    case "pending":
      return "Invited";
    case "disabled":
    case "suspended":
      return "Disabled";
    case "revoked":
    case "removed":
      return "Revoked";
    default:
      return null;
  }
}

router.get("/team", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const canViewInviteTokens = req.commerceAuth?.role === "Owner";
  const [teamDb, adminUsers] = await Promise.all([
    db.select().from(teamMembersTable).where(eq(teamMembersTable.storeId, storeId)),
    db.select().from(usersTable).where(and(
      eq(usersTable.storeId, storeId),
      or(eq(usersTable.role, "BUSINESS"), eq(usersTable.role, "BUSINESS_OWNER"))
    )),
  ]);

  const seenEmails = new Set<string>();
  const normalizedTeam = teamDb.map((m) => {
    seenEmails.add(m.email.toLowerCase());
    return {
      id: m.id,
      email: m.email,
      name: m.name || "Team Member",
      role: m.role === "Admin" ? "Business" : (m.role || "Editor"),
      status: normalizeTeamStatus(m.status),
      invitedBy: null,
      inviteToken: canViewInviteTokens ? m.inviteToken : null,
      inviteLink: canViewInviteTokens && m.inviteToken ? `/seller/accept-invite?token=${m.inviteToken}` : undefined,
      lastLoginAt: null,
      createdAt: m.invitedAt,
    };
  });

  const normalizedAdmins = adminUsers
    .filter((user) => !seenEmails.has(user.email.toLowerCase()))
    .map((user) => ({
      id: user.id,
      email: user.email,
      name: user.name || "Business Member",
      role: user.role === "BUSINESS_OWNER" ? "Owner" : "Business",
      status: "active",
      invitedBy: null,
      inviteToken: null,
      lastLoginAt: null,
      createdAt: user.createdAt,
    }));

  return res.json([...normalizedAdmins, ...normalizedTeam]);
});

router.post("/team/invite", requireAdmin, async (req: TenantRequest, res: Response) => {
  if (req.store?.businessProfileId) {
    return res.status(403).json({
      error: "Team membership for Looma Business Profile stores is managed exclusively through Looma Business Profile settings.",
      code: "MANAGED_BY_LOOMA_BUSINESS_PROFILE",
    });
  }
  const storeId = req.storeId!;
  const quota = await checkTeamQuota(storeId, req.store);
  if (!quota.allowed) {
    return res.status(403).json({
      error: `Team member limit (${quota.limit}) reached for your ${quota.planTier} plan. Upgrade your plan to invite more staff.`,
      code: "PLAN_QUOTA_EXCEEDED",
    });
  }

  const { email, name, role } = req.body as { email?: string; name?: string; role?: string };
  if (!email || !email.trim()) {
    return res.status(400).json({ error: "Email address is required." });
  }

  const cleanRole = role !== undefined ? normalizeValidatedTeamRole(role) : "Editor";
  if (!cleanRole) {
    return res.status(400).json({ error: "Invalid team role. Allowed roles: Owner, Business, Editor, Viewer." });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const [existing] = await db.select().from(teamMembersTable)
    .where(and(eq(teamMembersTable.storeId, storeId), eq(teamMembersTable.email, normalizedEmail)))
    .limit(1);
  if (existing) {
    return res.status(409).json({ error: "A team member with this email is already in your store." });
  }

  const id = randomUUID();
  const token = randomUUID();
  const [created] = await db.insert(teamMembersTable).values({
    id,
    storeId,
    name: name?.trim() || "",
    email: normalizedEmail,
    role: cleanRole,
    status: "Invited",
    inviteToken: token,
    inviteExpiresAt: new Date(Date.now() + 86400000 * 7),
  }).returning();

  const inviteLink = `/seller/accept-invite?token=${token}`;
  return res.status(201).json({
    ok: true,
    id: created.id,
    email: created.email,
    name: created.name || "Team Member",
    role: created.role,
    status: "pending",
    invitedBy: null,
    inviteToken: token,
    inviteLink,
    lastLoginAt: null,
    createdAt: created.invitedAt,
    token,
    emailSent: false,
  });
});

router.put("/team/:id", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const memberId = req.params.id as string;
  const { role, status } = req.body as { role?: string; status?: string };

  const updates: Partial<typeof teamMembersTable.$inferInsert> = {};
  if (role !== undefined) {
    const validatedRole = normalizeValidatedTeamRole(role);
    if (!validatedRole) {
      return res.status(400).json({ error: "Invalid team role. Allowed roles: Owner, Business, Editor, Viewer." });
    }
    updates.role = validatedRole;
  }
  if (status !== undefined) {
    const validatedStatus = normalizeValidatedTeamStatus(status);
    if (!validatedStatus) {
      return res.status(400).json({ error: "Invalid team status." });
    }
    updates.status = validatedStatus;
  }

  const [updated] = await db.update(teamMembersTable)
    .set(updates)
    .where(and(eq(teamMembersTable.id, memberId), eq(teamMembersTable.storeId, storeId)))
    .returning();

  if (updated) {
    const [targetUser] = await db.select()
      .from(usersTable)
      .where(and(eq(usersTable.storeId, storeId), eq(usersTable.email, updated.email)))
      .limit(1);

    if (updates.role !== undefined && targetUser) {
      const targetUserRole = updated.role.toLowerCase() === "owner" ? "BUSINESS_OWNER" : "BUSINESS";
      await db.update(usersTable)
        .set({ role: targetUserRole })
        .where(and(eq(usersTable.storeId, storeId), eq(usersTable.id, targetUser.id)));
    }

    if ((updates.status === "Disabled" || updates.status === "Revoked") && targetUser) {
      await db.update(sessionsTable)
        .set({ revokedAt: new Date() })
        .where(and(eq(sessionsTable.storeId, storeId), eq(sessionsTable.userId, targetUser.id)));
    }

    return res.json({
      id: updated.id,
      email: updated.email,
      name: updated.name || "Team Member",
      role: updated.role,
      status: normalizeTeamStatus(updated.status),
      invitedBy: null,
      inviteToken: updated.inviteToken,
      lastLoginAt: null,
      createdAt: updated.invitedAt,
    });
  }

  // Also support role update if member row corresponds directly to a business user in usersTable
  if (updates.role !== undefined) {
    const targetUserRole = updates.role.toLowerCase() === "owner" ? "BUSINESS_OWNER" : "BUSINESS";
    const [updatedUser] = await db.update(usersTable)
      .set({ role: targetUserRole })
      .where(and(eq(usersTable.id, memberId), eq(usersTable.storeId, storeId)))
      .returning();
    if (updatedUser) {
      return res.json({
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        role: updatedUser.role === "BUSINESS_OWNER" ? "Owner" : "Business",
        status: "active",
        invitedBy: null,
        inviteToken: null,
        lastLoginAt: null,
        createdAt: updatedUser.createdAt,
      });
    }
  }

  return res.status(404).json({ error: "Team member not found" });
});

router.post("/team/:id/resend", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const memberId = req.params.id as string;
  const token = randomUUID();
  const [updated] = await db.update(teamMembersTable)
    .set({
      inviteToken: token,
      status: "Invited",
      inviteExpiresAt: new Date(Date.now() + 86400000 * 7),
    })
    .where(and(eq(teamMembersTable.id, memberId), eq(teamMembersTable.storeId, storeId)))
    .returning();

  if (!updated) return res.status(404).json({ error: "Team member not found" });

  return res.json({
    ok: true,
    id: updated.id,
    email: updated.email,
    name: updated.name || "Team Member",
    role: updated.role,
    status: "pending",
    inviteToken: token,
    inviteLink: `/seller/accept-invite?token=${token}`,
    emailSent: false,
  });
});

router.delete("/team/:id", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const memberId = req.params.id as string;
  const [deleted] = await db.delete(teamMembersTable)
    .where(and(eq(teamMembersTable.id, memberId), eq(teamMembersTable.storeId, storeId)))
    .returning();

  if (deleted) {
    if (deleted.role.toLowerCase() !== "owner") {
      const [targetUser] = await db.select().from(usersTable)
        .where(and(eq(usersTable.storeId, storeId), eq(usersTable.email, deleted.email)))
        .limit(1);
      if (targetUser) {
        await db.update(sessionsTable)
          .set({ revokedAt: new Date() })
          .where(and(eq(sessionsTable.storeId, storeId), eq(sessionsTable.userId, targetUser.id)));
        await db.delete(usersTable).where(and(eq(usersTable.storeId, storeId), eq(usersTable.id, targetUser.id)));
      }
    }
    return res.json({ ok: true });
  }

  const [adminUser] = await db.select().from(usersTable)
    .where(and(eq(usersTable.id, memberId), eq(usersTable.storeId, storeId)))
    .limit(1);
  if (!adminUser) return res.status(404).json({ error: "Team member not found" });
  if (adminUser.role === "BUSINESS_OWNER") {
    return res.status(400).json({ error: "Store owner cannot be removed." });
  }
  await db.update(sessionsTable)
    .set({ revokedAt: new Date() })
    .where(and(eq(sessionsTable.storeId, storeId), eq(sessionsTable.userId, adminUser.id)));
  await db.delete(usersTable).where(and(eq(usersTable.id, memberId), eq(usersTable.storeId, storeId)));
  return res.json({ ok: true });
});

router.get("/team/accept", async (req: TenantRequest, res: Response) => {
  const { token } = req.query as { token?: string };
  if (!token) return res.status(400).json({ error: "token is required" });

  const [member] = await db.select()
    .from(teamMembersTable)
    .where(req.storeId
      ? and(eq(teamMembersTable.inviteToken, token), eq(teamMembersTable.storeId, req.storeId))
      : eq(teamMembersTable.inviteToken, token))
    .limit(1);

  if (!member) return res.status(404).json({ error: "Invite not found or expired" });
  if (member.status.toLowerCase() === "active" && !member.inviteToken) {
    return res.status(409).json({ error: "Invite already accepted", email: member.email });
  }
  if (member.inviteExpiresAt && member.inviteExpiresAt < new Date()) {
    return res.status(410).json({ error: "Invite expired" });
  }

  return res.json({
    ok: true,
    email: member.email,
    name: member.name || null,
    role: member.role || "Editor",
    invitedBy: null,
  });
});

router.post("/team/accept", async (req: TenantRequest, res: Response) => {
  if (req.store?.businessProfileId) {
    return res.status(403).json({
      error: "Team invitations for Looma Business Profile stores must be accepted through Looma.",
      code: "MANAGED_BY_LOOMA_BUSINESS_PROFILE",
    });
  }
  const { token, name } = req.body as { token?: string; name?: string };
  if (!token) return res.status(400).json({ error: "token is required" });
  const cleanName = name?.trim() || "";
  if (!cleanName) return res.status(400).json({ error: "name is required" });

  const [pendingMember] = await db.select()
    .from(teamMembersTable)
    .where(req.storeId
      ? and(eq(teamMembersTable.inviteToken, token), eq(teamMembersTable.storeId, req.storeId))
      : eq(teamMembersTable.inviteToken, token))
    .limit(1);

  if (!pendingMember) return res.status(404).json({ error: "Invite not found or expired" });
  if (pendingMember.inviteExpiresAt && pendingMember.inviteExpiresAt < new Date()) {
    return res.status(410).json({ error: "Invite expired" });
  }

  const [member] = await db.update(teamMembersTable)
    .set({ name: cleanName, status: "Active", inviteToken: null, inviteExpiresAt: null })
    .where(and(eq(teamMembersTable.id, pendingMember.id), eq(teamMembersTable.storeId, pendingMember.storeId)))
    .returning();
  if (!member) return res.status(404).json({ error: "Invite not found or expired" });

  const assignedRole = (member.role || "").toLowerCase() === "owner" ? "BUSINESS_OWNER" : "BUSINESS";

  // Auto-register into usersTable under the inviting store
  await db.insert(usersTable).values({
    id: randomUUID(),
    storeId: member.storeId,
    name: cleanName,
    email: member.email.toLowerCase(),
    role: assignedRole,
    passwordHash: "",
  }).onConflictDoUpdate({
    target: [usersTable.storeId, usersTable.email],
    set: { name: cleanName, role: assignedRole },
  });

  return res.json({ ok: true, email: member.email, name: member.name, role: member.role });
});

const contactSchema = z.object({
  fullName: z.string().min(1),
  email: z.string().email(),
  subject: z.string().min(1),
  message: z.string().min(1),
});

const appointmentSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(1),
  location: z.string().min(1),
  date: z.string().min(1),
  service: z.string().min(1),
  notes: z.string().optional(),
});

router.post("/appointments", validate(appointmentSchema), async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const { name, email, phone, location, date, service, notes } = req.body as z.infer<typeof appointmentSchema>;
  const threadId = `appointment:${randomUUID()}`;
  try {
    const formattedText = `📅 VIP PRIVATE APPOINTMENT BOOKING REQUEST\n` +
      `• Service: ${service}\n` +
      `• Showroom: ${location}\n` +
      `• Preferred Date: ${date}\n` +
      `• Client Contact: ${phone} / ${email}\n` +
      (notes ? `• Client Notes: ${notes}` : "");

    await db.insert(messagesTable).values({
      id: randomUUID(),
      storeId,
      threadId,
      sender: "customer",
      text: formattedText,
      customerName: name,
      email,
      phone,
      channel: "appointment",
      channelType: "chat",
      status: "sent",
      type: "message",
    });

    return res.status(201).json({
      success: true,
      message: "VIP Private Appointment request confirmed and synced with Concierge Calendar.",
      appointment: { name, email, phone, location, date, service, threadId },
    });
  } catch (err) {
    return res.status(500).json({ error: "Failed to book appointment. Please try again." });
  }
});

router.post("/contact", validate(contactSchema), async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const { fullName, email, subject, message } = req.body as z.infer<typeof contactSchema>;
  const threadId = `contact:${randomUUID()}`;
  try {
    await db.insert(messagesTable).values({
      id: randomUUID(),
      storeId,
      threadId,
      sender: "customer",
      text: `[Subject: ${subject}]\n\n${message}`,
      customerName: fullName,
      email,
      phone: "",
      channel: "contact",
      channelType: "chat",
      status: "sent",
      type: "message",
    });
    return res.status(201).json({ success: true, message: "Inquiry received successfully. Our concierge team will respond within 24 operational hours." });
  } catch {
    return res.status(500).json({ error: "Failed to submit inquiry. Please try again." });
  }
});

// Orders Bulk Operations
router.delete("/orders/bulk", requireAdmin, async (req: TenantRequest, res: Response) => {
  const { ids } = req.body as { ids?: string[] };
  const storeId = req.storeId!;
  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: "No order IDs provided" });
  }
  try {
    await db.delete(ordersTable).where(and(inArray(ordersTable.id, ids), eq(ordersTable.storeId, storeId)));
    return res.json({ success: true, message: `Deleted ${ids.length} orders` });
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
});

const bulkOrderUpdateSchema = z.object({
  ids: z.array(z.string().trim().min(1).max(160)).min(1).max(200),
  status: z.enum(["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"]).optional(),
  paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]).optional(),
});

router.put("/orders/bulk", requireAdmin, async (req: TenantRequest, res: Response) => {
  const parsed = bulkOrderUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid bulk order update payload.", details: parsed.error.flatten() });
  }
  const { ids, status, paymentStatus } = parsed.data;
  const storeId = req.storeId!;
  const updates: Record<string, string> = {};
  if (status) updates.status = status;
  if (paymentStatus) updates.paymentStatus = paymentStatus;

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: "No status provided to update" });
  }

  try {
    await db.update(ordersTable).set(updates).where(and(inArray(ordersTable.id, ids), eq(ordersTable.storeId, storeId)));
    return res.json({ success: true, message: `Updated ${ids.length} orders` });
  } catch (err) {
    return res.status(500).json({ error: "Failed to update orders." });
  }
});

router.delete("/orders/:id", requireAdmin, async (req: TenantRequest, res: Response) => {
  const orderId = req.params.id as string;
  const storeId = req.storeId!;
  try {
    await db.delete(ordersTable).where(and(eq(ordersTable.id, orderId), eq(ordersTable.storeId, storeId)));
    return res.json({ success: true, message: "Order deleted" });
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
});

// ── Showroom Locations API Endpoints ──────────────────────────────────────────

router.get("/showroom-locations", async (req: TenantRequest, res: Response) => {
  try {
    const storeId = req.storeId!;
    const locs = await db.select().from(showroomLocationsTable).where(and(eq(showroomLocationsTable.active, true), eq(showroomLocationsTable.storeId, storeId)));
    return res.json(locs);
  } catch (err) {
    console.error("Error fetching showroom locations:", err);
    return res.status(500).json({ error: "Failed to fetch showroom locations" });
  }
});

router.get("/admin/showroom-locations", requireAdmin, async (req: TenantRequest, res: Response) => {
  try {
    const storeId = req.storeId!;
    const locs = await db.select().from(showroomLocationsTable).where(eq(showroomLocationsTable.storeId, storeId)).orderBy(showroomLocationsTable.name);
    return res.json(locs);
  } catch (err) {
    console.error("Error fetching admin showroom locations:", err);
    return res.status(500).json({ error: "Failed to fetch showroom locations" });
  }
});

router.post("/admin/showroom-locations", requireAdmin, async (req: TenantRequest, res: Response) => {
  try {
    const storeId = req.storeId!;
    const { name, address, city, country, phone, email, hours, imageUrl, active } = req.body;
    if (!name || !address || !city || !country) {
      return res.status(400).json({ error: "Name, address, city, and country are required" });
    }
    const id = `loc-${randomUUID().slice(0, 8)}`;
    await db.insert(showroomLocationsTable).values({
      id,
      storeId,
      name,
      address,
      city,
      country,
      phone: phone || "",
      email: email || "",
      hours: hours || "",
      imageUrl: imageUrl || "",
      active: active !== undefined ? active : true,
    });
    return res.status(201).json({ success: true, id });
  } catch (err) {
    console.error("Error creating showroom location:", err);
    return res.status(500).json({ error: "Failed to create showroom location" });
  }
});

router.put("/admin/showroom-locations/:id", requireAdmin, async (req: TenantRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const storeId = req.storeId!;
    const { name, address, city, country, phone, email, hours, imageUrl, active } = req.body;
    await db.update(showroomLocationsTable)
      .set({
        name,
        address,
        city,
        country,
        phone,
        email,
        hours,
        imageUrl,
        active,
        updatedAt: new Date(),
      })
      .where(and(eq(showroomLocationsTable.id, id), eq(showroomLocationsTable.storeId, storeId)));
    return res.json({ success: true });
  } catch (err) {
    console.error("Error updating showroom location:", err);
    return res.status(500).json({ error: "Failed to update showroom location" });
  }
});

router.delete("/admin/showroom-locations/:id", requireAdmin, async (req: TenantRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const storeId = req.storeId!;
    await db.delete(showroomLocationsTable).where(and(eq(showroomLocationsTable.id, id), eq(showroomLocationsTable.storeId, storeId)));
    return res.json({ success: true });
  } catch (err) {
    console.error("Error deleting showroom location:", err);
    return res.status(500).json({ error: "Failed to delete showroom location" });
  }
});

export default router;
