import { pgTable, text, timestamp, integer, boolean, jsonb, numeric, check, uniqueIndex, index, foreignKey } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

// ── Stores (Multi-tenant Root) ────────────────────────────────────────────────

export const storesTable = pgTable("stores", {
  id:                    text("id").primaryKey(),
  slug:                  text("slug").notNull().unique(),
  name:                  text("name").notNull().default("Flagship Boutique"),
  ownerId:               text("owner_id"), // Will be updated after usersTable is defined
  businessProfileId:     text("business_profile_id").unique(),
  ownerFirebaseUid:      text("owner_firebase_uid"),
  customDomain:          text("custom_domain").unique(),
  planTier:              text("plan_tier").notNull().default("starter"), // starter | growth | enterprise
  status:                text("status").notNull().default("active"), // active | suspended | past_due
  isPublished:           boolean("is_published").notNull().default(false),
  publishStatus:         text("publish_status").notNull().default("DRAFT"), // DRAFT | PUBLISHED | UNPUBLISHED | SUSPENDED
  publishableKey:        text("publishable_key").notNull().unique(),
  secretKeyHash:         text("secret_key_hash").notNull(),
  currency:              text("currency").notNull().default("USD"),
  activePaymentProvider: text("active_payment_provider").notNull().default("stripe"),
  createdAt:             timestamp("created_at").notNull().defaultNow(),
  updatedAt:             timestamp("updated_at").notNull().defaultNow(),
});

export const stores = storesTable;
export type Store = typeof storesTable.$inferSelect;

// ── Users ─────────────────────────────────────────────────────────────────────

export const usersTable = pgTable("users", {
  id:                  text("id").primaryKey(),
  storeId:             text("store_id").references(() => storesTable.id, { onDelete: "cascade" }),
  firebaseUid:         text("firebase_uid"),
  name:                text("name").notNull(),
  email:               text("email").notNull(),
  role:                text("role").notNull().default("CUSTOMER"),
  passwordHash:        text("password_hash").notNull().default(""),
  passwordResetToken:  text("password_reset_token"),
  passwordResetExpiry: timestamp("password_reset_expiry"),
  createdAt:           timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  check("users_role_check", sql`${table.role} in ('CUSTOMER', 'BUSINESS', 'BUSINESS_OWNER', 'PLATFORM_ADMIN')`),
  uniqueIndex("users_store_email_idx").on(table.storeId, table.email),
  uniqueIndex("users_store_id_id_uidx").on(table.storeId, table.id),
]);

