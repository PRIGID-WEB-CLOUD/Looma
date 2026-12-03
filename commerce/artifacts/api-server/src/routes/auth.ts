import { Router, type Response } from "express";
import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from "crypto";
import { db, storesTable, usersTable, sessionsTable, authRateLimitsTable, appSettingsTable } from "@workspace/db";
import { eq, and, inArray, sql } from "drizzle-orm";
import { SESSION_COOKIE, extractToken, getSessionUser, requireAdmin } from "../middleware/requireAdmin";
import { validate } from "../middleware/validate";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { sendEmail, buildWelcomeEmail, getStoreUrl, loadBrandingCache, getBranding } from "../services/mailer";
import { type TenantRequest } from "../middleware/tenantContext";
import { verifyFirebaseIdToken } from "../services/firebaseAuth";
import { buildClearCookieOptions, buildSessionCookieOptions } from "../lib/cookieConfig";

const router = Router();
const GOOGLE_OAUTH_STATE_COOKIE = "luxe_google_oauth_state";
const GOOGLE_OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function getOAuthStateSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.CREDENTIAL_ENCRYPTION_KEY ||
    process.env.COMMERCE_INTERNAL_SSO_SECRET ||
    "dev_google_oauth_state_secret"
  );
}

function signGoogleOAuthState(payload: { storeId: string; returnUrl: string; nonce: string; exp: number }): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", getOAuthStateSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyGoogleOAuthState(
  token: string,
  expectedNonce: string | undefined
): { storeId: string; returnUrl: string } | null {
  if (!token || !expectedNonce) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = createHmac("sha256", getOAuthStateSecret()).update(encoded).digest("base64url");
  const left = Buffer.from(sig, "utf8");
  const right = Buffer.from(expectedSig, "utf8");
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      storeId?: string;
      returnUrl?: string;
      nonce?: string;
      exp?: number;
    };
    if (!parsed.storeId || !parsed.nonce || !parsed.exp) return null;
    if (Date.now() > parsed.exp) return null;
    if (parsed.nonce !== expectedNonce) return null;
    return { storeId: parsed.storeId, returnUrl: parsed.returnUrl || "/account" };
  } catch {
    return null;
  }
}

function sanitizeRelativeReturnPath(raw: string | undefined): string {
  if (!raw || typeof raw !== "string") return "/account";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || /[\r\n\0\\]/.test(trimmed)) {
    return "/account";
  }
  return trimmed;
}

export async function isRateLimited(key: string, limit: number, windowMs: number) {
  const now = new Date();
  const [entry] = await db.select().from(authRateLimitsTable)
    .where(eq(authRateLimitsTable.key, key)).limit(1);
  if (!entry || now.getTime() - entry.windowStart.getTime() >= windowMs) {
    await db.insert(authRateLimitsTable).values({ key, windowStart: now, count: 1 })
      .onConflictDoUpdate({ target: authRateLimitsTable.key, set: { windowStart: now, count: 1 } });
    return false;
  }
  if (entry.count >= limit) {
    return true;
  }
  await db.update(authRateLimitsTable).set({ count: entry.count + 1 })
    .where(eq(authRateLimitsTable.key, key));
  return false;
}

async function setSession(
  req: TenantRequest,
  res: Response,
  userId: string,
  storeId: string,
  options?: { businessProfileId?: string | null; isAdminSession?: boolean }
) {
  const token = randomBytes(32).toString("base64url");
  const isAdminSession = Boolean(options?.isAdminSession);
  const absTtlMs = isAdminSession ? 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + absTtlMs);
  const idleExpiresAt = isAdminSession ? new Date(Date.now() + 4 * 60 * 60 * 1000) : null;

  await db.delete(sessionsTable).where(and(eq(sessionsTable.userId, userId), eq(sessionsTable.storeId, storeId)));
  await db.insert(sessionsTable).values({
    token: digest(token),
    userId,
    storeId,
    businessProfileId: options?.businessProfileId ?? null,
    expiresAt,
    idleExpiresAt,
    revokedAt: null,
  });
  res.cookie(SESSION_COOKIE, token, buildSessionCookieOptions(req, absTtlMs));
  return token;
}

