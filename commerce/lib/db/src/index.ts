import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema/index";
import fs from "fs";
import path from "path";
import { AsyncLocalStorage } from "node:async_hooks";
import { resolvePgPoolConfig } from "./pgConfig";

const { Pool } = pg;

interface RequestDbScope {
  db: any;
  pool: any;
}

const requestDbStorage = new AsyncLocalStorage<RequestDbScope>();
const isWorkerRuntime =
  typeof (globalThis as any).WebSocketPair !== "undefined" ||
  process.env.CLOUDFLARE_WORKER === "true";

let globalPool: any;
let globalDb: any;

const dbFilePath = process.env.DB_FALLBACK_FILE || path.resolve(process.cwd(), "artifacts/db-fallback/db.json");
let seedingPromise: Promise<void> | null = null;
let isSeeding = false;

function loadDb() {
  try {
    fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });
    if (!fs.existsSync(dbFilePath)) {
      fs.writeFileSync(dbFilePath, JSON.stringify({}, null, 2), "utf8");
    }
    const content = fs.readFileSync(dbFilePath, "utf8");
    return JSON.parse(content);
  } catch (err) {
    console.error("[Fallback DB] Error loading file db:", err);
    return {};
  }
}

function saveDb(data: any) {
  try {
    fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });
    fs.writeFileSync(dbFilePath, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("[Fallback DB] Error saving file db:", err);
  }
}

function getTableName(table: any): string {
  if (!table) return "unknown";
  const drizzleNameSymbol = Symbol.for("drizzle:Name");
  if (table[drizzleNameSymbol]) return table[drizzleNameSymbol];
  if (table._ && table._.name) return table._.name;
  if (table.dbName) return table.dbName;
  if (table.name) return table.name;
  return "unknown";
}

function readRowValue(row: any, colName: string): any {
  if (!row || !colName) return undefined;
  const toCamel = (s: string) => s.replace(/_([a-z])/g, (_, g) => g.toUpperCase());
  const toSnake = (s: string) => s.replace(/[A-Z]/g, (l: string) => `_${l.toLowerCase()}`);
  if (row[colName] !== undefined) return row[colName];
  const camel = toCamel(colName);
  if (row[camel] !== undefined) return row[camel];
  const snake = toSnake(colName);
  return row[snake];
}