export const insertUserSchema = createInsertSchema(usersTable).omit({ createdAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;

export const users = usersTable;

// ── Admin OTP codes ────────────────────────────────────────────────────────────

export const adminOtpCodesTable = pgTable("admin_otp_codes", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").references(() => storesTable.id, { onDelete: "cascade" }),
  email:     text("email").notNull(),
  code:      text("code").notNull(), // HMAC digest; never stores the plaintext OTP
  expiresAt: timestamp("expires_at").notNull(),
  used:      boolean("used").default(false).notNull(),
  attempts:  integer("attempts").default(0).notNull(),
  lockedUntil: timestamp("locked_until"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const adminOtpCodes = adminOtpCodesTable;

export const authRateLimitsTable = pgTable("auth_rate_limits", {
  key:         text("key").primaryKey(),
  windowStart: timestamp("window_start").notNull(),
  count:       integer("count").notNull().default(0),
});

// ── Sessions ──────────────────────────────────────────────────────────────────

export const sessionsTable = pgTable("sessions", {
  token:             text("token").primaryKey(),
  storeId:           text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  userId:            text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  businessProfileId: text("business_profile_id"),
  expiresAt:         timestamp("expires_at").notNull(),
  idleExpiresAt:     timestamp("idle_expires_at"),
  revokedAt:         timestamp("revoked_at"),
  createdAt:         timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("sessions_store_id_idx").on(table.storeId),
  index("sessions_user_id_idx").on(table.userId),
  index("sessions_expires_at_idx").on(table.expiresAt),
  foreignKey({
    columns: [table.storeId, table.userId],
    foreignColumns: [usersTable.storeId, usersTable.id],
    name: "sessions_store_user_fk",
  }).onDelete("cascade"),
]);

export type Session = typeof sessionsTable.$inferSelect;

// ── Categories ────────────────────────────────────────────────────────────────

export const categoriesTable = pgTable("categories", {
  id:              text("id").primaryKey(),
  storeId:         text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  parentId:        text("parent_id"),
  name:            text("name").notNull(),
  slug:            text("slug").notNull(),
  description:     text("description").notNull().default(""),
  isSystemDefault: boolean("is_system_default").notNull().default(false),
  sortOrder:       integer("sort_order").notNull().default(0),
  createdAt:       timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("categories_store_slug_idx").on(table.storeId, table.slug),
]);

export type Category = typeof categoriesTable.$inferSelect;

// ── Products ──────────────────────────────────────────────────────────────────

export const productsTable = pgTable("products", {
  id:            text("id").primaryKey(),
  storeId:       text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  name:          text("name").notNull(),
  price:         integer("price").notNull().default(0),
  compareAtPrice: numeric("compare_at_price", { precision: 12, scale: 2, mode: "number" }),
  categoryId:    text("category_id").references(() => categoriesTable.id, { onDelete: "set null" }),
  stock:         integer("stock").notNull().default(0),
  trackQuantity: boolean("track_quantity").notNull().default(true),
  status:        text("status").notNull().default("ACTIVE"),
  imageUrl:      text("image_url"),
  images:        jsonb("images").$type<string[]>().default([]),
  description:   text("description").notNull().default(""),
  tags:          text("tags"),
  seoTitle:      text("seo_title"),
  seoDescription: text("seo_description"),
  metaSyncEnabled: boolean("meta_sync_enabled").notNull().default(true),
  eproloProductId: text("eprolo_product_id"),
  createdAt:     timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  check("products_status_check", sql`${table.status} in ('ACTIVE', 'DRAFT', 'ARCHIVED')`),
  check("products_stock_non_negative_check", sql`${table.stock} >= 0`),
  index("products_store_id_idx").on(table.storeId),
  uniqueIndex("products_store_id_id_uidx").on(table.storeId, table.id),
]);

export type Product = typeof productsTable.$inferSelect;

// ── Orders ────────────────────────────────────────────────────────────────────

export type AddressSnapshot = Record<string, string>;
export type OrderItem = {
  productId: string;
  variantId?: string;
  sku?: string;
  name: string;
  qty: number;
  price: number;
  eproloVariantId?: string;
};

export const ordersTable = pgTable("orders", {
  id:                   text("id").primaryKey(),
  storeId:              text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  businessProfileId:    text("business_profile_id"),
  customerId:           text("customer_id").references(() => usersTable.id, { onDelete: "set null" }),
  buyerFirebaseUid:     text("buyer_firebase_uid"),
  customerEmail:        text("customer_email").notNull(),
  customerName:         text("customer_name").notNull(),
  status:               text("status").notNull().default("PENDING"),
  paymentStatus:        text("payment_status").notNull().default("PENDING"),
  paymentProvider:      text("payment_provider"),
  paymentReference:     text("payment_reference"),
  paidAt:               timestamp("paid_at"),
  reservationExpiresAt: timestamp("reservation_expires_at"),
  total:                numeric("total", { precision: 12, scale: 2, mode: "number" }).notNull().default(0),
  shippingCents:        integer("shipping_cents").notNull().default(0),
  paymentMethod:        text("payment_method").notNull().default("card"),
  note:                 text("note").notNull().default(""),
  items:                jsonb("items").notNull().$type<OrderItem[]>().default([]),
  shippingAddress:      jsonb("shipping_address").$type<AddressSnapshot>(),
  billingAddress:       jsonb("billing_address").$type<AddressSnapshot>(),
  deletedByBuyerAt:     timestamp("deleted_by_buyer_at"),
  createdAt:            timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  check("orders_status_check", sql`${table.status} in ('PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED')`),
  check("orders_payment_status_check", sql`${table.paymentStatus} in ('PENDING', 'PAID', 'FAILED', 'REFUNDED')`),
  uniqueIndex("orders_store_id_id_uidx").on(table.storeId, table.id),
  uniqueIndex("orders_store_payment_reference_uidx").on(table.storeId, table.paymentReference),
  index("orders_customer_email_idx").on(table.customerEmail),
  index("orders_status_created_at_idx").on(table.status, table.createdAt),
  index("orders_store_id_idx").on(table.storeId),
  index("orders_buyer_deleted_idx").on(table.buyerFirebaseUid, table.deletedByBuyerAt),
]);

export type Order = typeof ordersTable.$inferSelect;

// ── Push Tokens ───────────────────────────────────────────────────────────────

export const userPushTokensTable = pgTable("user_push_tokens", {
  userId:    text("user_id").primaryKey(),
  storeId:   text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  token:     text("token").notNull(),
  platform:  text("platform").notNull().default("unknown"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("user_push_tokens_store_id_idx").on(table.storeId),
]);

export const insertUserPushTokenSchema = createInsertSchema(userPushTokensTable).omit({ updatedAt: true });
export type InsertUserPushToken = z.infer<typeof insertUserPushTokenSchema>;
export type UserPushToken = typeof userPushTokensTable.$inferSelect;

// ── Channel Credentials ───────────────────────────────────────────────────────

export const channelCredentialsTable = pgTable("channel_credentials", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  channel:   text("channel").notNull(),
  data:      jsonb("data").notNull().$type<Record<string, string>>().default({}),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("channel_credentials_store_channel_idx").on(table.storeId, table.channel),
]);

export type ChannelCredential = typeof channelCredentialsTable.$inferSelect;

// ── Persistent storefront/admin content ───────────────────────────────────────

export const productVariantsTable = pgTable("product_variants", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull().references(() => productsTable.id, { onDelete: "cascade" }),
  size:      text("size").notNull().default(""),
  color:     text("color").notNull().default(""),
  stock:     integer("stock").notNull().default(0),
  price:     integer("price"),
  sku:       text("sku").notNull().default(""),
  eproloProductId: text("eprolo_product_id"),
  eproloVariantId: text("eprolo_variant_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  check("product_variants_stock_non_negative_check", sql`${table.stock} >= 0`),
  index("product_variants_store_id_idx").on(table.storeId),
  index("product_variants_product_id_idx").on(table.productId),
  index("product_variants_sku_idx").on(table.sku),
  uniqueIndex("product_variants_store_id_id_uidx").on(table.storeId, table.id),
  foreignKey({
    columns: [table.storeId, table.productId],
    foreignColumns: [productsTable.storeId, productsTable.id],
    name: "product_variants_store_product_fk",
  }).onDelete("cascade"),
]);

export const reviewsTable = pgTable("reviews", {
  id:         text("id").primaryKey(),
  storeId:    text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  productId:  text("product_id").notNull().references(() => productsTable.id, { onDelete: "cascade" }),
  userId:     text("user_id").references(() => usersTable.id, { onDelete: "set null" }),
  rating:     integer("rating").notNull(),
  comment:    text("comment").notNull(),
  authorName: text("author_name").notNull(),
  createdAt:  timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("reviews_store_id_idx").on(table.storeId),
  index("reviews_product_created_at_idx").on(table.productId, table.createdAt),
]);

export const mediaItemsTable = pgTable("media_items", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  filename:  text("filename").notNull(),
  url:       text("url").notNull(),
  mimeType:  text("mime_type").notNull(),
  size:      integer("size").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("media_items_store_id_idx").on(table.storeId),
]);

export const blogPostsTable = pgTable("blog_posts", {
  id:         text("id").primaryKey(),
  storeId:    text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  title:      text("title").notNull(),
  slug:       text("slug").notNull(),
  content:    text("content").notNull().default(""),
  status:     text("status").notNull().default("DRAFT"),
  authorName: text("author_name").notNull().default("Admin"),
  publishedAt: timestamp("published_at"),
  createdAt:  timestamp("created_at").notNull().defaultNow(),
  updatedAt:  timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("blog_posts_store_slug_idx").on(table.storeId, table.slug),
]);

export const couponsTable = pgTable("coupons", {
  id:             text("id").primaryKey(),
  storeId:        text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  code:           text("code").notNull(),
  description:    text("description").notNull().default(""),
  discountType:   text("discount_type").notNull().default("PERCENTAGE"),
  discountValue:  numeric("discount_value", { precision: 12, scale: 2, mode: "number" }).notNull(),
  minOrderAmount: numeric("min_order_amount", { precision: 12, scale: 2, mode: "number" }).notNull().default(0),
  maxUses:        integer("max_uses"),
  usedCount:      integer("used_count").notNull().default(0),
  active:         boolean("active").notNull().default(true),
  expiresAt:      timestamp("expires_at"),
  createdAt:      timestamp("created_at").notNull().defaultNow(),
  updatedAt:      timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  check("coupons_usage_bounds_check", sql`${table.usedCount} >= 0 and (${table.maxUses} is null or ${table.usedCount} <= ${table.maxUses})`),
  uniqueIndex("coupons_store_code_idx").on(table.storeId, table.code),
  index("coupons_active_expires_at_idx").on(table.active, table.expiresAt),
]);

export const teamMembersTable = pgTable("team_members", {
  id:             text("id").primaryKey(),
  storeId:        text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  name:           text("name").notNull().default(""),
  email:          text("email").notNull(),
  role:           text("role").notNull().default("EDITOR"),
  status:         text("status").notNull().default("Invited"),
  invitedAt:      timestamp("invited_at").notNull().defaultNow(),
  inviteToken:    text("invite_token"),
  inviteExpiresAt: timestamp("invite_expires_at"),
}, (table) => [
  uniqueIndex("team_members_store_email_idx").on(table.storeId, table.email),
]);

// ── Persistent channel hub state ──────────────────────────────────────────────

export const channelConfigsTable = pgTable("channel_configs", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  channelId: text("channel_id").notNull(),
  status:    text("status").notNull().default("DISCONNECTED"),
  lastSync:  timestamp("last_sync"),
  latency:   integer("latency").notNull().default(0),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  check("channel_configs_status_check", sql`${table.status} in ('CONNECTED', 'PAUSED', 'DISCONNECTED')`),
  uniqueIndex("channel_configs_store_channel_idx").on(table.storeId, table.channelId),
]);

export const channelEventLogsTable = pgTable("channel_event_logs", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  channel:   text("channel").notNull(),
  event:     text("event").notNull(),
  detail:    text("detail").notNull(),
  type:      text("type").notNull().default("info"),
  adminUserId: text("admin_user_id"),
  adminEmail:  text("admin_email"),
  ip:          text("ip"),
  userAgent:   text("user_agent"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  check("channel_event_logs_type_check", sql`${table.type} in ('sync', 'error', 'warning', 'info')`),
  index("channel_event_logs_store_channel_idx").on(table.storeId, table.channel, table.createdAt),
]);

export const channelWebhooksTable = pgTable("channel_webhooks", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  webhookId: text("webhook_id").notNull(),
  label:     text("label").notNull(),
  url:       text("url").notNull(),
  active:    boolean("active").notNull().default(true),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("channel_webhooks_store_webhook_idx").on(table.storeId, table.webhookId),
]);

// ── Persistent Facebook/Meta state ────────────────────────────────────────────

export const facebookConnectionsTable = pgTable("facebook_connections", {
  id:             text("id").primaryKey(),
  storeId:        text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  connectionKey:  text("connection_key").notNull(),
  active:         boolean("active").notNull().default(false),
  updatedAt:      timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("facebook_connections_store_key_idx").on(table.storeId, table.connectionKey),
]);

export const facebookCatalogSettingsTable = pgTable("facebook_catalog_settings", {
  id:                 text("id").primaryKey(),
  storeId:            text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  includedCategories: jsonb("included_categories").notNull().$type<string[]>().default([]),
  minPrice:           numeric("min_price", { precision: 12, scale: 2, mode: "number" }).notNull().default(0),
  maxPrice:           numeric("max_price", { precision: 12, scale: 2, mode: "number" }).notNull().default(10000),
  updatedAt:          timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("facebook_catalog_store_idx").on(table.storeId),
]);

export const facebookPixelEventsTable = pgTable("facebook_pixel_events", {
  id:         text("id").primaryKey(),
  storeId:    text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  storeEvent: text("store_event").notNull(),
  fbEvent:    text("fb_event").notNull(),
  enabled:    boolean("enabled").notNull().default(true),
  updatedAt:  timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("facebook_pixel_store_event_idx").on(table.storeId, table.storeEvent),
]);

export const facebookAudiencesTable = pgTable("facebook_audiences", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  name:      text("name").notNull(),
  size:      text("size").notNull().default("Building…"),
  type:      text("type").notNull().default("Custom"),
  status:    text("status").notNull().default("Building"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("facebook_audiences_store_id_idx").on(table.storeId),
]);

export const facebookPagePostsTable = pgTable("facebook_page_posts", {
  id:           text("id").primaryKey(),
  storeId:      text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  caption:      text("caption").notNull(),
  imageUrl:     text("image_url"),
  link:         text("link"),
  postType:     text("post_type").notNull().default("Standard"),
  scheduledFor: timestamp("scheduled_for"),
  status:       text("status").notNull().default("Draft"),
  likes:        integer("likes").notNull().default(0),
  comments:     integer("comments").notNull().default(0),
  shares:       integer("shares").notNull().default(0),
  reach:        integer("reach").notNull().default(0),
  createdAt:    timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("facebook_page_posts_store_id_idx").on(table.storeId),
]);

export const facebookPostTemplatesTable = pgTable("facebook_post_templates", {
  id:         text("id").primaryKey(),
  storeId:    text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  name:       text("name").notNull(),
  body:       text("body").notNull(),
  postType:   text("post_type").notNull().default("Standard"),
  usageCount: integer("usage_count").notNull().default(0),
  createdAt:  timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("facebook_post_templates_store_name_idx").on(table.storeId, table.name),
]);

// ── Persistent newsletter state ──────────────────────────────────────────────

export const newsletterSubscribersTable = pgTable("newsletter_subscribers", {
  id:           text("id").primaryKey(),
  storeId:      text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  email:        text("email").notNull(),
  name:         text("name"),
  subscribedAt: timestamp("subscribed_at").notNull().defaultNow(),
  active:       boolean("active").notNull().default(true),
}, (table) => [
  uniqueIndex("newsletter_subscribers_store_email_idx").on(table.storeId, table.email),
]);

export const newsletterCampaignsTable = pgTable("newsletter_campaigns", {
  id:              text("id").primaryKey(),
  storeId:         text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  subject:         text("subject").notNull(),
  body:            text("body").notNull(),
  recipientCount:  integer("recipient_count").notNull().default(0),
  sentCount:       integer("sent_count").notNull().default(0),
  status:          text("status").notNull().default("DRAFT"),
  sentAt:          timestamp("sent_at"),
  scheduledFor:    timestamp("scheduled_for"),
  createdAt:       timestamp("created_at").notNull().defaultNow(),
  updatedAt:       timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("newsletter_campaigns_store_id_idx").on(table.storeId),
]);

// ── Persistent social content state ──────────────────────────────────────────

export const twitterHashtagsTable = pgTable("twitter_hashtags", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  tag:       text("tag").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("twitter_hashtags_store_tag_idx").on(table.storeId, table.tag),
]);