async function clearSession(req: TenantRequest, res: Response) {
  const token = extractToken(req);
  if (token) {
    const tokenDigest = digest(token);
    const filters = req.storeId
      ? and(eq(sessionsTable.token, tokenDigest), eq(sessionsTable.storeId, req.storeId))
      : eq(sessionsTable.token, tokenDigest);
    await db.delete(sessionsTable).where(filters).catch(() => {});
  }
  res.clearCookie(SESSION_COOKIE, buildClearCookieOptions(req));
}

router.get("/auth/me", async (req: TenantRequest, res: Response) => {
  const user = await getSessionUser(req, req.storeId);
  if (!user) return res.status(401).json({ error: "Not authenticated" });
  return res.json(user);
});

router.post("/auth/seller/register", async (_req: any, res: Response) => {
  return res.status(410).json({
    error: "Standalone seller registration is disabled. Merchant stores are provisioned automatically through your Looma Business Profile.",
  });
});

router.post("/auth/seller/login", async (_req: any, res: Response) => {
  return res.status(410).json({
    error: "Standalone seller password login is disabled. Seller portal access is managed exclusively via Looma Business Profile SSO.",
  });
});

router.post("/auth/register", async (_req: any, res: Response) => {
  return res.status(410).json({
    error: "Standalone storefront customer registration is deprecated. Customers authenticate seamlessly through their verified Looma account via /api/auth/firebase.",
  });
});

router.post("/auth/login", async (_req: any, res: Response) => {
  return res.status(410).json({
    error: "Standalone storefront customer password login is deprecated. Customers authenticate seamlessly through their verified Looma account via /api/auth/firebase.",
  });
});

const firebaseAuthSchema = z.object({
  idToken: z.string().min(10),
});

router.post("/auth/firebase", validate(firebaseAuthSchema), async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const { idToken } = req.body;
  
  let verified;
  try {
    verified = await verifyFirebaseIdToken(idToken);
  } catch (err: any) {
    return res.status(401).json({ error: err.message || "Invalid or unverified Firebase ID token." });
  }

  const { email, name, uid } = verified;
  const normalizedEmail = email.trim().toLowerCase();
  
  let [user] = await db.select().from(usersTable).where(and(sql`lower(${usersTable.email}) = ${normalizedEmail}`, eq(usersTable.storeId, storeId))).limit(1);
  if (!user) {
    const userId = uid || randomUUID();
    const newUser = {
      id: userId,
      storeId,
      firebaseUid: uid,
      name: name || normalizedEmail.split("@")[0] || "Valued Customer",
      email: normalizedEmail,
      role: "CUSTOMER" as const,
      passwordHash: "",
    };
    await db.insert(usersTable).values(newUser);
    user = newUser;

    // Dispatch welcome email asynchronously for new user
    Promise.all([getStoreUrl(storeId), loadBrandingCache(storeId)]).then(([storeUrl]) => {
      const storeName = getBranding(storeId).store_name;
      sendEmail({ to: newUser.email, ...buildWelcomeEmail({ name: newUser.name, email: newUser.email, storeUrl, storeId, storeName }), storeId }).catch(() => {});
    }).catch(() => {});
  } else if (!user.firebaseUid) {
    await db.update(usersTable).set({ firebaseUid: uid }).where(eq(usersTable.id, user.id)).catch(() => {});
  }
  
  const isAdminUser = ["BUSINESS", "BUSINESS_OWNER", "PLATFORM_ADMIN"].includes((user.role || "").toUpperCase());
  // For Business-Profile-linked stores, merchant admin sessions MUST originate from verified Looma SSO
  // (never via storefront /auth/firebase), ensuring Business Profile revocation takes immediate effect.
  if (isAdminUser && user.role !== "PLATFORM_ADMIN" && req.store?.businessProfileId) {
    return res.status(403).json({
      error: "Merchant administration sessions for this store must sign in via Looma Business Profile SSO.",
      code: "LOOMA_SSO_REQUIRED",
    });
  }

  await setSession(req, res, user.id, storeId, { isAdminSession: isAdminUser });
  const { passwordHash: _, ...safe } = user;
  return res.json(safe);
});