function evaluateCondition(row: any, cond: any): boolean {
  if (!cond) return true;
  
  // Handle logical operators 'and' / 'or'
  if (cond.operator === 'and' || cond.operator === 'or') {
    const list = cond.conditions || cond.left || [];
    if (cond.operator === 'and') {
      return Array.isArray(list) ? list.every((c: any) => evaluateCondition(row, c)) : true;
    } else {
      return Array.isArray(list) ? list.some((c: any) => evaluateCondition(row, c)) : false;
    }
  }

  // Handle Drizzle SQL Chunk structures (e.g., and(...), or(...), eq(...), ne(...))
  if (cond.queryChunks) {
    const chunks = cond.queryChunks;

    // Unpack parenthesized groups e.g. ( (cond1 AND cond2) )
    if (chunks.some((c: any) => c?.value?.[0] === "(") && chunks.some((c: any) => c?.value?.[0] === ")")) {
      const innerWithChunks = chunks.filter((c: any) => c && c.queryChunks);
      if (innerWithChunks.length === 1) {
        return evaluateCondition(row, innerWithChunks[0]);
      }
    }

    // Unpack single-condition SQL wrappers e.g. and(cond, undefined) -> new SQL([cond])
    if (chunks.length === 1 && chunks[0] && chunks[0].queryChunks) {
      return evaluateCondition(row, chunks[0]);
    }

    const isAnd = chunks.some((k: any) => Array.isArray(k?.value) && k.value.some((v: any) => typeof v === "string" && v.includes(" and ")));
    const isOr = chunks.some((k: any) => Array.isArray(k?.value) && k.value.some((v: any) => typeof v === "string" && v.includes(" or ")));

    if (isAnd) {
      const subConditions = chunks.filter((k: any) => k && k.queryChunks);
      return subConditions.every((sub: any) => evaluateCondition(row, sub));
    }
    if (isOr) {
      const subConditions = chunks.filter((k: any) => k && k.queryChunks);
      return subConditions.some((sub: any) => evaluateCondition(row, sub));
    }

    let colName = "";
    let colTableName = "";
    let op = "=";
    let rightVal: any = undefined;
    const rightList: any[] = [];
    let isLowerCol = false;

    for (const chunk of chunks) {
      if (chunk === null || chunk === undefined) continue;
      if (Array.isArray(chunk)) {
        for (const entry of chunk) {
          const unwrapped =
            entry && typeof entry === "object" && "value" in entry ? entry.value : entry;
          rightList.push(unwrapped);
        }
        rightVal = rightList;
      } else if (typeof chunk === "string" || typeof chunk === "number" || typeof chunk === "boolean" || chunk instanceof Date) {
        rightVal = chunk;
        rightList.push(chunk);
      } else if (chunk.name || chunk.key) {
        colName = chunk.name || chunk.key;
        if (chunk.table) {
          colTableName = getTableName(chunk.table);
        }
      } else if (chunk.value !== undefined && !Array.isArray(chunk.value)) {
        rightVal = chunk.value;
        rightList.push(chunk.value);
      } else if (chunk.constructor?.name === "Param") {
        rightVal = chunk.value;
        rightList.push(chunk.value);
      } else if (Array.isArray(chunk.value)) {
        const str = chunk.value.join("");
        if (str.toLowerCase().includes("lower(")) isLowerCol = true;
        if (str.includes(" = ")) op = "=";
        else if (str.includes(" <> ") || str.includes(" != ")) op = "<>";
        else if (str.includes(" >= ")) op = ">=";
        else if (str.includes(" <= ")) op = "<=";
        else if (str.includes(" > ")) op = ">";
        else if (str.includes(" < ")) op = "<";
        else if (str.includes(" is not null")) op = "is_not_null";
        else if (str.includes(" is null")) op = "is_null";
        else if (str.includes(" in ")) op = "in";
      }
    }

    if (colName) {
      const targetRow = (colTableName && row?.__tables?.[colTableName]) ? row.__tables[colTableName] : row;
      const rawField = readRowValue(targetRow, colName);
      const rawVal = isLowerCol && typeof rawField === "string" ? rawField.toLowerCase() : rawField;

      const normalizeComparable = (v: any): any => {
        if (v instanceof Date) return v.getTime();
        if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) {
          const parsed = Date.parse(v);
          if (!Number.isNaN(parsed)) return parsed;
        }
        return v;
      };

      const val = normalizeComparable(rawVal);
      const cmpRight = normalizeComparable(rightVal);

      if (op === "=") return rawVal === rightVal || val === cmpRight;
      if (op === "<>") return rawVal !== rightVal && val !== cmpRight;
      if (op === ">") return val > cmpRight;
      if (op === ">=") return val >= cmpRight;
      if (op === "<") return val < cmpRight;
      if (op === "<=") return val <= cmpRight;
      if (op === "in") {
        const expanded = Array.isArray(rightVal) ? rightVal : rightList;
        return expanded.includes(rawVal);
      }
      if (op === "is_not_null") return rawVal !== null && rawVal !== undefined;
      if (op === "is_null") return rawVal === null || rawVal === undefined;
      return val == cmpRight;
    }
  }
  
  let colName = "";
  if (cond.left) {
    colName = cond.left.name || cond.left.key || cond.left.fieldName || (typeof cond.left === "string" ? cond.left : "");
  } else if (cond.column) {
    colName = cond.column.name || cond.column.key || cond.column.fieldName || "";
  }
  
  if (colName) {
    const val = readRowValue(row, colName);

    let rightVal = cond.right;
    if (rightVal && typeof rightVal === 'object') {
      if (rightVal.value !== undefined) rightVal = rightVal.value;
      else if (rightVal.val !== undefined) rightVal = rightVal.val;
      else if (rightVal.queryChunks) {
        for (const chunk of rightVal.queryChunks) {
          if (chunk && chunk.value !== undefined) {
            rightVal = chunk.value;
            break;
          }
        }
      }
    } else if (cond.value !== undefined) {
      rightVal = cond.value;
    } else if (cond.val !== undefined) {
      rightVal = cond.val;
    }
    
    const op = cond.operator || "=";
    
    switch (op) {
      case '=':
        return val === rightVal;
      case '!=':
      case '<>':
        return val !== rightVal;
      case '>':
        return val > rightVal;
      case '>=':
        return val >= rightVal;
      case '<':
        return val < rightVal;
      case '<=':
        return val <= rightVal;
      case 'in':
        if (Array.isArray(rightVal)) {
          return rightVal.includes(val);
        }
        return false;
      case 'like':
      case 'ilike':
        if (typeof val === 'string' && typeof rightVal === 'string') {
          const regexStr = rightVal.replace(/%/g, '.*');
          const regex = new RegExp(`^${regexStr}$`, op === 'ilike' ? 'i' : '');
          return regex.test(val);
        }
        return false;
      default:
        return val == rightVal;
    }
  }
  
  return true;
}

