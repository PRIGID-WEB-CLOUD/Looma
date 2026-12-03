import { Router, type Request, type Response } from "express";
import { randomBytes, randomUUID } from "crypto";
import { and, desc, eq, gt, isNull, lt, or, sql } from "drizzle-orm";
import {
  db,
  productsTable,
  productVariantsTable,
  couponsTable,
  reviewsTable,
  ordersTable,
  storeCartItemsTable,
  storeWishlistItemsTable,
} from "@workspace/db";
import { getSessionUser, requireAdmin } from "../middleware/requireAdmin";
import { validate } from "../middleware/validate";
import { z } from "zod";
import { type TenantRequest } from "../middleware/tenantContext";
import { isHttpsRequest } from "../lib/cookieConfig";
import { createRateLimiter } from "../middleware/rateLimit";

const router = Router();
const CART_COOKIE = "luxe_cart";
const MAX_CART_QUANTITY = 100;

const productIdSchema = z.string().trim().min(1).max(200);
const quantitySchema = z.coerce.number().int().min(1).max(MAX_CART_QUANTITY);
const cartSchema = z.object({
  productId: productIdSchema,
  quantity: quantitySchema.default(1),
  variantId: z.string().trim().max(200).optional(),
  selectedSize: z.string().trim().max(100).optional(),
  selectedColor: z.string().trim().max(100).optional(),
});
const updateCartSchema = z.object({ quantity: z.coerce.number().int().min(0).max(MAX_CART_QUANTITY) });
const wishlistSchema = z.object({ productId: productIdSchema });
const couponItemSchema = z.object({
  productId: productIdSchema,
  variantId: z.string().trim().max(200).optional(),
  quantity: quantitySchema.default(1),
});
const couponSchema = z.object({
  code: z.string().trim().min(1).max(64),
  items: z.array(couponItemSchema).min(1).max(50).optional(),
});
const reviewSchema = z.object({
  productId: productIdSchema,
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(1).max(2000),
});