router.post("/auth/logout", async (req: TenantRequest, res: Response) => { await clearSession(req, res); return res.json({ ok: true }); });
router.post("/auth/logout-all", requireAdmin, async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  await db.delete(sessionsTable).where(and(eq(sessionsTable.userId, req.adminUser!.id), eq(sessionsTable.storeId, storeId)));
  res.clearCookie(SESSION_COOKIE, buildClearCookieOptions(req));
  return res.json({ ok: true });
});

router.get("/auth/admin/exists", async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const rows = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(and(
      eq(usersTable.storeId, storeId),
      inArray(usersTable.role, ["BUSINESS", "BUSINESS_OWNER", "PLATFORM_ADMIN"])
    ));
  return res.json({
    exists: rows.length > 0,
    admins: [],
  });
});

router.post("/auth/admin/quick-login", async (_req: TenantRequest, res: Response) => {
  return res.status(410).json({
    error: "Quick-login bypass is permanently removed. Seller portal access is managed exclusively via Looma Business Profile SSO.",
  });
});

router.post("/auth/admin/bootstrap", async (_req: TenantRequest, res: Response) => {
  return res.status(410).json({
    error: "Admin bootstrap is disabled. Store administration is managed through Looma Business Profiles.",
  });
});

router.post("/auth/admin/request-otp", async (_req: TenantRequest, res: Response) => {
  return res.status(410).json({
    error: "Standalone OTP authentication is disabled. Seller portal access is managed exclusively via Looma Business Profile SSO.",
  });
});

router.post("/auth/admin/verify-otp", async (_req: TenantRequest, res: Response) => {
  return res.status(410).json({
    error: "Standalone OTP verification is disabled. Seller portal access is managed exclusively via Looma Business Profile SSO.",
  });
});

router.post("/auth/forgot-password", async (_req: TenantRequest, res: Response) => {
  return res.status(410).json({
    error: "Standalone password reset is disabled. Account authentication is managed via Looma Auth.",
  });
});

router.post("/auth/reset-password", async (_req: TenantRequest, res: Response) => {
  return res.status(410).json({
    error: "Standalone password reset is disabled. Account authentication is managed via Looma Auth.",
  });
});

router.get("/auth/google", async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  const returnUrl = sanitizeRelativeReturnPath(req.query.returnUrl as string | undefined);

  const [dbClientId] = await db.select()
    .from(appSettingsTable)
    .where(and(eq(appSettingsTable.storeId, storeId), eq(appSettingsTable.key, "google_client_id")))
    .limit(1);
  const clientId = dbClientId?.value || process.env.GOOGLE_CLIENT_ID;

  if (!clientId) {
    return res.redirect("/?auth_error=google_not_configured");
  }

  const redirectUri = `${req.protocol}://${req.get("host")}/api/auth/google/callback`;
  const nonce = randomBytes(24).toString("base64url");
  const statePayload = signGoogleOAuthState({
    storeId,
    returnUrl,
    nonce,
    exp: Date.now() + GOOGLE_OAUTH_STATE_TTL_MS,
  });

  res.cookie(GOOGLE_OAUTH_STATE_COOKIE, nonce, buildSessionCookieOptions(req, GOOGLE_OAUTH_STATE_TTL_MS));

  const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleAuthUrl.searchParams.set("client_id", clientId);
  googleAuthUrl.searchParams.set("redirect_uri", redirectUri);
  googleAuthUrl.searchParams.set("response_type", "code");
  googleAuthUrl.searchParams.set("scope", "openid email profile");
  googleAuthUrl.searchParams.set("state", statePayload);
  googleAuthUrl.searchParams.set("prompt", "select_account");

  return res.redirect(googleAuthUrl.toString());
});

