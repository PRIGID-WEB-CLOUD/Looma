import { randomUUID } from "node:crypto";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db, pool, categoriesTable } from "@workspace/db";
import { logger } from "./logger";

import {
  DEFAULT_MARKETPLACE_MOTHER_CATEGORIES,
  DEFAULT_MOTHER_NAME_BY_SLUG,
  type DefaultMotherCategoryDef,
  isDefaultMotherCategory,
  slugifyCategoryName,
} from "./marketplaceCategoriesData";

export {
  DEFAULT_MARKETPLACE_MOTHER_CATEGORIES,
  type DefaultMotherCategoryDef,
  isDefaultMotherCategory,
  slugifyCategoryName,
};

export function buildDefaultMotherCategoryRows(storeId: string) {
  return DEFAULT_MARKETPLACE_MOTHER_CATEGORIES.map((cat) => ({
    id: randomUUID(),
    storeId,
    parentId: null as string | null,
    name: cat.name,
    slug: cat.slug,
    description: "",
    isSystemDefault: true,
    sortOrder: cat.sortOrder,
  }));
}

let categorySchemaReady = false;
let categorySchemaPromise: Promise<void> | null = null;

export async function ensureCategoryHierarchySchema(): Promise<void> {
  if (categorySchemaReady) return;
  if (!pool || typeof pool.query !== "function") {
    categorySchemaReady = true;
    return;
  }
  if (!categorySchemaPromise) {
    categorySchemaPromise = (async () => {
      try {
        const colCheck = await pool.query(
          `SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'categories' AND column_name IN ('parent_id', 'is_system_default', 'sort_order')`
        );
        const existingCols = new Set(
          (colCheck?.rows || []).map((r: { column_name: string }) => r.column_name)
        );
        if (!existingCols.has("parent_id")) {
          await pool.query(
            `ALTER TABLE "categories" ADD COLUMN IF NOT EXISTS "parent_id" text;`
          );
        }
        if (!existingCols.has("is_system_default")) {
          await pool.query(
            `ALTER TABLE "categories" ADD COLUMN IF NOT EXISTS "is_system_default" boolean NOT NULL DEFAULT false;`
          );
        }
        if (!existingCols.has("sort_order")) {
          await pool.query(
            `ALTER TABLE "categories" ADD COLUMN IF NOT EXISTS "sort_order" integer NOT NULL DEFAULT 0;`
          );
        }
        await pool.query(
          `CREATE INDEX IF NOT EXISTS "categories_store_parent_idx" ON "categories" ("store_id", "parent_id");`
        );
        categorySchemaReady = true;
      } catch (err) {
        logger.error({ err }, "Failed to verify/apply category hierarchy schema columns");
      } finally {
        categorySchemaPromise = null;
      }
    })();
  }
  await categorySchemaPromise;
}

export async function ensureDefaultMotherCategoriesForStore(storeId: string): Promise<void> {
  if (!storeId) return;
  await ensureCategoryHierarchySchema();

  const existing = await db
    .select({
      id: categoriesTable.id,
      slug: categoriesTable.slug,
      parentId: categoriesTable.parentId,
      isSystemDefault: categoriesTable.isSystemDefault,
      name: categoriesTable.name,
    })
    .from(categoriesTable)
    .where(eq(categoriesTable.storeId, storeId));

  const existingBySlug = new Map(existing.map((c) => [c.slug.toLowerCase(), c]));
  const missingRows: ReturnType<typeof buildDefaultMotherCategoryRows> = [];
  const slugsToMarkDefault: string[] = [];

  for (const def of DEFAULT_MARKETPLACE_MOTHER_CATEGORIES) {
    const found = existingBySlug.get(def.slug);
    if (!found) {
      missingRows.push({
        id: randomUUID(),
        storeId,
        parentId: null,
        name: def.name,
        slug: def.slug,
        description: "",
        isSystemDefault: true,
        sortOrder: def.sortOrder,
      });
    } else if (!found.parentId && !found.isSystemDefault) {
      slugsToMarkDefault.push(def.slug);
    }
  }

  if (missingRows.length > 0) {
    await db.insert(categoriesTable).values(missingRows).onConflictDoNothing();
  }

  if (slugsToMarkDefault.length > 0) {
    await db
      .update(categoriesTable)
      .set({ isSystemDefault: true })
      .where(
        and(
          eq(categoriesTable.storeId, storeId),
          isNull(categoriesTable.parentId),
          inArray(categoriesTable.slug, slugsToMarkDefault)
        )
      );
  }

  // Ensure canonical mother display name stays aligned if marked default
  for (const row of existing) {
    const canonicalName = DEFAULT_MOTHER_NAME_BY_SLUG.get(row.slug.toLowerCase());
    if (canonicalName && !row.parentId && row.isSystemDefault && row.name !== canonicalName) {
      await db
        .update(categoriesTable)
        .set({ name: canonicalName })
        .where(and(eq(categoriesTable.id, row.id), eq(categoriesTable.storeId, storeId)));
    }
  }
}