export const twitterAutoRulesTable = pgTable("twitter_auto_rules", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  trigger:   text("trigger").notNull(),
  action:    text("action").notNull(),
  template:  text("template").notNull().default("new_arrival"),
  active:    boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("twitter_auto_rules_store_id_idx").on(table.storeId),
]);

export const twitterTweetQueueTable = pgTable("twitter_tweet_queue", {
  id:            text("id").primaryKey(),
  storeId:       text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  text:          text("text").notNull(),
  scheduledFor:  text("scheduled_for").notNull(),
  status:        text("status").notNull().default("Queued"),
  imageStyle:    text("image_style").notNull().default("None"),
  createdAt:     timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("twitter_tweet_queue_store_id_idx").on(table.storeId),
]);

export const twitterContentTemplatesTable = pgTable("twitter_content_templates", {
  id:         text("id").primaryKey(),
  storeId:    text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  name:       text("name").notNull(),
  body:       text("body").notNull(),
  usageCount: integer("usage_count").notNull().default(0),
  createdAt:  timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("twitter_templates_store_name_idx").on(table.storeId, table.name),
]);

export const twitterSchedulerSettingsTable = pgTable("twitter_scheduler_settings", {
  id:           text("id").primaryKey(),
  storeId:      text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  schedulerOn:  boolean("scheduler_on").notNull().default(false),
  dropFrequency: text("drop_frequency").notNull().default("Daily Digest (6 PM)"),
  imageStyle:   text("image_style").notNull().default("Product Photo"),
  updatedAt:    timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("twitter_scheduler_store_idx").on(table.storeId),
]);