router.get("/auth/google/callback", async (req: TenantRequest, res: Response) => {
  const { code, state } = req.query as { code?: string; state?: string };
  const cookieNonce = req.cookies?.[GOOGLE_OAUTH_STATE_COOKIE] as string | undefined;
  res.clearCookie(GOOGLE_OAUTH_STATE_COOKIE, buildClearCookieOptions(req));

  if (!code || !state) {
    return res.redirect("/?auth_error=invalid_callback_params");
  }

  try {
    const verifiedState = verifyGoogleOAuthState(state, cookieNonce);
    if (!verifiedState) {
      return res.redirect("/?auth_error=invalid_oauth_state");
    }

    const { storeId, returnUrl } = verifiedState;

    const [storeRecord] = await db.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1);
    if (!storeRecord || storeRecord.status === "suspended" || storeRecord.publishStatus === "SUSPENDED") {
      return res.redirect("/?auth_error=store_unavailable");
    }

    const rows = await db.select()
      .from(appSettingsTable)
      .where(and(eq(appSettingsTable.storeId, storeId), inArray(appSettingsTable.key, ["google_client_id", "google_client_secret"])));
    const config = Object.fromEntries(rows.map((r) => [r.key, r.value]));

    const clientId = config.google_client_id || process.env.GOOGLE_CLIENT_ID;
    let clientSecret: string | undefined;
    if (config.google_client_secret) {
      const { decryptCredential } = await import("../services/credentialVault");
      clientSecret = decryptCredential(config.google_client_secret);
    }
    if (!clientSecret) {
      clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    }

    if (!clientId || !clientSecret) {
      return res.redirect("/?auth_error=google_credentials_missing");
    }

    const redirectUri = `${req.protocol}://${req.get("host")}/api/auth/google/callback`;
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenResponse.ok) {
      const errText = await tokenResponse.text();
      console.error("[Google OAuth Callback] Token exchange failed:", errText);
      return res.redirect("/?auth_error=token_exchange_failed");
    }

    const tokenData = await tokenResponse.json() as { access_token: string };

    const userinfoResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userinfoResponse.ok) {
      return res.redirect("/?auth_error=userinfo_fetch_failed");
    }

    const profile = await userinfoResponse.json() as {
      id: string;
      email: string;
      verified_email?: boolean;
      name: string;
      picture?: string;
    };

    if (!profile.email || profile.verified_email !== true) {
      return res.redirect("/?auth_error=email_not_verified");
    }

    const email = profile.email.trim().toLowerCase();

    let [user] = await db.select()
      .from(usersTable)
      .where(and(sql`lower(${usersTable.email}) = ${email}`, eq(usersTable.storeId, storeId)))
      .limit(1);

    if (!user) {
      const generatedPassword = randomBytes(24).toString("hex");
      const passwordHash = await bcrypt.hash(generatedPassword, 10);
      const [newUser] = await db.insert(usersTable).values({
        id: randomUUID(),
        storeId,
        email,
        name: profile.name || email.split("@")[0],
        role: "CUSTOMER",
        passwordHash,
      }).returning();
      user = newUser;

      Promise.all([getStoreUrl(storeId), loadBrandingCache(storeId)]).then(([storeUrl]) => {
        const storeName = getBranding(storeId).store_name;
        sendEmail({
          to: user.email,
          ...buildWelcomeEmail({ name: user.name, email: user.email, storeUrl, storeId, storeName }),
          storeId
        }).catch(() => {});
      }).catch((err) => console.error("Failed to send welcome email for oauth user:", err));
    }

    const isAdminUser = ["BUSINESS", "BUSINESS_OWNER", "PLATFORM_ADMIN"].includes((user.role || "").toUpperCase());
    if (isAdminUser && user.role !== "PLATFORM_ADMIN" && storeRecord.businessProfileId) {
      return res.redirect("/?auth_error=looma_sso_required");
    }

    await setSession(req, res, user.id, storeId, { isAdminSession: isAdminUser });

    const destination = sanitizeRelativeReturnPath(returnUrl);
    return res.redirect(destination);
  } catch (err: any) {
    console.error("[Google OAuth Callback] Error:", err?.message || err);
    return res.redirect("/?auth_error=callback_processing_failed");
  }
});
export { requireAdmin, getSessionUser };
export default router;