async function sessionId(req: TenantRequest, res: Response) {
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

async function productSnapshot(productId: string, storeId: string) {
  const [product] = await db.select({
    id: productsTable.id,
    name: productsTable.name,
    price: productsTable.price,
    imageUrl: productsTable.imageUrl,
    stock: productsTable.stock,
    trackQuantity: productsTable.trackQuantity,
    status: productsTable.status,
  }).from(productsTable).where(and(eq(productsTable.id, productId), eq(productsTable.storeId, storeId))).limit(1);

  if (product) return product;

  // Fallback check by eproloProductId
  const [fallback] = await db.select({
    id: productsTable.id,
    name: productsTable.name,
    price: productsTable.price,
    imageUrl: productsTable.imageUrl,
    stock: productsTable.stock,
    trackQuantity: productsTable.trackQuantity,
    status: productsTable.status,
  }).from(productsTable).where(and(eq(productsTable.eproloProductId, productId), eq(productsTable.storeId, storeId))).limit(1);

  return fallback ?? null;
}

async function cartItems(sid: string, storeId: string) {
  return db.select().from(storeCartItemsTable)
    .where(and(eq(storeCartItemsTable.sessionId, sid), eq(storeCartItemsTable.storeId, storeId)))
    .orderBy(desc(storeCartItemsTable.updatedAt));
}

export async function cartPricing(sid: string, storeId: string) {
  const items = await cartItems(sid, storeId);
  let subtotal = 0;
  const authoritativeItems: Array<{
    productId: string;
    variantId?: string;
    sku?: string;
    selectedSize?: string;
    selectedColor?: string;
    quantity: number;
    price: number;
    name: string;
  }> = [];

  for (const item of items) {
    const product = await productSnapshot(item.productId, storeId);
    if (!product) return { error: "A product in your cart is no longer available." } as const;
    const itemMeta = (item.product || {}) as any;
    const variantMeta = itemMeta.selectedVariant;
    const effectivePrice = (variantMeta && typeof variantMeta.price === "number" && variantMeta.price > 0)
      ? variantMeta.price
      : product.price;
    const effectiveStock = Math.max(0, Number(product.stock ?? 0));
    if (product.trackQuantity && item.quantity > effectiveStock) {
      return { error: `${product.name} only has ${effectiveStock} left in stock.` } as const;
    }
    subtotal += effectivePrice * item.quantity;
    authoritativeItems.push({
      productId: product.id,
      variantId: variantMeta?.id,
      sku: variantMeta?.sku || "",
      selectedSize: variantMeta?.size || itemMeta.selectedSize || "",
      selectedColor: variantMeta?.color || itemMeta.selectedColor || "",
      quantity: item.quantity,
      price: effectivePrice,
      name: product.name,
    });
  }
  return { items: authoritativeItems, subtotal } as const;
}

function calculateDiscount(coupon: typeof couponsTable.$inferSelect, subtotal: number) {
  return coupon.discountType === "PERCENTAGE"
    ? Math.min(subtotal, Math.floor((subtotal * Number(coupon.discountValue)) / 100))
    : Math.min(subtotal, Number(coupon.discountValue));
}

async function findUsableCoupon(code: string, subtotal: number, storeId: string) {
  const [coupon] = await db.select().from(couponsTable)
    .where(and(eq(couponsTable.code, code.trim().toUpperCase()), eq(couponsTable.storeId, storeId))).limit(1);
  if (!coupon || !coupon.active || (coupon.expiresAt && coupon.expiresAt <= new Date())) {
    return { error: "Coupon code not found or expired." } as const;
  }
  if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) {
    return { error: "Coupon usage limit reached." } as const;
  }
  if (subtotal < Number(coupon.minOrderAmount)) {
    return { error: `Minimum order amount is ${coupon.minOrderAmount}.` } as const;
  }
  return { coupon, discount: calculateDiscount(coupon, subtotal) } as const;
}

interface CartDiagnosticEntry {
  id: string;
  timestamp: string;
  action: string;
  sessionId: string;
  payload: any;
  steps: Array<{ name: string; status: "PASS" | "FAIL" | "INFO"; details: string }>;
  status: "ACCEPTED" | "REJECTED";
  statusCode: number;
  error?: string;
}

const cartDiagnosticBuffer: CartDiagnosticEntry[] = [];

function recordCartDiagnostic(entry: Omit<CartDiagnosticEntry, "id" | "timestamp">) {
  const fullEntry: CartDiagnosticEntry = {
    id: randomUUID(),
    timestamp: new Date().toISOString(),
    ...entry,
  };
  cartDiagnosticBuffer.unshift(fullEntry);
  if (cartDiagnosticBuffer.length > 100) {
    cartDiagnosticBuffer.pop();
  }
  return fullEntry;
}

const getCartDebugHandler = async (req: TenantRequest, res: Response) => {
  const sid = await sessionId(req, res);
  const storeId = req.storeId!;
  const currentItems = await cartItems(sid, storeId);
  return res.json({
    timestamp: new Date().toISOString(),
    activeSessionId: sid,
    cookieHeader: req.headers.cookie ? "PRESENT" : "MISSING",
    cartSummary: {
      totalItems: currentItems.reduce((acc, i) => acc + i.quantity, 0),
      uniqueProducts: currentItems.length,
      subtotal: currentItems.reduce((acc, i) => acc + (i.product?.price || 0) * i.quantity, 0),
    },
    items: currentItems,
    validationConfig: {
      maxCartQuantity: MAX_CART_QUANTITY,
      strictStockEnforcement: false,
    },
    recentDiagnostics: cartDiagnosticBuffer.filter(e => e.sessionId === sid || e.sessionId === "global").slice(0, 20),
    allRecentDiagnosticsCount: cartDiagnosticBuffer.length,
  });
};

