import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getRequestListener } from '@hono/node-server';
import worker, { type WorkerEnv } from './src/worker.ts';
import { initializeServerSsoSecret } from './src/services/ssoSecretService.js';

function isPlaceholderHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  return (
    host === 'example.com' ||
    host.endsWith('.example.com') ||
    host === 'example.org' ||
    host.endsWith('.example.org') ||
    host === 'example.net' ||
    host.endsWith('.example.net') ||
    host === 'yourstore.com' ||
    host.endsWith('.yourstore.com') ||
    host === 'yourdomain.com' ||
    host.endsWith('.yourdomain.com')
  );
}

function sanitizeEnvAppUrl(raw?: string): string | undefined {
  const trimmed = (raw || '').trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (isPlaceholderHostname(parsed.hostname)) {
      return undefined;
    }
    return trimmed;
  } catch {
    return undefined;
  }
}

function buildNodeWorkerEnv(): WorkerEnv {
  return {
    FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
    FIREBASE_API_KEY: process.env.FIREBASE_API_KEY,
    FIREBASE_DATABASE_ID: process.env.FIREBASE_DATABASE_ID,
    ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS,
    PUBLIC_APP_URL: sanitizeEnvAppUrl(process.env.PUBLIC_APP_URL),
    APP_URL: sanitizeEnvAppUrl(process.env.APP_URL),
    LOOMA_APP_URL: sanitizeEnvAppUrl(process.env.LOOMA_APP_URL),
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
    R2_BUCKET_NAME: process.env.R2_BUCKET_NAME,
    R2_PUBLIC_URL: process.env.R2_PUBLIC_URL,
    CLOUDFLARE_CALLS_APP_ID: process.env.CLOUDFLARE_CALLS_APP_ID,
    CLOUDFLARE_CALLS_APP_TOKEN: process.env.CLOUDFLARE_CALLS_APP_TOKEN,
    CLOUDFLARE_TURN_KEY_ID: process.env.CLOUDFLARE_TURN_KEY_ID,
    CLOUDFLARE_TURN_KEY_TOKEN: process.env.CLOUDFLARE_TURN_KEY_TOKEN,
    CALLS_STATE_SECRET: process.env.CALLS_STATE_SECRET,
    TURN_URLS: process.env.TURN_URLS,
    TURN_USERNAME: process.env.TURN_USERNAME,
    TURN_CREDENTIAL: process.env.TURN_CREDENTIAL,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    COMMERCE_API_URL: process.env.COMMERCE_API_URL,
    COMMERCE_INTERNAL_SSO_SECRET: process.env.COMMERCE_INTERNAL_SSO_SECRET,
    COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET: process.env.COMMERCE_INTERNAL_SSO_PREVIOUS_SECRET,
    LOOMA_ADS_URL: process.env.LOOMA_ADS_URL || 'https://looma-ads.prigidcollection.workers.dev',
    LOOMA_ADAPTER_KEY: process.env.LOOMA_ADAPTER_KEY,
    LOOMA_ADS_SERVICE: {
      fetch: (input: RequestInfo | URL | Request, init?: RequestInit) => {
        const base = (process.env.LOOMA_ADS_URL || 'https://looma-ads.prigidcollection.workers.dev')
          .trim()
          .replace(/\/+$/, '');
        const rawUrl =
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.toString()
              : input.url;
        const parsed = new URL(rawUrl, base);
        const target = `${base}${parsed.pathname}${parsed.search}`;
        if (input instanceof Request) {
          return fetch(new Request(target, input), init);
        }
        return fetch(target, init);
      },
    },
    GOOGLE_MAPS_API_KEY: process.env.GOOGLE_MAPS_API_KEY,
    VITE_GOOGLE_MAPS_API_KEY: process.env.VITE_GOOGLE_MAPS_API_KEY,
  };
}

const MIME_BY_EXT: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function isStaticAssetPath(relPath: string): boolean {
  const ext = path.extname(relPath).toLowerCase();
  return Boolean(ext && ext !== '.html');
}

/**
 * Resolves a static asset path strictly within `baseDir`, preventing
 * directory traversal (`../`, `%2e%2e`, null bytes) AND sibling-prefix
 * escapes (e.g. `/app/public-secret` matching `/app/public`).
 */