function extractJoinColumns(cond: any): { leftCol?: string; leftTable?: string; rightCol?: string; rightTable?: string } {
  if (!cond) return {};
  if (Array.isArray(cond.queryChunks)) {
    const colChunks = cond.queryChunks.filter((c: any) => c && (c.name || c.key));
    if (colChunks.length >= 2) {
      return {
        leftCol: colChunks[0].name || colChunks[0].key,
        leftTable: colChunks[0].table ? getTableName(colChunks[0].table) : undefined,
        rightCol: colChunks[1].name || colChunks[1].key,
        rightTable: colChunks[1].table ? getTableName(colChunks[1].table) : undefined,
      };
    }
  }
  if (cond.operator === '=') {
    return {
      leftCol: cond.left?.name,
      leftTable: cond.left?.table ? getTableName(cond.left.table) : undefined,
      rightCol: cond.right?.name,
      rightTable: cond.right?.table ? getTableName(cond.right.table) : undefined,
    };
  }
  return {};
}

async function executeQuery(chain: QueryChain) {
  if (seedingPromise && !isSeeding) {
    await seedingPromise;
  }

  const dbData = loadDb();
  const tableName = getTableName(chain.table);
  
  if (!dbData[tableName]) {
    dbData[tableName] = [];
  }
  
  const rows = dbData[tableName];

  if (chain.operation === 'select') {
    let result: any[] = rows.map((row: any) => ({
      ...row,
      __tables: { [tableName]: row },
    }));

    for (const join of chain.joins) {
      const joinTableName = getTableName(join.table);
      const joinRows = dbData[joinTableName] || [];
      
      if (tableName === 'products' && joinTableName === 'categories') {
        result = result.map(p => {
          const category = joinRows.find((c: any) => c.id === p.categoryId);
          return {
            ...p,
            categoryName: category ? category.name : null,
            __tables: { ...p.__tables, [joinTableName]: category || null },
          };
        });
      } else {
        const { leftCol, leftTable, rightCol, rightTable } = extractJoinColumns(join.condition);
        if (leftCol && rightCol) {
          const isLeftJoinTable = leftTable === joinTableName && rightTable !== joinTableName;
          const joinCol = isLeftJoinTable ? leftCol : rightCol;
          const outerCol = isLeftJoinTable ? rightCol : leftCol;
          const outerTable = isLeftJoinTable ? rightTable : leftTable;
          const nextResult: any[] = [];
          for (const row of result) {
            const outerSource = (outerTable && row.__tables?.[outerTable]) ? row.__tables[outerTable] : row;
            const outerVal = readRowValue(outerSource, outerCol);
            const matchedJoin = joinRows.find((jr: any) => readRowValue(jr, joinCol) === outerVal);
            if (join.type === 'inner' && !matchedJoin) {
              continue;
            }
            nextResult.push({
              ...row,
              ...(matchedJoin || {}),
              __tables: { ...row.__tables, [joinTableName]: matchedJoin || null },
            });
          }
          result = nextResult;
        }
      }
    }

    if (chain.whereCond) {
      result = result.filter(row => evaluateCondition(row, chain.whereCond));
    }

    if (chain.selectFields) {
      result = result.map(row => {
        const mapped: any = {};
        for (const [key, fieldExpr] of Object.entries(chain.selectFields)) {
          const exprAny = fieldExpr as any;
          const tableSym = exprAny?.[Symbol.for("drizzle:Name")];
          if (tableSym) {
            mapped[key] = row.__tables?.[tableSym] ?? null;
          } else if (exprAny?.name) {
            const targetTable = exprAny.table ? getTableName(exprAny.table) : undefined;
            const srcRow = (targetTable && row.__tables?.[targetTable]) ? row.__tables[targetTable] : row;
            mapped[key] = readRowValue(srcRow, exprAny.name);
          } else {
            mapped[key] = readRowValue(row, key);
          }
        }
        return mapped;
      });
    } else {
      result = result.map(({ __tables, ...rest }) => rest);
    }

    if (chain.offsetVal !== null) {
      result = result.slice(chain.offsetVal);
    }
    if (chain.limitVal !== null) {
      result = result.slice(0, chain.limitVal);
    }

    return result;
  }

  if (chain.operation === 'insert') {
    const insertedRows: any[] = [];
    
    for (const val of chain.valuesList) {
      const newRow = { ...val };
      
      if (newRow.id === undefined) {
        newRow.id = tableName.slice(0, 4) + "-" + Math.random().toString(36).substr(2, 9);
      }
      
      if (newRow.createdAt === undefined) {
        newRow.createdAt = new Date().toISOString();
      }
      if (newRow.updatedAt === undefined) {
        newRow.updatedAt = new Date().toISOString();
      }

      rows.push(newRow);
      insertedRows.push(newRow);
    }

    saveDb(dbData);
    return insertedRows;
  }

  if (chain.operation === 'update') {
    const updatedRows: any[] = [];
    const updateVal = chain.valuesList[0] || {};

    for (let i = 0; i < rows.length; i++) {
      if (!chain.whereCond || evaluateCondition(rows[i], chain.whereCond)) {
        const resolvedUpdate: Record<string, any> = {};
        for (const [k, v] of Object.entries(updateVal)) {
          if (v && typeof v === 'object' && Array.isArray((v as any).queryChunks)) {
            const chunks = (v as any).queryChunks;
            const colChunk = chunks.find((c: any) => c && (c.name || c.key));
            const opChunk = chunks.find((c: any) => Array.isArray(c?.value) && (c.value.join('').includes('-') || c.value.join('').includes('+')));
            const numChunk = chunks.find((c: any) => typeof c === 'number' || (c && !Array.isArray(c.value) && typeof c.value === 'number'));
            const numericDelta = typeof numChunk === 'number' ? numChunk : numChunk?.value;
            if (colChunk && opChunk && typeof numericDelta === 'number') {
              const cur = Number(rows[i][colChunk.name] ?? rows[i][k] ?? 0);
              const isSub = opChunk.value.join('').includes('-');
              resolvedUpdate[k] = isSub ? cur - numericDelta : cur + numericDelta;
            } else if (colChunk) {
              resolvedUpdate[k] = rows[i][colChunk.name] ?? rows[i][k];
            }
          } else if (v !== undefined) {
            resolvedUpdate[k] = v;
          }
        }
        rows[i] = {
          ...rows[i],
          ...resolvedUpdate,
          updatedAt: new Date().toISOString()
        };
        updatedRows.push(rows[i]);
      }
    }

    saveDb(dbData);
    return updatedRows;
  }

  if (chain.operation === 'delete') {
    const deletedRows: any[] = [];
    const remainingRows: any[] = [];

    for (const row of rows) {
      if (!chain.whereCond || evaluateCondition(row, chain.whereCond)) {
        deletedRows.push(row);
      } else {
        remainingRows.push(row);
      }
    }

    dbData[tableName] = remainingRows;
    saveDb(dbData);
    return deletedRows;
  }

  return [];
}