export const whatsappTemplatesTable = pgTable("whatsapp_templates", {
  id:         text("id").primaryKey(),
  storeId:    text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  name:       text("name").notNull(),
  category:   text("category").notNull().default("Marketing"),
  body:       text("body").notNull(),
  status:     text("status").notNull().default("Pending"),
  language:   text("language").notNull().default("en"),
  sentCount:  integer("sent_count").notNull().default(0),
  createdAt:  timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("whatsapp_templates_store_name_idx").on(table.storeId, table.name),
]);

export const whatsappJourneysTable = pgTable("whatsapp_journeys", {
  id:          text("id").primaryKey(),
  storeId:     text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  journeyId:   text("journey_id").notNull(),
  icon:        text("icon").notNull().default("route"),
  title:       text("title").notNull(),
  description: text("description").notNull(),
  active:      boolean("active").notNull().default(false),
  sentCount:   text("sent_count").notNull().default("0"),
  steps:       integer("steps").notNull().default(1),
  convRate:    text("conv_rate").notNull().default("—"),
  updatedAt:   timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("whatsapp_journeys_store_journey_idx").on(table.storeId, table.journeyId),
]);

export const whatsappOptinSettingsTable = pgTable("whatsapp_optin_settings", {
  id:            text("id").primaryKey(),
  storeId:       text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  optinKeyword:  text("optin_keyword").notNull().default("JOIN"),
  optoutKeyword: text("optout_keyword").notNull().default("STOP"),
  doubleOptin:   boolean("double_optin").notNull().default(true),
  updatedAt:     timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("whatsapp_optin_store_idx").on(table.storeId),
]);