export function resolveSafeStaticPath(baseDir: string, rawRelPath: string): string | null {
  if (rawRelPath.includes('\0')) return null;
  let decoded: string;
  try {
    decoded = decodeURIComponent(rawRelPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const cleanRel = decoded.replace(/^\/+/, '');
  const resolvedBase = path.resolve(baseDir);
  const candidate = path.resolve(resolvedBase, cleanRel || 'index.html');
  if (candidate !== resolvedBase && !candidate.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return candidate;
}

function serveDistAsset(req: http.IncomingMessage, res: http.ServerResponse): void {
  const distDir = path.resolve(process.cwd(), 'dist');
  const commerceDistDir = path.resolve(process.cwd(), 'dist-commerce');
  const publicDir = path.resolve(process.cwd(), 'public');
  const reqUrl = new URL(req.url || '/', 'http://localhost');
  let cleanRel = '';
  try {
    cleanRel = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, '');
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad request');
    return;
  }
  if (cleanRel.includes('\0')) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad request');
    return;
  }
  const assetRequest = isStaticAssetPath(cleanRel);

  let targetPath: string | null = resolveSafeStaticPath(distDir, cleanRel || 'index.html');

  if (cleanRel.startsWith('commerce') || cleanRel.startsWith('looma-commerce') || cleanRel.startsWith('seller')) {
    const commerceRel = cleanRel.replace(/^(commerce|looma-commerce|seller)\/?/, '');
    targetPath = resolveSafeStaticPath(commerceDistDir, commerceRel || 'index.html');
    if (
      !targetPath ||
      !fs.existsSync(targetPath) ||
      fs.statSync(targetPath).isDirectory()
    ) {
      if (assetRequest) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }
      targetPath = path.join(commerceDistDir, 'index.html');
    }
  } else {
    if (targetPath && fs.existsSync(targetPath) && fs.statSync(targetPath).isDirectory()) {
      targetPath = path.join(targetPath, 'index.html');
    }

    if (!targetPath || !fs.existsSync(targetPath) || fs.statSync(targetPath).isDirectory()) {
      const publicFallback = cleanRel ? resolveSafeStaticPath(publicDir, cleanRel) : null;
      if (publicFallback && fs.existsSync(publicFallback) && fs.statSync(publicFallback).isFile()) {
        targetPath = publicFallback;
      } else if (assetRequest) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      } else if (cleanRel.startsWith('admin')) {
        targetPath = path.join(distDir, 'admin', 'index.html');
      } else if (cleanRel.startsWith('landingpage')) {
        targetPath = path.join(distDir, 'landingpage', 'index.html');
      } else {
        targetPath = path.join(distDir, 'index.html');
      }
    }
  }

  if (!targetPath || !fs.existsSync(targetPath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const ext = path.extname(targetPath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_BY_EXT[ext] || 'application/octet-stream',
  });
  fs.createReadStream(targetPath)
    .on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Server error');
      }
    })
    .pipe(res);
}