router.get("/cart/debug", requireAdmin, getCartDebugHandler);
router.get("/cart/diagnostic", requireAdmin, getCartDebugHandler);

router.get("/cart", async (req: TenantRequest, res: Response) => {
  const sid = await sessionId(req, res);
  const storeId = req.storeId!;
  const items = await cartItems(sid, storeId);
  recordCartDiagnostic({
    action: "FETCH_CART",
    sessionId: sid,
    payload: {},
    steps: [{ name: "Cart Lookup", status: "PASS", details: `Retrieved ${items.length} item(s)` }],
    status: "ACCEPTED",
    statusCode: 200,
  });
  return res.json({ items });
});

router.post("/cart", validate(cartSchema), async (req: TenantRequest, res: Response) => {
  const sid = await sessionId(req, res);
  const storeId = req.storeId!;
  const { productId, quantity, variantId, selectedSize, selectedColor } = req.body as z.infer<typeof cartSchema>;
  const steps: Array<{ name: string; status: "PASS" | "FAIL" | "INFO"; details: string }> = [];

  steps.push({ name: "1. Payload Validation", status: "PASS", details: `productId: "${productId}", quantity: ${quantity}, variantId: "${variantId || ""}"` });

  const baseProduct = await productSnapshot(productId, storeId);
  if (!baseProduct) {
    steps.push({ name: "2. Product Snapshot", status: "FAIL", details: `Product ID "${productId}" not found in database.` });
    recordCartDiagnostic({
      action: "ADD_TO_CART",
      sessionId: sid,
      payload: { productId, quantity },
      steps,
      status: "REJECTED",
      statusCode: 404,
      error: "Product not found",
    });
    return res.status(404).json({ error: "Product not found" });
  }

  // Fetch variant metadata if variantId is provided
  let selectedVariant: any = null;
  if (variantId) {
    const [foundVariant] = await db.select().from(productVariantsTable)
      .where(and(
        eq(productVariantsTable.id, variantId),
        eq(productVariantsTable.productId, baseProduct.id),
        eq(productVariantsTable.storeId, storeId)
      ))
      .limit(1);
    if (foundVariant) selectedVariant = foundVariant;
  }

  // Build composite item metadata
  const productBlob = {
    ...baseProduct,
    selectedSize: selectedSize || selectedVariant?.size || "",
    selectedColor: selectedColor || selectedVariant?.color || "",
    selectedVariant: selectedVariant ? {
      id: selectedVariant.id,
      size: selectedVariant.size,
      color: selectedVariant.color,
      price: selectedVariant.price,
      sku: selectedVariant.sku,
    } : null,
  };

  const targetProductId = baseProduct.id;
  const effectiveStock = selectedVariant && typeof selectedVariant.stock === "number"
    ? Math.max(0, selectedVariant.stock)
    : Math.max(0, Number(baseProduct.stock ?? 0));

  steps.push({ name: "2. Product Snapshot", status: "PASS", details: `Resolved product "${baseProduct.name}" (${baseProduct.id}), stock: ${effectiveStock}` });

  if (baseProduct.trackQuantity && effectiveStock < quantity) {
    steps.push({ name: "3. Stock Check", status: "FAIL", details: `Requested ${quantity}, effectiveStock ${effectiveStock}` });
    recordCartDiagnostic({
      action: "ADD_TO_CART",
      sessionId: sid,
      payload: { productId, quantity },
      steps,
      status: "REJECTED",
      statusCode: 400,
      error: `Only ${effectiveStock} item(s) available.`,
    });
    return res.status(400).json({ error: `Only ${effectiveStock} item(s) available.` });
  }

  // Find existing cart item for same product & variant
  const existingItems = await db.select().from(storeCartItemsTable)
    .where(and(eq(storeCartItemsTable.sessionId, sid), eq(storeCartItemsTable.productId, targetProductId), eq(storeCartItemsTable.storeId, storeId)));

  const existing = existingItems.find(item => {
    const itemVariant = (item.product as any)?.selectedVariant?.id;
    if (variantId) return itemVariant === variantId;
    return !itemVariant;
  });

  const nextQuantity = (existing?.quantity ?? 0) + quantity;
  steps.push({ name: "3. Quantity Limits", status: "PASS", details: `Current in cart: ${existing?.quantity ?? 0}, incoming: ${quantity}, nextTotal: ${nextQuantity}` });

  if (nextQuantity > MAX_CART_QUANTITY || (baseProduct.trackQuantity && nextQuantity > effectiveStock)) {
    const errorMsg = `Cannot add more than ${baseProduct.trackQuantity ? effectiveStock : MAX_CART_QUANTITY} item(s).`;
    steps.push({ name: "3. Quantity Limits", status: "FAIL", details: errorMsg });
    recordCartDiagnostic({
      action: "ADD_TO_CART",
      sessionId: sid,
      payload: { productId, quantity },
      steps,
      status: "REJECTED",
      statusCode: 400,
      error: errorMsg,
    });
    return res.status(400).json({ error: errorMsg });
  }

  if (existing) {
    await db.update(storeCartItemsTable).set({ quantity: nextQuantity, product: productBlob, updatedAt: new Date() })
      .where(and(eq(storeCartItemsTable.id, existing.id), eq(storeCartItemsTable.storeId, storeId)));
    steps.push({ name: "4. Database Operation", status: "PASS", details: `Updated existing item ${existing.id} quantity to ${nextQuantity}` });
  } else {
    const newId = randomUUID();
    await db.insert(storeCartItemsTable).values({ id: newId, storeId, sessionId: sid, productId: targetProductId, quantity, product: productBlob });
    steps.push({ name: "4. Database Operation", status: "PASS", details: `Inserted new cart row ${newId} for session ${sid}` });
  }

  const currentCart = await cartItems(sid, storeId);
  recordCartDiagnostic({
    action: "ADD_TO_CART",
    sessionId: sid,
    payload: { productId, quantity },
    steps,
    status: "ACCEPTED",
    statusCode: existing ? 200 : 201,
  });

  return res.status(existing ? 200 : 201).json({ items: currentCart });
});