class QueryChain {
  public operation: 'select' | 'insert' | 'update' | 'delete';
  public table: any;
  public selectFields: any = null;
  public valuesList: any[] = [];
  public whereCond: any = null;
  public limitVal: number | null = null;
  public offsetVal: number | null = null;
  public joins: any[] = [];

  constructor(operation: 'select' | 'insert' | 'update' | 'delete', table?: any, selectFields?: any) {
    this.operation = operation;
    this.table = table;
    this.selectFields = selectFields;
  }

  from(table: any) {
    this.table = table;
    return this;
  }

  leftJoin(table: any, condition: any) {
    this.joins.push({ type: 'left', table, condition });
    return this;
  }

  innerJoin(table: any, condition: any) {
    this.joins.push({ type: 'inner', table, condition });
    return this;
  }

  where(condition: any) {
    this.whereCond = condition;
    return this;
  }

  values(data: any) {
    this.valuesList = Array.isArray(data) ? data : [data];
    return this;
  }

  set(data: any) {
    this.valuesList = [data];
    return this;
  }

  limit(val: number) {
    this.limitVal = val;
    return this;
  }

  offset(val: number) {
    this.offsetVal = val;
    return this;
  }

  orderBy(...args: any[]) {
    return this;
  }

  onConflictDoNothing() {
    return this;
  }

  onConflictDoUpdate(config: any) {
    return this;
  }

  returning() {
    return this;
  }

  async then(resolve: any, reject?: any) {
    try {
      const result = await executeQuery(this);
      return resolve(result);
    } catch (err) {
      if (reject) return reject(err);
      throw err;
    }
  }