// ── Persistent settings, providers, and API keys ──────────────────────────────

export const appSettingsTable = pgTable("app_settings", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  key:       text("key").notNull(),
  value:     text("value").notNull().default(""),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("app_settings_store_key_idx").on(table.storeId, table.key),
]);

export const apiKeysTable = pgTable("api_keys", {
  id:         text("id").primaryKey(),
  storeId:    text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  name:       text("name").notNull(),
  keyPrefix:  text("key_prefix").notNull(),
  keyHash:    text("key_hash").notNull(),
  createdAt:  timestamp("created_at").notNull().defaultNow(),
  lastUsed:   timestamp("last_used"),
  revokedAt:  timestamp("revoked_at"),
  usageCount: integer("usage_count").notNull().default(0),
}, (table) => [
  index("api_keys_store_id_idx").on(table.storeId),
]);

export const providerPluginsTable = pgTable("provider_plugins", {
  id:          text("id").primaryKey(),
  storeId:     text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  name:        text("name").notNull(),
  label:       text("label").notNull(),
  description:  text("description").notNull().default(""),
  mode:         text("mode").notNull().default("live"),
  enabled:      boolean("enabled").notNull().default(false),
  connected:    boolean("connected").notNull().default(false),
  apiKey:       text("api_key"),
  apiSecret:    text("api_secret"),
  webhookUrl:   text("webhook_url"),
  lastSyncAt:   timestamp("last_sync_at"),
  lastError:    text("last_error"),
  updatedAt:    timestamp("updated_at").notNull().defaultNow(),
  logoUrl:      text("logo_url"),
}, (table) => [
  uniqueIndex("provider_plugins_store_name_idx").on(table.storeId, table.name),
]);

export const storeCartItemsTable = pgTable("store_cart_items", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  sessionId: text("session_id").notNull(),
  productId: text("product_id").notNull(),
  quantity:  integer("quantity").notNull().default(1),
  product:   jsonb("product").notNull().$type<Record<string, unknown>>(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("store_cart_items_store_session_product_idx").on(table.storeId, table.sessionId, table.productId),
]);

export const storeWishlistItemsTable = pgTable("store_wishlist_items", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  sessionId: text("session_id").notNull(),
  productId: text("product_id").notNull(),
  product:   jsonb("product").notNull().$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("store_wishlist_store_session_idx").on(table.storeId, table.sessionId),
]);

export const paymentProviderConnectionsTable = pgTable("payment_provider_connections", {
  id:                     text("id").primaryKey(),
  storeId:                text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  provider:               text("provider").notNull(), // "stripe" | "paystack" | "flutterwave"
  status:                 text("status").notNull().default("NOT_CONNECTED"), // NOT_CONNECTED | CONNECTING | CONNECTED | FAILED | EXPIRED | REAUTHORIZATION_REQUIRED | DISCONNECTED
  accountId:              text("account_id"),
  accountName:            text("account_name"),
  accountEmail:           text("account_email"),
  accountCurrency:        text("account_currency").default("USD"),
  livemode:               boolean("livemode").notNull().default(false),
  encryptedAccessToken:   text("encrypted_access_token"),
  encryptedRefreshToken:  text("encrypted_refresh_token"),
  encryptedPublishableKey: text("encrypted_publishable_key"),
  encryptedWebhookSecret: text("encrypted_webhook_secret"),
  tokenExpiresAt:         timestamp("token_expires_at"),
  scope:                  text("scope"),
  metadata:               jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  isActive:               boolean("is_active").notNull().default(false),
  lastSyncedAt:           timestamp("last_synced_at"),
  connectedAt:            timestamp("connected_at"),
  createdAt:              timestamp("created_at").notNull().defaultNow(),
  updatedAt:              timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("payment_conn_store_id_idx").on(table.storeId),
  index("payment_conn_store_provider_idx").on(table.storeId, table.provider),
  uniqueIndex("payment_conn_store_provider_account_idx").on(table.storeId, table.provider, table.accountId),
  uniqueIndex("payment_conn_active_store_provider_uidx")
    .on(table.storeId, table.provider)
    .where(sql`${table.isActive} = true and ${table.status} = 'CONNECTED'`),
]);

