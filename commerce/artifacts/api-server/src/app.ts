import express, { type Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import fs from "fs";
import router from "./routes";
import seoRouter from "./routes/seo";
import { logger } from "./lib/logger";
import { createHttpLogger } from "./lib/httpLogger";
import { uploadsDir } from "./routes/upload";
import { readUploadedObject, saveUploadedObject } from "./lib/objectStorage";
import { buildSafeUploadResponseHeaders } from "./lib/uploadSecurity";
import { isCloudflareWorkerRuntime } from "./lib/runtime";
import { tenantResolver } from "./middleware/tenantContext";
import { db, storesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { buildTenantUrl, extractTenantFromHost, validateTenantSlug } from "@workspace/tenant-routing";

const app: Express = express();
app.set("trust proxy", true);
app.disable("x-powered-by");

const configuredLoomaUrl = (
  process.env.LOOMA_APP_URL ||
  process.env.PUBLIC_LOOMA_APP_URL ||
  process.env.VITE_LOOMA_APP_URL ||
  "https://looma.prigidcollection.workers.dev"
).trim();
let sanitizedLoomaAppUrl = "";
if (configuredLoomaUrl) {
  try {
    const parsedLooma = new URL(configuredLoomaUrl);
    if (parsedLooma.protocol === "https:" || parsedLooma.protocol === "http:") {
      sanitizedLoomaAppUrl = parsedLooma.origin + (parsedLooma.pathname === "/" ? "" : parsedLooma.pathname.replace(/\/+$/, ""));
    }
  } catch {
    sanitizedLoomaAppUrl = "";
  }
}

const configuredOrigins = (process.env.CORS_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const developmentOrigins = [
  "http://localhost:3000",
  "http://localhost:3005",
  "http://localhost:5000",
  "http://localhost:5173",
  process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : "",
].filter(Boolean);
const allowedOrigins = [
  ...new Set([
    ...configuredOrigins,
    ...(sanitizedLoomaAppUrl ? [new URL(sanitizedLoomaAppUrl).origin] : []),
    ...developmentOrigins,
  ]),
];

app.use(createHttpLogger());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);

    // 1. Allow Dev and Hardcoded Origins
    const isAllowedStatic = 
      origin.startsWith("http://localhost:") ||
      origin.startsWith("http://127.0.0.1:") ||
      origin.endsWith(".run.app") ||
      origin.endsWith(".replit.dev") ||
      origin.endsWith(".aistudio.app") ||
      allowedOrigins.includes(origin) ||
      allowedOrigins.length === 0;

    if (isAllowedStatic) {
      return callback(null, true);
    }

    // 2. Asynchronously check DB for customDomain/subdomain matching
    (async () => {
      try {
        const parsed = new URL(origin);
        const host = parsed.hostname;

        // Check customDomain matches host
        const [customDomainMatch] = await db.select()
          .from(storesTable)
          .where(eq(storesTable.customDomain, host))
          .limit(1);

        if (customDomainMatch) {
          return callback(null, true);
        }

        // Check if host ends with our base platform domain and is a valid tenant slug
        const baseAppUrl = (process.env.PUBLIC_APP_URL || process.env.APP_URL || "").trim();
        if (baseAppUrl) {
          const platformUrl = new URL(baseAppUrl);
          const hostParts = platformUrl.hostname.split(".");
          const baseDomain = hostParts.slice(-2).join(".");

          if (host.endsWith(`.${baseDomain}`)) {
            const slug = host.replace(`.${baseDomain}`, "");
            const [slugMatch] = await db.select()
              .from(storesTable)
              .where(eq(storesTable.slug, slug))
              .limit(1);

            if (slugMatch) {
              return callback(null, true);
            }
          }
        }
      } catch (err) {
        logger.error({ err, origin }, "Error during dynamic CORS verification");
      }

      // Default: Deny if not a verified tenant custom domain or platform domain
      return callback(new Error("Not allowed by CORS (SaaS Domain Protection)"));
    })();
  },
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json({
  limit: "256kb",
  strict: true,
  verify: (req, _res, buffer) => {
    (req as express.Request & { rawBody?: string }).rawBody = buffer.toString("utf8");
  },
}));
app.use(express.urlencoded({ extended: false, limit: "64kb", parameterLimit: 100 }));

// Static / R2 serving for media and product image uploads (sandboxed against Stored XSS)
app.get(/^\/api\/uploads\/(.+)$/, async (req, res, next) => {
  try {
    const found = await readUploadedObject(req.path);
    if (found) {
      const safeHeaders = buildSafeUploadResponseHeaders(found.contentType);
      for (const [k, v] of Object.entries(safeHeaders)) {
        res.setHeader(k, v);
      }
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      return res.status(200).send(found.body);
    }
  } catch (err) {
    logger.warn({ err, path: req.path }, "Failed reading uploaded object from R2/storage");
  }
  return next();
});
if (!isCloudflareWorkerRuntime()) {
  app.use(
    "/api/uploads",
    express.static(uploadsDir, {
      setHeaders: (res, filePath) => {
        const ext = path.extname(filePath).toLowerCase();
        const rawType =
          ext === ".png" ? "image/png" :
          ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" :
          ext === ".webp" ? "image/webp" :
          ext === ".gif" ? "image/gif" :
          ext === ".avif" ? "image/avif" :
          "application/octet-stream";
        const safeHeaders = buildSafeUploadResponseHeaders(rawType);
        for (const [k, v] of Object.entries(safeHeaders)) {
          res.setHeader(k, v);
        }
      },
    })
  );
}