async function startDevServer(): Promise<void> {
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  const honoListener = getRequestListener((request) =>
    worker.fetch(request, buildNodeWorkerEnv())
  );

  let viteMiddlewares: ((req: http.IncomingMessage, res: http.ServerResponse, next: () => void) => void) | null = null;
  let commerceViteMiddlewares: ((req: http.IncomingMessage, res: http.ServerResponse, next: () => void) => void) | null = null;

  const httpServer = http.createServer(async (req, res) => {
    const rawUrl = req.url || '/';
    const [pathname, search] = rawUrl.split('?');
    const queryString = search ? `?${search}` : '';

    if (pathname === '/admin') {
      res.writeHead(302, { Location: `/admin/${queryString}` });
      res.end();
      return;
    }
    if (pathname === '/commerce' || pathname === '/looma-commerce') {
      res.writeHead(302, { Location: `/seller/${queryString}` });
      res.end();
      return;
    }
    if (pathname === '/seller') {
      res.writeHead(302, { Location: `/seller/${queryString}` });
      res.end();
      return;
    }
    if (pathname === '/landingpage') {
      res.writeHead(302, { Location: `/landingpage/${queryString}` });
      res.end();
      return;
    }

    if (pathname.startsWith('/api/')) {
      void honoListener(req, res);
      return;
    }

    if (pathname === '/sw.js' && !isProd) {
      res.writeHead(200, {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'no-store, max-age=0',
        'Service-Worker-Allowed': '/',
      });
      res.end(
        "self.addEventListener('install', () => self.skipWaiting());\nself.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));\nimportScripts('/sw-push-handler.js');\n"
      );
      return;
    }

    if (pathname === '/seller/sw.js' && !isProd) {
      res.writeHead(200, {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'no-store, max-age=0',
        'Service-Worker-Allowed': '/',
      });
      res.end(
        "self.addEventListener('install', () => self.skipWaiting());\nself.addEventListener('activate', (event) => {\n  event.waitUntil(\n    Promise.all([\n      typeof caches !== 'undefined' ? caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))) : Promise.resolve(),\n      self.registration ? self.registration.unregister() : Promise.resolve(),\n    ])\n  );\n});\n"
      );
      return;
    }

    if (
      !isProd &&
      (pathname === '/seller/@vite/client' ||
        (process.env.DISABLE_HMR === 'true' && pathname === '/@vite/client'))
    ) {
      res.writeHead(200, {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'no-store, max-age=0',
      });
      res.end(
        `const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay extends HTMLElement {}
`
      );
      return;
    }

    if (!isProd) {
      if (pathname.startsWith('/seller')) {
        if (commerceViteMiddlewares) {
          commerceViteMiddlewares(req, res, () => {
            serveDistAsset(req, res);
          });
          return;
        }
      } else if (pathname.startsWith('/commerce') || pathname.startsWith('/looma-commerce')) {
        res.writeHead(302, { Location: `/seller/${queryString}` });
        res.end();
        return;
      } else if (viteMiddlewares) {
        viteMiddlewares(req, res, () => {
          void honoListener(req, res);
        });
        return;
      }
    }

    serveDistAsset(req, res);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        ws: hmrDisabled ? false : undefined,
      },
      appType: 'spa',
    });
    viteMiddlewares = vite.middlewares;

    try {
      const commerceVite = await createViteServer({
        configFile: path.resolve(process.cwd(), 'vite.commerce.config.ts'),
        server: {
          middlewareMode: true,
          allowedHosts: true,
          hmr: false,
          ws: false,
        },
        appType: 'spa',
      });
      commerceViteMiddlewares = commerceVite.middlewares;
    } catch (e) {
      console.warn('Failed to start commerce vite middleware:', e);
    }
  }

  try {
    await initializeServerSsoSecret();
  } catch (err) {
    console.warn('[server] Notice: automated SSO secret initialization deferred:', err instanceof Error ? err.message : err);
  }

  const flushUpstreamOutboxWithAdc = async (resetAttempts = false) => {
    const commerceBaseUrl = (
      process.env.COMMERCE_API_URL ||
      'https://looma-commerce-api.prigidcollection.workers.dev'
    )
      .trim()
      .replace(/\/+$/, '');
    const ssoSecret = (process.env.COMMERCE_INTERNAL_SSO_SECRET || '').trim();
    if (!commerceBaseUrl || !ssoSecret) return;
    try {
      const metaRes = await fetch(
        'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',
        {
          headers: { 'Metadata-Flavor': 'Google' },
          signal: AbortSignal.timeout(1500),
        }
      );
      if (!metaRes.ok) return;
      const metaData = (await metaRes.json()) as { access_token?: string };
      if (!metaData.access_token) return;

      await fetch(`${commerceBaseUrl}/api/internal/sync/process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Looma-Internal-Secret': ssoSecret,
          'X-Looma-Firestore-Token': metaData.access_token,
        },
        body: JSON.stringify({ limit: 100, resetAttempts }),
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      // Ignore transient background sync errors
    }
  };

  void flushUpstreamOutboxWithAdc(true);
  const outboxTimer = setInterval(() => {
    void flushUpstreamOutboxWithAdc(false);
  }, 60_000);
  outboxTimer.unref();

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Looma Hono+Vite dev server listening on http://0.0.0.0:${port}`);
  });
}

const isDirectExecution =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  startDevServer().catch((err) => {
    console.error('Failed to start Looma server:', err);
    process.exit(1);
  });
}