export const paymentProviderConnections = paymentProviderConnectionsTable;
export type PaymentProviderConnection = typeof paymentProviderConnectionsTable.$inferSelect;

export const paymentOAuthStatesTable = pgTable("payment_oauth_states", {
  id:           text("id").primaryKey(),
  storeId:      text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  provider:     text("provider").notNull(),
  state:        text("state").notNull().unique(),
  codeVerifier: text("code_verifier"),
  returnUrl:    text("return_url"),
  expiresAt:    timestamp("expires_at").notNull(),
  usedAt:       timestamp("used_at"),
  createdAt:    timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("payment_oauth_state_idx").on(table.state),
  index("payment_oauth_store_provider_idx").on(table.storeId, table.provider),
]);

export const paymentOAuthStates = paymentOAuthStatesTable;
export type PaymentOAuthState = typeof paymentOAuthStatesTable.$inferSelect;

export const paymentTransactionsTable = pgTable("payment_transactions", {
  id:                         text("id").primaryKey(),
  storeId:                    text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  orderId:                    text("order_id").references(() => ordersTable.id, { onDelete: "set null" }),
  connectionId:               text("connection_id").references(() => paymentProviderConnectionsTable.id, { onDelete: "set null" }),
  providerAccountId:          text("provider_account_id"),
  sessionId:                  text("session_id").notNull(),
  reference:                  text("reference").notNull().unique(),
  provider:                   text("provider").notNull(),
  providerTransactionId:      text("provider_transaction_id"),
  providerReference:          text("provider_reference"),
  status:                     text("status").notNull().default("pending"), // pending | processing | paid | failed | refunded | partially_refunded
  amount:                     integer("amount").notNull(),
  currency:                   text("currency").notNull().default("USD"),
  expectedSettlementAmount:   integer("expected_settlement_amount"),
  expectedSettlementCurrency: text("expected_settlement_currency"),
  email:                      text("email").notNull(),
  callbackUrl:                text("callback_url"),
  metadata:                   jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  rawResponse:                jsonb("raw_response").$type<Record<string, unknown>>(),
  errorMessage:               text("error_message"),
  createdAt:                  timestamp("created_at").notNull().defaultNow(),
  verifiedAt:                 timestamp("verified_at"),
  updatedAt:                  timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("payment_tx_store_id_idx").on(table.storeId),
  index("payment_tx_reference_idx").on(table.reference),
  index("payment_tx_order_id_idx").on(table.orderId),
  uniqueIndex("payment_tx_store_id_id_uidx").on(table.storeId, table.id),
  uniqueIndex("payment_tx_store_reference_uidx").on(table.storeId, table.reference),
  foreignKey({
    columns: [table.storeId, table.orderId],
    foreignColumns: [ordersTable.storeId, ordersTable.id],
    name: "payment_tx_store_order_fk",
  }).onDelete("set null"),
]);

export const paymentRefundsTable = pgTable("payment_refunds", {
  id:               text("id").primaryKey(),
  storeId:          text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  transactionId:    text("transaction_id").notNull().references(() => paymentTransactionsTable.id, { onDelete: "restrict" }),
  orderId:          text("order_id").references(() => ordersTable.id, { onDelete: "set null" }),
  providerRefundId: text("provider_refund_id"),
  amount:           integer("amount").notNull(),
  currency:         text("currency").notNull().default("USD"),
  reason:           text("reason"),
  status:           text("status").notNull().default("PENDING"), // PENDING | SUCCEEDED | FAILED
  rawResponse:      jsonb("raw_response").$type<Record<string, unknown>>(),
  createdAt:        timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("payment_refunds_store_id_idx").on(table.storeId),
  index("payment_refunds_tx_id_idx").on(table.transactionId),
  foreignKey({
    columns: [table.storeId, table.transactionId],
    foreignColumns: [paymentTransactionsTable.storeId, paymentTransactionsTable.id],
    name: "payment_refunds_store_tx_fk",
  }).onDelete("restrict"),
  foreignKey({
    columns: [table.storeId, table.orderId],
    foreignColumns: [ordersTable.storeId, ordersTable.id],
    name: "payment_refunds_store_order_fk",
  }).onDelete("set null"),
]);

export const paymentRefunds = paymentRefundsTable;
export type PaymentRefund = typeof paymentRefundsTable.$inferSelect;

export const paymentWebhookEventsTable = pgTable("payment_webhook_events", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  provider:  text("provider").notNull(),
  eventId:   text("event_id").notNull(),
  eventType: text("event_type").notNull(),
  signature: text("signature"),
  payload:   jsonb("payload").$type<Record<string, unknown>>().notNull(),
  status:    text("status").notNull().default("RECEIVED"), // RECEIVED | PROCESSING | PROCESSED | IGNORED | FAILED
  error:     text("error"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("payment_webhook_store_provider_event_uidx").on(table.storeId, table.provider, table.eventId),
]);

export const paymentWebhookEvents = paymentWebhookEventsTable;
export type PaymentWebhookEvent = typeof paymentWebhookEventsTable.$inferSelect;

export const paymentAuditLogsTable = pgTable("payment_audit_logs", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  userId:    text("user_id"),
  action:    text("action").notNull(), // CONNECT_INITIATED | CONNECTED | DISCONNECTED | RECONNECTED | SET_ACTIVE | TOKEN_REFRESHED | PAYMENT_INITIATED | PAYMENT_VERIFIED | REFUND_CREATED | WEBHOOK_PROCESSED
  provider:  text("provider").notNull(),
  details:   jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("payment_audit_store_idx").on(table.storeId),
  index("payment_audit_action_idx").on(table.action),
]);