  async catch(reject: any) {
    return this.then((val: any) => val, reject);
  }
}

if (!isWorkerRuntime && process.env.DATABASE_URL) {
  try {
    const resolvedPg = resolvePgPoolConfig(process.env.DATABASE_URL);
    globalPool = new Pool(resolvedPg.poolConfig);
    globalDb = drizzle(globalPool, { schema });
    console.log(
      `[DB] Initialized PostgreSQL pool (ssl=${resolvedPg.sslEnabled ? resolvedPg.sslMode : "disabled"}, rejectUnauthorized=${resolvedPg.rejectUnauthorized}, customCa=${resolvedPg.hasCustomCa})`
    );
  } catch (err) {
    console.warn("[AI Studio] Database connection failed:", err);
  }
}

if (!globalDb) {
  if (!isWorkerRuntime) {
    console.warn("[AI Studio] DATABASE_URL is not set or connection failed — using local JSON file-based persistent db fallback");
  }
  
  globalPool = {
    query: async () => {
      throw new Error(
        isWorkerRuntime
          ? "PostgreSQL connection is not configured for this Cloudflare Worker request (bind HYPERDRIVE or set DATABASE_URL)."
          : "PostgreSQL pool is unavailable (JSON fallback active)."
      );
    },
    end: async () => {
      if (!isWorkerRuntime) {
        console.log("[Fallback DB] Pool ending (no-op)");
      }
    }
  };

  if (isWorkerRuntime) {
    const missingDbError = () => {
      throw new Error(
        "Commerce PostgreSQL database is not configured in Cloudflare Workers. Bind HYPERDRIVE or set DATABASE_URL secret."
      );
    };
    globalDb = {
      select: missingDbError,
      insert: missingDbError,
      update: missingDbError,
      delete: missingDbError,
      execute: missingDbError,
      transaction: missingDbError,
    };
  } else {
    globalDb = {
      select: (fields?: any) => new QueryChain('select', null, fields),
      insert: (table: any) => new QueryChain('insert', table),
      update: (table: any) => new QueryChain('update', table),
      delete: (table: any) => new QueryChain('delete', table),
      execute: async () => [],
      transaction: async (cb: (tx: any) => Promise<any>) => cb(globalDb),
    };

    const dbData = loadDb();
    if (!dbData.stores || dbData.stores.length === 0) {
      if (!seedingPromise) {
        console.log("[Fallback DB] Database is empty. Running automatic seed...");
        seedingPromise = (async () => {
          isSeeding = true;
          try {
            const { seed } = await import("./seed");
            await seed();
            console.log("[Fallback DB] Automatic seed completed successfully!");
          } catch (err) {
            console.error("[Fallback DB] Failed to run automatic seed:", err);
          } finally {
            isSeeding = false;
          }
        })();
      }
    }
  }
}

export async function runWithDbConnection<T>(
  connectionString: string | undefined,
  fn: () => Promise<T>,
  waitUntil?: (promise: Promise<unknown>) => void,
  options?: { isHyperdrive?: boolean }
): Promise<T> {
  const conn = connectionString?.trim();
  if (!conn) {
    return fn();
  }

  const resolvedPg = resolvePgPoolConfig(conn, {
    ...process.env,
    ...(options?.isHyperdrive ? { PG_HYPERDRIVE: "true" } : {}),
  });
  const reqPool = new Pool({
    ...resolvedPg.poolConfig,
    max: options?.isHyperdrive ? 2 : 3,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 10_000,
  });
  const reqDb = drizzle(reqPool, { schema });

  try {
    return await requestDbStorage.run({ db: reqDb, pool: reqPool }, fn);
  } finally {
    const cleanup = reqPool.end().catch(() => {});
    if (waitUntil) {
      waitUntil(cleanup);
    } else {
      await cleanup;
    }
  }
}

const db: any = new Proxy(
  {},
  {
    get(_target, prop) {
      const targetDb = requestDbStorage.getStore()?.db ?? globalDb;
      const value = Reflect.get(targetDb, prop, targetDb);
      return typeof value === "function" ? value.bind(targetDb) : value;
    },
  }
);

const pool: any = new Proxy(
  {},
  {
    get(_target, prop) {
      const targetPool = requestDbStorage.getStore()?.pool ?? globalPool;
      const value = Reflect.get(targetPool, prop, targetPool);
      return typeof value === "function" ? value.bind(targetPool) : value;
    },
  }
);

export { pool, db };
export * from "./schema/index";