async function updateCartItem(req: TenantRequest, res: Response) {
  const parsed = updateCartSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "quantity must be an integer from 0 to 100." });
  const sid = await sessionId(req, res);
  const storeId = req.storeId!;
  const productId = productIdSchema.parse(req.params.productId);
  const [item] = await db.select().from(storeCartItemsTable)
    .where(and(eq(storeCartItemsTable.sessionId, sid), eq(storeCartItemsTable.productId, productId), eq(storeCartItemsTable.storeId, storeId))).limit(1);
  if (!item) return res.status(404).json({ error: "Item not in cart" });
  if (parsed.data.quantity === 0) {
    await db.delete(storeCartItemsTable).where(and(eq(storeCartItemsTable.id, item.id), eq(storeCartItemsTable.storeId, storeId)));
  } else {
    const product = await productSnapshot(productId, storeId);
    if (!product || product.status !== "ACTIVE") return res.status(400).json({ error: "Product is no longer available." });
    if (product.trackQuantity && parsed.data.quantity > product.stock) return res.status(400).json({ error: `Only ${product.stock} item(s) available.` });
    await db.update(storeCartItemsTable).set({ quantity: parsed.data.quantity, product, updatedAt: new Date() })
      .where(and(eq(storeCartItemsTable.id, item.id), eq(storeCartItemsTable.storeId, storeId)));
  }
  return res.json({ items: await cartItems(sid, storeId) });
}

router.put("/cart/:productId", updateCartItem);
router.patch("/cart/:productId", updateCartItem);

