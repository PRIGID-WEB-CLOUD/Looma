import fs from "node:fs";
import type { PoolConfig } from "pg";

export type PgSslMode =
  | "disable"
  | "prefer"
  | "require"
  | "verify-ca"
  | "verify-full"
  | "no-verify";

export interface ResolvedPgPoolResult {
  poolConfig: PoolConfig;
  sslMode: PgSslMode | "local-default";
  sslEnabled: boolean;
  rejectUnauthorized: boolean;
  hasCustomCa: boolean;
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

function normalizePem(raw: string): string {
  return raw.replace(/\\n/g, "\n").trim();
}

function resolveCaCertificate(env: NodeJS.ProcessEnv): string | undefined {
  const inlineOrPathCandidates = [
    env.PG_SSL_CA_PEM,
    env.DATABASE_SSL_CA,
    env.PGSSLROOTCERT,
    env.PG_SSL_CA,
  ];

  for (const candidate of inlineOrPathCandidates) {
    const trimmed = candidate?.trim();
    if (!trimmed) continue;
    if (trimmed.includes("-----BEGIN CERTIFICATE-----")) {
      return normalizePem(trimmed);
    }
    try {
      if (fs.existsSync(trimmed) && fs.statSync(trimmed).isFile()) {
        const content = fs.readFileSync(trimmed, "utf8").trim();
        if (content) return content;
      }
    } catch {
      // Ignore unreadable candidate path and continue
    }
  }
  return undefined;
}

function normalizeSslMode(raw?: string | null): PgSslMode | undefined {
  const mode = (raw || "").trim().toLowerCase();
  switch (mode) {
    case "disable":
    case "prefer":
    case "require":
    case "verify-ca":
    case "verify-full":
    case "no-verify":
      return mode;
    default:
      return undefined;
  }
}

/**
 * Builds an explicit, future-proof pg PoolConfig that avoids pg v8/v9 sslmode aliasing
 * ambiguity without weakening certificate verification security.
 */
export function resolvePgPoolConfig(
  rawUrl: string,
  env: NodeJS.ProcessEnv = process.env
): ResolvedPgPoolResult {
  const parsed = new URL(rawUrl);
  const hostname = parsed.hostname.toLowerCase();
  const isHyperdriveHost =
    hostname.endsWith(".hyperdrive.local") || env.PG_HYPERDRIVE === "true";
  const isLocalHost = LOCAL_HOSTS.has(hostname) || isHyperdriveHost;

  const envSslMode = normalizeSslMode(env.PGSSLMODE);
  const urlSslMode = normalizeSslMode(parsed.searchParams.get("sslmode"));
  const sslParam = (parsed.searchParams.get("ssl") || "").trim().toLowerCase();
  const customCa = resolveCaCertificate(env);

  // Determine effective SSL mode without downgrading strict verification
  let effectiveMode: PgSslMode | "local-default";
  if (isHyperdriveHost && !envSslMode && !urlSslMode) {
    effectiveMode = "local-default";
  } else if (envSslMode) {
    effectiveMode = envSslMode;
  } else if (urlSslMode) {
    effectiveMode = urlSslMode;
  } else if (sslParam === "false" || sslParam === "0") {
    effectiveMode = "disable";
  } else if (sslParam === "true" || sslParam === "1") {
    effectiveMode = "verify-full";
  } else if (isLocalHost && !customCa) {
    effectiveMode = "local-default";
  } else {
    effectiveMode = "verify-full";
  }

  // Strip sslmode/uselibpqcompat from connectionString so pg-connection-string v8 does not
  // emit deprecation warnings or silently alias sslmode=require to rejectUnauthorized=false.
  const cleanUrl = new URL(rawUrl);
  cleanUrl.searchParams.delete("sslmode");
  cleanUrl.searchParams.delete("uselibpqcompat");
  cleanUrl.searchParams.delete("ssl");

  const max = Number(env.PGPOOL_MAX || 15);
  const baseConfig: PoolConfig = {
    connectionString: cleanUrl.toString(),
    max: Number.isFinite(max) && max > 0 ? max : 15,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  };

  if (effectiveMode === "disable" || effectiveMode === "local-default") {
    return {
      poolConfig: {
        ...baseConfig,
        ssl: false,
      },
      sslMode: effectiveMode,
      sslEnabled: false,
      rejectUnauthorized: false,
      hasCustomCa: Boolean(customCa),
    };
  }

  const allowUnverified =
    effectiveMode === "no-verify" ||
    (env.PGSSL_REJECT_UNAUTHORIZED || "").trim().toLowerCase() === "false";

  const rejectUnauthorized = !allowUnverified;
  const sslConfig: NonNullable<PoolConfig["ssl"]> = {
    rejectUnauthorized,
    ...(customCa ? { ca: customCa } : {}),
  };

  return {
    poolConfig: {
      ...baseConfig,
      ssl: sslConfig,
    },
    sslMode: effectiveMode,
    sslEnabled: true,
    rejectUnauthorized,
    hasCustomCa: Boolean(customCa),
  };
}

export function buildPgPoolConfig(
  rawUrl: string,
  env: NodeJS.ProcessEnv = process.env
): PoolConfig {
  return resolvePgPoolConfig(rawUrl, env).poolConfig;
}
