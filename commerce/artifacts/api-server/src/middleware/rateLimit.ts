import type { Request, Response, NextFunction } from "express";

export interface RateLimitOptions {
  /** Logical bucket name (e.g., "coupon_validate", "payment_init") */
  bucket: string;
  /** Maximum requests allowed within the sliding window */
  maxRequests: number;
  /** Sliding window size in milliseconds */
  windowMs: number;
  /** Optional custom key extractor (defaults to client IP + storeId) */
  keyGenerator?: (req: Request) => string;
  /** Custom user-facing error message */
  message?: string;
}

interface RateBucketRecord {
  timestamps: number[];
  lastSeen: number;
}

const MAX_STORED_KEYS = 5_000;
const storeBuckets = new Map<string, RateBucketRecord>();

export function extractClientIp(req: Request): string {
  const cfIp = req.headers["cf-connecting-ip"];
  if (typeof cfIp === "string" && cfIp.trim()) return cfIp.trim();
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "127.0.0.1";
}

function pruneExpiredKeys(now: number, maxAgeMs: number) {
  if (storeBuckets.size < MAX_STORED_KEYS) return;
  for (const [k, rec] of storeBuckets.entries()) {
    if (now - rec.lastSeen > maxAgeMs) {
      storeBuckets.delete(k);
    }
  }
  if (storeBuckets.size >= MAX_STORED_KEYS) {
    const excess = storeBuckets.size - Math.floor(MAX_STORED_KEYS * 0.75);
    let removed = 0;
    for (const k of storeBuckets.keys()) {
      storeBuckets.delete(k);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export function evaluateSlidingWindowLimit(params: {
  key: string;
  maxRequests: number;
  windowMs: number;
  now?: number;
}): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = params.now ?? Date.now();
  const cutoff = now - params.windowMs;
  pruneExpiredKeys(now, Math.max(params.windowMs, 15 * 60 * 1000));

  const existing = storeBuckets.get(params.key);
  const timestamps = existing ? existing.timestamps.filter((ts) => ts > cutoff) : [];

  if (timestamps.length >= params.maxRequests) {
    const oldest = timestamps[0] ?? now;
    const retryAfterMs = Math.max(1000, oldest + params.windowMs - now);
    storeBuckets.set(params.key, { timestamps, lastSeen: now });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  timestamps.push(now);
  storeBuckets.set(params.key, { timestamps, lastSeen: now });
  return {
    allowed: true,
    remaining: Math.max(0, params.maxRequests - timestamps.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitBuckets() {
  storeBuckets.clear();
}

export function createRateLimiter(options: RateLimitOptions) {
  return (req: Request, res: Response, next: NextFunction) => {
    const tenantStoreId = String((req as any).storeId || req.headers["x-store-id"] || "global");
    const identity = options.keyGenerator
      ? options.keyGenerator(req)
      : `${extractClientIp(req)}:${tenantStoreId}`;
    const key = `${options.bucket}:${identity}`;

    const verdict = evaluateSlidingWindowLimit({
      key,
      maxRequests: options.maxRequests,
      windowMs: options.windowMs,
    });

    res.setHeader("X-RateLimit-Limit", String(options.maxRequests));
    res.setHeader("X-RateLimit-Remaining", String(verdict.remaining));

    if (!verdict.allowed) {
      res.setHeader("Retry-After", String(verdict.retryAfterSeconds));
      return res.status(429).json({
        error:
          options.message ||
          `Too many requests. Please wait ${verdict.retryAfterSeconds} seconds and try again.`,
        retryAfterSeconds: verdict.retryAfterSeconds,
      });
    }

    return next();
  };
}