router.delete("/cart", async (req: TenantRequest, res: Response) => {
  const sid = await sessionId(req, res);
  const storeId = req.storeId!;
  await db.delete(storeCartItemsTable).where(and(eq(storeCartItemsTable.sessionId, sid), eq(storeCartItemsTable.storeId, storeId)));
  return res.json({ items: [] });
});

router.delete("/cart/:productId", async (req: TenantRequest, res: Response) => {
  const sid = await sessionId(req, res);
  const storeId = req.storeId!;
  await db.delete(storeCartItemsTable).where(and(eq(storeCartItemsTable.sessionId, sid), eq(storeCartItemsTable.productId, req.params.productId as string), eq(storeCartItemsTable.storeId, storeId)));
  return res.json({ items: await cartItems(sid, storeId) });
});

router.get("/wishlist", async (req: TenantRequest, res: Response) => {
  const sid = await sessionId(req, res);
  const storeId = req.storeId!;
  return res.json(await db.select().from(storeWishlistItemsTable).where(and(eq(storeWishlistItemsTable.sessionId, sid), eq(storeWishlistItemsTable.storeId, storeId))).orderBy(desc(storeWishlistItemsTable.createdAt)));
});

router.post("/wishlist", validate(wishlistSchema), async (req: TenantRequest, res: Response) => {
  const sid = await sessionId(req, res);
  const storeId = req.storeId!;
  const { productId } = req.body as z.infer<typeof wishlistSchema>;
  const product = await productSnapshot(productId, storeId);
  if (!product) return res.status(404).json({ error: "Product not found" });
  const [existing] = await db.select().from(storeWishlistItemsTable).where(and(eq(storeWishlistItemsTable.sessionId, sid), eq(storeWishlistItemsTable.productId, productId), eq(storeWishlistItemsTable.storeId, storeId))).limit(1);
  if (existing) return res.json({ ok: true, alreadyWishlisted: true, item: existing });
  const [item] = await db.insert(storeWishlistItemsTable).values({ id: randomUUID(), storeId, sessionId: sid, productId, product }).returning();
  return res.status(201).json(item);
});

router.delete("/wishlist/:productId", async (req: TenantRequest, res: Response) => {
  const sid = await sessionId(req, res);
  const storeId = req.storeId!;
  await db.delete(storeWishlistItemsTable).where(and(eq(storeWishlistItemsTable.sessionId, sid), eq(storeWishlistItemsTable.productId, req.params.productId as string), eq(storeWishlistItemsTable.storeId, storeId)));
  return res.json({ ok: true });
});

async function pricingForExplicitItems(
  rawItems: Array<{ productId: string; variantId?: string; quantity: number }>,
  storeId: string
) {
  let subtotal = 0;
  for (const item of rawItems) {
    const product = await productSnapshot(item.productId, storeId);
    if (!product || product.status !== "ACTIVE") {
      return { error: "One or more items in your bag are no longer available." } as const;
    }

    let unitPrice = Number(product.price || 0);
    if (item.variantId) {
      const [variant] = await db
        .select()
        .from(productVariantsTable)
        .where(
          and(
            eq(productVariantsTable.id, item.variantId),
            eq(productVariantsTable.productId, product.id),
            eq(productVariantsTable.storeId, storeId)
          )
        )
        .limit(1);
      if (!variant) {
        return { error: `${product.name} selected variant is no longer available.` } as const;
      }
      if (product.trackQuantity && variant.stock < item.quantity) {
        return { error: `${product.name} only has ${Math.max(0, variant.stock)} left in stock.` } as const;
      }
      if (variant.price != null) {
        unitPrice = Number(variant.price);
      }
    } else if (product.trackQuantity && Math.max(0, Number(product.stock ?? 0)) < item.quantity) {
      return { error: `${product.name} only has ${Math.max(0, Number(product.stock ?? 0))} left in stock.` } as const;
    }

    subtotal += unitPrice * item.quantity;
  }

  return { subtotal } as const;
}