export const paymentAuditLogs = paymentAuditLogsTable;
export type PaymentAuditLog = typeof paymentAuditLogsTable.$inferSelect;

export const orderItemsTable = pgTable("order_items", {
  id:              text("id").primaryKey(),
  storeId:         text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  orderId:         text("order_id").notNull().references(() => ordersTable.id, { onDelete: "cascade" }),
  productId:       text("product_id").notNull().references(() => productsTable.id, { onDelete: "restrict" }),
  variantId:       text("variant_id"),
  sku:             text("sku").notNull().default(""),
  productName:     text("product_name").notNull(),
  unitPrice:       integer("unit_price").notNull(),
  quantity:        integer("quantity").notNull(),
  total:           integer("total").notNull(),
  eproloVariantId: text("eprolo_variant_id"),
  createdAt:       timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("order_items_store_order_idx").on(table.storeId, table.orderId),
  index("order_items_product_id_idx").on(table.productId),
  foreignKey({
    columns: [table.storeId, table.orderId],
    foreignColumns: [ordersTable.storeId, ordersTable.id],
    name: "order_items_store_order_fk",
  }).onDelete("cascade"),
  foreignKey({
    columns: [table.storeId, table.productId],
    foreignColumns: [productsTable.storeId, productsTable.id],
    name: "order_items_store_product_fk",
  }).onDelete("restrict"),
]);

// ── Immutable Multi-Tenant Financial Ledger ───────────────────────────────────

export const financialLedgerEntriesTable = pgTable("financial_ledger_entries", {
  id:                    text("id").primaryKey(),
  storeId:               text("store_id").notNull().references(() => storesTable.id, { onDelete: "restrict" }),
  businessProfileId:     text("business_profile_id"),
  orderId:               text("order_id").references(() => ordersTable.id, { onDelete: "restrict" }),
  transactionId:         text("transaction_id").references(() => paymentTransactionsTable.id, { onDelete: "restrict" }),
  provider:              text("provider").notNull(),
  providerReference:     text("provider_reference").notNull(),
  entryType:             text("entry_type").notNull(), // PAYMENT_CAPTURED | REFUND_ISSUED | COMMISSION_RECORDED | FEE_RECORDED | ADJUSTMENT | REVERSAL
  idempotencyKey:        text("idempotency_key").notNull(),
  grossAmount:           integer("gross_amount").notNull().default(0), // minor units
  loomaCommissionAmount: integer("looma_commission_amount").notNull().default(0),
  providerFeeAmount:     integer("provider_fee_amount").notNull().default(0),
  refundAmount:          integer("refund_amount").notNull().default(0),
  vendorPayableAmount:   integer("vendor_payable_amount").notNull().default(0),
  settlementAmount:      integer("settlement_amount").notNull().default(0),
  currency:              text("currency").notNull().default("USD"),
  settlementStatus:      text("settlement_status").notNull().default("PENDING"), // PENDING | CONFIRMED | NOT_APPLICABLE
  reconciliationStatus:  text("reconciliation_status").notNull().default("UNRECONCILED"), // UNRECONCILED | RECONCILED | DISCREPANCY
  reversalOfEntryId:     text("reversal_of_entry_id"),
  metadata:              jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  createdAt:             timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  check("financial_ledger_entry_type_check", sql`${table.entryType} in ('PAYMENT_CAPTURED', 'REFUND_ISSUED', 'COMMISSION_RECORDED', 'FEE_RECORDED', 'ADJUSTMENT', 'REVERSAL')`),
  check("financial_ledger_settlement_status_check", sql`${table.settlementStatus} in ('PENDING', 'CONFIRMED', 'NOT_APPLICABLE')`),
  check("financial_ledger_reconciliation_status_check", sql`${table.reconciliationStatus} in ('UNRECONCILED', 'RECONCILED', 'DISCREPANCY')`),
  uniqueIndex("financial_ledger_store_idempotency_uidx").on(table.storeId, table.idempotencyKey),
  index("financial_ledger_store_created_idx").on(table.storeId, table.createdAt),
  index("financial_ledger_tx_idx").on(table.transactionId),
  index("financial_ledger_order_idx").on(table.orderId),
  foreignKey({
    columns: [table.storeId, table.transactionId],
    foreignColumns: [paymentTransactionsTable.storeId, paymentTransactionsTable.id],
    name: "financial_ledger_store_tx_fk",
  }).onDelete("restrict"),
]);

export const financialLedgerEntries = financialLedgerEntriesTable;
export type FinancialLedgerEntry = typeof financialLedgerEntriesTable.$inferSelect;

// ── Omnichannel CRM Messages ──────────────────────────────────────────────────

export const messagesTable = pgTable("messages", {
  id:           text("id").primaryKey(),
  storeId:      text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  threadId:     text("thread_id").notNull(),
  sender:       text("sender").notNull(), // "customer" | "admin" | "system"
  text:         text("text").notNull(),
  timestamp:    timestamp("timestamp").notNull().defaultNow(),
  status:       text("status").notNull().default("sent"), // "sent" | "delivered" | "read"
  type:         text("type").notNull().default("message"), // "message" | "comment" | "note"
  customerName: text("customer_name").notNull(),
  email:        text("email").notNull().default(""),
  phone:        text("phone").notNull().default(""),
  channel:      text("channel").notNull(), // "whatsapp" | "facebook" | "instagram"
  channelType:  text("channel_type").notNull().default("chat"), // "chat" | "comment"
  recipientId:  text("recipient_id"),
  postImage:    text("post_image"),
  postCaption:  text("post_caption"),
}, (table) => [
  index("messages_store_thread_idx").on(table.storeId, table.threadId),
  index("messages_channel_idx").on(table.channel),
  index("messages_timestamp_idx").on(table.timestamp),
]);

