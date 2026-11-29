import type { CookieOptions, Request } from "express";

type HeaderLikeRequest = Pick<Request, "headers" | "secure" | "protocol" | "hostname"> & {
  get?: (name: string) => string | undefined;
};

type PartitionableCookieOptions = CookieOptions & {
  partitioned?: boolean;
};

function readHeader(req: HeaderLikeRequest, name: string): string {
  const direct = req.headers?.[name.toLowerCase()];
  if (typeof direct === "string") return direct;
  if (Array.isArray(direct) && direct.length > 0) return String(direct[0]);
  if (typeof req.get === "function") return req.get(name) || "";
  return "";
}

/**
 * Determines whether the incoming request arrived over HTTPS.
 * Never assumes HTTPS on localhost HTTP even when NODE_ENV === "production".
 */
export function isHttpsRequest(req: HeaderLikeRequest): boolean {
  const forwardedProto = readHeader(req, "x-forwarded-proto")
    .split(",")[0]
    .trim()
    .toLowerCase();
  if (forwardedProto) {
    return forwardedProto === "https";
  }

  const forwardedSsl = readHeader(req, "x-forwarded-ssl").trim().toLowerCase();
  if (forwardedSsl === "on") {
    return true;
  }

  if (req.secure || req.protocol === "https") {
    return true;
  }

  const host = (readHeader(req, "x-forwarded-host") || readHeader(req, "host") || req.hostname || "")
    .split(":")[0]
    .trim()
    .toLowerCase();
  if (host === "localhost" || host === "127.0.0.1" || host === "::1") {
    return false;
  }

  return false;
}

export function buildSessionCookieOptions(
  req: HeaderLikeRequest,
  maxAgeMs: number
): PartitionableCookieOptions {
  const isHttps = isHttpsRequest(req);
  return {
    httpOnly: true,
    sameSite: isHttps ? "none" : "lax",
    secure: isHttps,
    path: "/",
    maxAge: maxAgeMs,
    ...(isHttps ? { partitioned: true } : {}),
  };
}

export function buildClearCookieOptions(req: HeaderLikeRequest): PartitionableCookieOptions {
  const isHttps = isHttpsRequest(req);
  return {
    httpOnly: true,
    sameSite: isHttps ? "none" : "lax",
    secure: isHttps,
    path: "/",
    ...(isHttps ? { partitioned: true } : {}),
  };
}

export function buildAuxCookieOptions(
  req: HeaderLikeRequest,
  maxAgeMs: number
): PartitionableCookieOptions {
  const isHttps = isHttpsRequest(req);
  return {
    httpOnly: false,
    sameSite: isHttps ? "none" : "lax",
    secure: isHttps,
    path: "/",
    maxAge: maxAgeMs,
    ...(isHttps ? { partitioned: true } : {}),
  };
}
