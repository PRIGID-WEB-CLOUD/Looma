import { AsyncLocalStorage } from "node:async_hooks";
import fs from "node:fs";
import path from "node:path";
import { isCloudflareWorkerRuntime } from "./runtime";

export interface WorkerR2Object {
  arrayBuffer(): Promise<ArrayBuffer>;
  httpMetadata?: { contentType?: string };
  size?: number;
}

export interface WorkerR2Bucket {
  put(
    key: string,
    value: ArrayBuffer | ArrayBufferView | string | ReadableStream,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
  get(key: string): Promise<WorkerR2Object | null>;
  delete(key: string): Promise<void>;
}

const r2BucketStorage = new AsyncLocalStorage<WorkerR2Bucket | undefined>();

const rootUploads = path.resolve(process.cwd(), "uploads");
const artifactUploads = path.resolve(process.cwd(), "artifacts/api-server/uploads");

let cachedUploadsDir: string | null = null;
export function getUploadsDir(): string {
  if (cachedUploadsDir) return cachedUploadsDir;
  if (isCloudflareWorkerRuntime()) {
    cachedUploadsDir = "/tmp/commerce-uploads";
    return cachedUploadsDir;
  }
  const target = fs.existsSync(path.dirname(artifactUploads)) ? artifactUploads : rootUploads;
  if (!fs.existsSync(target)) {
    fs.mkdirSync(target, { recursive: true });
  }
  cachedUploadsDir = target;
  return target;
}

export function runWithR2Bucket<T>(bucket: WorkerR2Bucket | undefined, fn: () => Promise<T>): Promise<T> {
  return r2BucketStorage.run(bucket, fn);
}

export function getActiveR2Bucket(): WorkerR2Bucket | undefined {
  return r2BucketStorage.getStore();
}

function toR2Key(relativePath: string): string {
  const normalized = relativePath.replace(/^\/+/, "").replace(/^api\/uploads\//, "").replace(/\.\.+/g, "");
  return `commerce-uploads/${normalized}`;
}

export async function saveUploadedObject(params: {
  relativeKey: string;
  data: Buffer | Uint8Array;
  contentType: string;
}): Promise<{ url: string; localPath: string | null }> {
  const cleanRel = params.relativeKey.replace(/^\/+/, "").replace(/\.\.+/g, "");
  const r2 = getActiveR2Bucket();
  if (r2) {
    await r2.put(toR2Key(cleanRel), params.data, {
      httpMetadata: { contentType: params.contentType },
    });
    return {
      url: `/api/uploads/${cleanRel}`,
      localPath: null,
    };
  }

  if (isCloudflareWorkerRuntime()) {
    throw new Error("R2_BUCKET binding is required for media uploads in Cloudflare Workers.");
  }

  const baseDir = path.resolve(getUploadsDir());
  const fullPath = path.resolve(baseDir, cleanRel);
  if (fullPath !== baseDir && !fullPath.startsWith(baseDir + path.sep)) {
    throw new Error("Invalid upload path.");
  }
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  await fs.promises.writeFile(fullPath, params.data);
  return {
    url: `/api/uploads/${cleanRel}`,
    localPath: fullPath,
  };
}

export async function readUploadedObject(
  rawPathOrUrl: string,
  storeId?: string
): Promise<{ body: Buffer; contentType: string } | null> {
  const cleanRel = rawPathOrUrl
    .replace(/^\/?api\/uploads\//, "")
    .replace(/^\/+/, "")
    .replace(/\.\.+/g, "");
  const safeStore = (storeId || "shared").replace(/[^a-zA-Z0-9_-]/g, "_");
  const candidates = [
    cleanRel,
    `${safeStore}/${path.posix.basename(cleanRel)}`,
    path.posix.basename(cleanRel),
  ];

  const r2 = getActiveR2Bucket();
  if (r2) {
    for (const candidate of candidates) {
      const obj = await r2.get(toR2Key(candidate));
      if (obj) {
        const ab = await obj.arrayBuffer();
        return {
          body: Buffer.from(ab),
          contentType: obj.httpMetadata?.contentType || "application/octet-stream",
        };
      }
    }
    return null;
  }

  if (isCloudflareWorkerRuntime()) {
    return null;
  }

  const baseDir = path.resolve(getUploadsDir());
  for (const candidate of candidates) {
    const filePath = path.resolve(baseDir, candidate);
    if (!filePath.startsWith(baseDir + path.sep)) continue;
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const body = await fs.promises.readFile(filePath);
      return {
        body,
        contentType: inferContentType(filePath),
      };
    }
  }
  return null;
}

function inferContentType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  switch (ext) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".avif":
      return "image/avif";
    case ".svg":
      // Never serve uploaded SVG inline (prevents Stored XSS on legacy uploads)
      return "application/octet-stream";
    case ".mp4":
      return "video/mp4";
    case ".mov":
      return "video/quicktime";
    default:
      return "application/octet-stream";
  }
}