export type Message = typeof messagesTable.$inferSelect;
export const messages = messagesTable;


// ── Showroom Locations ────────────────────────────────────────────────────────

export const showroomLocationsTable = pgTable("showroom_locations", {
  id:          text("id").primaryKey(),
  storeId:     text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  name:        text("name").notNull(),
  address:     text("address").notNull(),
  city:        text("city").notNull(),
  country:     text("country").notNull(),
  phone:       text("phone").notNull().default(""),
  email:       text("email").notNull().default(""),
  hours:       text("hours").notNull().default(""),
  imageUrl:    text("image_url").notNull().default(""),
  active:      boolean("active").notNull().default(true),
  createdAt:   timestamp("created_at").notNull().defaultNow(),
  updatedAt:   timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("showroom_locations_store_id_idx").on(table.storeId),
]);

export const insertShowroomLocationSchema = createInsertSchema(showroomLocationsTable).omit({ createdAt: true, updatedAt: true });
export type InsertShowroomLocation = z.infer<typeof insertShowroomLocationSchema>;
export type ShowroomLocation = typeof showroomLocationsTable.$inferSelect;
export const showroomLocations = showroomLocationsTable;

// ── Waitlist ──────────────────────────────────────────────────────────────────

export const waitlistTable = pgTable("waitlist", {
  id:        text("id").primaryKey(),
  storeId:   text("store_id").references(() => storesTable.id, { onDelete: "cascade" }),
  email:     text("email").notNull(),
  fullName:  text("full_name"),
  source:    text("source").notNull().default("web"),
  metadata:  jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("waitlist_store_email_idx").on(table.storeId, table.email),
]);

export const waitlist = waitlistTable;
export type WaitlistEntry = typeof waitlistTable.$inferSelect;

// ── External Provider Bindings ────────────────────────────────────────────────

export const externalProviderBindingsTable = pgTable("external_provider_bindings", {
  id:                 text("id").primaryKey(),
  storeId:            text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  provider:           text("provider").notNull(), // "eprolo" | "dhl" | "stripe" | ...
  externalAccountId:  text("external_account_id"),
  externalOrderId:    text("external_order_id"),
  externalShipmentId: text("external_shipment_id"),
  internalOrderId:    text("internal_order_id").references(() => ordersTable.id, { onDelete: "cascade" }),
  metadata:           jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  createdAt:          timestamp("created_at").notNull().defaultNow(),
  updatedAt:          timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("ext_bindings_store_idx").on(table.storeId),
  index("ext_bindings_provider_ext_order_idx").on(table.provider, table.externalOrderId),
  index("ext_bindings_provider_ext_shipment_idx").on(table.provider, table.externalShipmentId),
  index("ext_bindings_internal_order_idx").on(table.internalOrderId),
]);

export const externalProviderBindings = externalProviderBindingsTable;
export type ExternalProviderBinding = typeof externalProviderBindingsTable.$inferSelect;

// ── Looma SSO One-Time Authorization Codes ────────────────────────────────────

export const commerceSsoCodesTable = pgTable("commerce_sso_codes", {
  codeHash:          text("code_hash").primaryKey(),
  businessProfileId: text("business_profile_id").notNull(),
  storeId:           text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  firebaseUid:       text("firebase_uid").notNull(),
  email:             text("email").notNull(),
  displayName:       text("display_name").notNull().default("Merchant"),
  role:              text("role").notNull(), // OWNER | ADMIN | EDITOR | VIEWER
  expiresAt:         timestamp("expires_at").notNull(),
  consumedAt:        timestamp("consumed_at"),
  createdAt:         timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("commerce_sso_codes_store_idx").on(table.storeId),
  index("commerce_sso_codes_expires_idx").on(table.expiresAt),
]);

export type CommerceSsoCode = typeof commerceSsoCodesTable.$inferSelect;

// ── Looma Outbox Synchronization Queue ────────────────────────────────────────

export const commerceSyncOutboxTable = pgTable("commerce_sync_outbox", {
  id:            text("id").primaryKey(),
  aggregateType: text("aggregate_type").notNull(), // STORE | PRODUCT | ORDER
  aggregateId:   text("aggregate_id").notNull(),
  storeId:       text("store_id").notNull().references(() => storesTable.id, { onDelete: "cascade" }),
  eventType:     text("event_type").notNull(), // STORE_PUBLISHED | PRODUCT_UPSERTED | PRODUCT_DELETED | ORDER_CREATED | ORDER_UPDATED
  payload:       jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
  attempts:      integer("attempts").notNull().default(0),
  nextRetryAt:   timestamp("next_retry_at"),
  processedAt:   timestamp("processed_at"),
  lastError:     text("last_error"),
  createdAt:     timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("commerce_sync_outbox_pending_idx").on(table.processedAt, table.nextRetryAt),
  index("commerce_sync_outbox_store_idx").on(table.storeId),
]);

export type CommerceSyncOutboxEvent = typeof commerceSyncOutboxTable.$inferSelect;



