import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build as esbuild } from "esbuild";
import { rm } from "node:fs/promises";

globalThis.require = createRequire(import.meta.url);

const artifactDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(artifactDir, "../..");

function workerShimsPlugin() {
  const workerReplacements = new Map([
    [
      path.resolve(artifactDir, "src/lib/logger.ts"),
      path.resolve(artifactDir, "src/lib/logger.worker.ts"),
    ],
    [
      path.resolve(artifactDir, "src/lib/httpLogger.ts"),
      path.resolve(artifactDir, "src/lib/httpLogger.worker.ts"),
    ],
    [
      path.resolve(artifactDir, "src/services/smtpTransport.ts"),
      path.resolve(artifactDir, "src/services/smtpTransport.worker.ts"),
    ],
    [
      path.resolve(artifactDir, "src/lib/instagramImageSharp.ts"),
      path.resolve(artifactDir, "src/lib/instagramImageSharp.worker.ts"),
    ],
  ]);

  return {
    name: "commerce-worker-shims",
    setup(build) {
      build.onResolve({ filter: /^\.\.?\/.*$/ }, (args) => {
        if (!args.resolveDir) return null;
        const candidateTs = path.resolve(args.resolveDir, `${args.path}.ts`);
        const replacement = workerReplacements.get(candidateTs);
        if (replacement) {
          return { path: replacement };
        }
        return null;
      });
    },
  };
}

async function buildWorker() {
  const outDir = path.resolve(artifactDir, "dist-worker");
  await rm(outDir, { recursive: true, force: true });

  await esbuild({
    entryPoints: [path.resolve(artifactDir, "src/worker.ts")],
    platform: "node",
    target: "es2022",
    bundle: true,
    minify: true,
    format: "esm",
    outdir: outDir,
    outExtension: { ".js": ".mjs" },
    logLevel: "info",
    conditions: ["workerd", "worker"],
    nodePaths: [
      path.resolve(artifactDir, "node_modules"),
      path.resolve(rootDir, "node_modules"),
      path.resolve(rootDir, "../node_modules"),
    ],
    alias: {
      "@workspace/db": path.resolve(rootDir, "lib/db/src/index.ts"),
      "@workspace/api-zod": path.resolve(rootDir, "lib/api-zod/src/index.ts"),
      "@workspace/api-spec": path.resolve(rootDir, "lib/api-spec/src/index.ts"),
      "@workspace/tenant-routing": path.resolve(rootDir, "lib/tenant-routing/src/index.ts"),
    },
    external: [
      "cloudflare:*",
      "node:*",
      "pg-native",
      "sharp",
      "nodemailer",
      "pino",
      "pino-http",
      "pino-pretty",
      "thread-stream",
    ],
    plugins: [workerShimsPlugin()],
    banner: {
      js: `import { createRequire as __bannerCrReq } from 'node:module';
const require = __bannerCrReq(import.meta.url || 'file:///worker.mjs');
globalThis.require = globalThis.require || require;
`,
    },
  });
}

buildWorker().catch((err) => {
  console.error(err);
  process.exit(1);
});