app.post("/api/waitlist", async (req, res) => {
  const { email } = req.body;
  if (!email || !String(email).includes("@")) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }
  try {
    if (isCloudflareWorkerRuntime()) {
      const existing = await readUploadedObject("waitlist/emails.json").catch(() => null);
      let current: string[] = [];
      if (existing) {
        try { current = JSON.parse(existing.body.toString("utf8")); } catch { current = []; }
      }
      if (!current.includes(email)) {
        current.push(email);
        await saveUploadedObject({
          relativeKey: "waitlist/emails.json",
          data: Buffer.from(JSON.stringify(current, null, 2), "utf8"),
          contentType: "application/json",
        });
      }
      return res.status(201).json({ success: true, message: "Thank you for your interest! You have been added to the waitlist." });
    }

    const dirPath = path.join(process.cwd(), "artifacts/db-fallback");
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    const filePath = path.join(dirPath, "waitlist.json");
    let current: string[] = [];
    if (fs.existsSync(filePath)) {
      try {
        current = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      } catch (e) {
        current = [];
      }
    }
    if (!current.includes(email)) {
      current.push(email);
      fs.writeFileSync(filePath, JSON.stringify(current, null, 2));
    }
    return res.status(201).json({ success: true, message: "Thank you for your interest! You have been added to the waitlist." });
  } catch (err: any) {
    logger.error(err, "Failed to save waitlist email");
    return res.status(500).json({ error: "Failed to join waitlist. Please try again." });
  }
});

app.use(seoRouter);
app.use("/api", tenantResolver, router);

// Serve static frontend assets for Admin Dashboard (Node.js only; Cloudflare hosts Seller Portal on Looma main /seller/)
const adminCandidates = [
  path.resolve(process.cwd(), "dist/seller"),
  path.resolve(process.cwd(), "../dist/seller"),
  path.resolve(process.cwd(), "dist/public/seller"),
  path.resolve(process.cwd(), "../dist/public/seller"),
  path.resolve(process.cwd(), "commerce/dist/seller"),
  path.resolve(process.cwd(), "artifacts/luxe-boutique-admin/dist/public"),
  path.resolve(process.cwd(), "commerce/artifacts/luxe-boutique-admin/dist/public"),
  path.resolve(process.cwd(), "../luxe-boutique-admin/dist/public"),
];

const resolvedAdminDir = isCloudflareWorkerRuntime()
  ? undefined
  : adminCandidates.find((d) => fs.existsSync(path.join(d, "index.html")));
const COMMERCE_FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <rect width="512" height="512" rx="112" fill="#0f172a" />
  <rect x="24" y="24" width="464" height="464" rx="92" fill="#111827" stroke="#006c49" stroke-width="10" />
  <path d="M164 132h56v200h132v48H164V132z" fill="#f8fafc" />
  <circle cx="352" cy="168" r="28" fill="#006c49" />
</svg>
`;

const UNREGISTER_SW_SCRIPT = `self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      typeof caches !== "undefined"
        ? caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
        : Promise.resolve(),
      self.registration ? self.registration.unregister() : Promise.resolve(),
    ])
  );
});
`;

app.get(["/favicon.svg", "/seller/favicon.svg"], (_req, res) => {
  if (resolvedAdminDir) {
    const filePath = path.join(resolvedAdminDir, "favicon.svg");
    if (fs.existsSync(filePath)) {
      res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=86400");
      return res.sendFile(filePath);
    }
  }
  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=86400");
  return res.status(200).send(COMMERCE_FAVICON_SVG);
});

app.get(["/sw.js", "/seller/sw.js"], (_req, res) => {
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Service-Worker-Allowed", "/");
  return res.status(200).send(UNREGISTER_SW_SCRIPT);
});

if (resolvedAdminDir) {
  const sendAdminHtml = (req: express.Request, res: express.Response) => {
    const ext = path.extname(req.path || "").toLowerCase();
    if (ext && ext !== ".html") {
      return res.status(404).type("text/plain").send("Not found");
    }
    const indexPath = path.join(resolvedAdminDir, "index.html");
    if (!sanitizedLoomaAppUrl) {
      return res.sendFile(indexPath);
    }
    try {
      const html = fs.readFileSync(indexPath, "utf8");
      const escapedUrl = sanitizedLoomaAppUrl
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      const metaTag = `<meta name="looma-app-url" content="${escapedUrl}" />`;
      const injected = html.includes('name="looma-app-url"')
        ? html
        : html.replace("</head>", `  ${metaTag}\n</head>`);
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      return res.send(injected);
    } catch {
      return res.sendFile(indexPath);
    }
  };

  app.use("/seller", express.static(resolvedAdminDir, { index: false }));
  app.get(/^\/seller(\/.*)?$/, sendAdminHtml);
  // Route root and dashboard paths to the admin portal
  app.get(["/", "/dashboard", "/login", "/register", "/settings"], sendAdminHtml);
} else {
  app.get("/", (_req, res) => {
    res.json({ name: "PRIGID Commerce API & Admin Dashboard", status: "online", apiBase: "/api" });
  });
}

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error({ err: error }, "Unhandled request error");
  if (res.headersSent) return;
  const isProd = process.env.NODE_ENV === "production";
  const message = isProd
    ? "Internal server error."
    : (error instanceof Error ? error.message : "Internal server error.");
  res.status(500).json({ error: message });
});

export default app;