async function validateCouponForCart(req: TenantRequest, res: Response) {
  const parsed = couponSchema.safeParse(req.body);
  if (!parsed.success) return { response: res.status(400).json({ error: "A valid coupon code is required." }) } as const;
  const storeId = req.storeId!;
  const pricing = parsed.data.items?.length
    ? await pricingForExplicitItems(
        parsed.data.items.map((item) => ({
          productId: String(item.productId || ""),
          variantId: item.variantId,
          quantity: Number(item.quantity ?? 1),
        })),
        storeId
      )
    : await cartPricing(await sessionId(req, res), storeId);
  if ("error" in pricing) return { response: res.status(400).json({ error: pricing.error }) } as const;
  const result = await findUsableCoupon(parsed.data.code, pricing.subtotal, storeId);
  if ("error" in result) return { response: res.status(400).json({ error: result.error }) } as const;
  return { ...result, subtotal: pricing.subtotal } as const;
}

const couponRateLimiter = createRateLimiter({
  bucket: "coupon_validate",
  maxRequests: 12,
  windowMs: 5 * 60 * 1000,
  message: "Too many promo code attempts. Please wait a few minutes before trying again.",
});

router.post("/coupons/validate", couponRateLimiter, async (req: TenantRequest, res: Response) => {
  const result = await validateCouponForCart(req, res);
  if ("response" in result) return result.response;
  const { coupon, discount, subtotal } = result;
  return res.json({
    code: coupon.code,
    type: coupon.discountType,
    value: coupon.discountValue,
    discount,
    discountCents: Math.round(discount * 100),
    subtotal,
    subtotalCents: Math.round(subtotal * 100),
    description: coupon.description,
  });
});

// Pre-payment coupon preview/apply endpoint: validates eligibility without mutating usedCount.
// Authoritative atomic coupon redemption happens strictly inside paid order finalization.
router.post("/coupons/redeem", couponRateLimiter, async (req: TenantRequest, res: Response) => {
  const result = await validateCouponForCart(req, res);
  if ("response" in result) return result.response;
  const { coupon, discount } = result;
  return res.json({
    ok: true,
    code: coupon.code,
    discount,
    redeemedOnPayment: true,
  });
});

router.get("/reviews", async (req: TenantRequest, res: Response) => {
  const productId = req.query.productId as string | undefined;
  const storeId = req.storeId!;
  const rows = productId
    ? await db.select().from(reviewsTable).where(and(eq(reviewsTable.productId, productId), eq(reviewsTable.storeId, storeId))).orderBy(desc(reviewsTable.createdAt))
    : await db.select().from(reviewsTable).where(eq(reviewsTable.storeId, storeId)).orderBy(desc(reviewsTable.createdAt));
  return res.json(rows);
});

router.post("/reviews", async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const user = await getSessionUser(req, storeId);
  if (!user) return res.status(401).json({ error: "Sign in to write a review." });
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Product, rating, and a review of 1–2000 characters are required." });
  const product = await productSnapshot(parsed.data.productId, storeId);
  if (!product) return res.status(404).json({ error: "Product not found" });
  const [purchased] = await db.select({ id: ordersTable.id }).from(ordersTable)
    .where(and(
      eq(ordersTable.paymentStatus, "PAID"),
      eq(ordersTable.storeId, storeId),
      or(eq(ordersTable.customerId, user.id), eq(ordersTable.customerEmail, user.email)),
      sql`${ordersTable.items} @> ${JSON.stringify([{ productId: parsed.data.productId }])}::jsonb`,
    )).limit(1);
  if (!purchased) return res.status(403).json({ error: "You can review products only after a verified purchase." });
  const [review] = await db.insert(reviewsTable).values({
    id: randomUUID(), storeId, productId: parsed.data.productId, userId: user.id, rating: parsed.data.rating,
    comment: parsed.data.comment, authorName: user.name,
  }).returning();
  return res.status(201).json(review);
});

export default router;