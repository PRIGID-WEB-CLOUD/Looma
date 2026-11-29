const REDACTED_KEYS = new Set([
  "authorization",
  "cookie",
  "set-cookie",
  "stripe-signature",
  "x-paystack-signature",
  "verif-hash",
  "password",
  "passwordHash",
  "secret",
  "apiSecret",
  "clientSecret",
  "token",
  "accessToken",
  "refreshToken",
  "encryptedAccessToken",
  "encryptedRefreshToken",
  "encryptedPublishableKey",
  "encryptedWebhookSecret",
]);

function redactObject(input: unknown, depth = 0): unknown {
  if (depth > 4 || input === null || typeof input !== "object") {
    return input;
  }
  if (input instanceof Error) {
    return { name: input.name, message: input.message, stack: input.stack };
  }
  if (Array.isArray(input)) {
    return input.map((item) => redactObject(item, depth + 1));
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (REDACTED_KEYS.has(k) || REDACTED_KEYS.has(k.toLowerCase())) {
      out[k] = "[Redacted]";
    } else {
      out[k] = redactObject(v, depth + 1);
    }
  }
  return out;
}

function emit(level: "debug" | "info" | "warn" | "error" | "fatal", first: unknown, ...rest: unknown[]) {
  const payload =
    typeof first === "string"
      ? { level, msg: first, extra: rest.length ? redactObject(rest) : undefined }
      : { level, ...(redactObject(first) as Record<string, unknown>), msg: typeof rest[0] === "string" ? rest[0] : undefined };
  const line = JSON.stringify(payload);
  if (level === "error" || level === "fatal") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  level: process.env.LOG_LEVEL ?? "info",
  debug: (first: unknown, ...rest: unknown[]) => emit("debug", first, ...rest),
  info: (first: unknown, ...rest: unknown[]) => emit("info", first, ...rest),
  warn: (first: unknown, ...rest: unknown[]) => emit("warn", first, ...rest),
  error: (first: unknown, ...rest: unknown[]) => emit("error", first, ...rest),
  fatal: (first: unknown, ...rest: unknown[]) => emit("fatal", first, ...rest),
  child: () => logger,
};

export default logger;
