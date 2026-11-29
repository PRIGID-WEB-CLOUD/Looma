import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { logger } from "./logger";
import { db, mediaItemsTable } from "@workspace/db";
import { readUploadedObject, saveUploadedObject } from "./objectStorage";
import { normalizeImageForInstagram } from "./instagramImageSharp";
import { getCloudinaryConfig, uploadToCloudinary } from "../services/cloudinary";

export interface PreparedInstagramImage {
  publicUrl: string;
  localPath: string;
  filename: string;
  mimeType: "image/jpeg";
  width: number;
  height: number;
  size: number;
  originalFormat: string;
  adjustedAspectRatio: boolean;
}

export function resolveInstagramPublicUrl(req: any, relativeOrAbsoluteUrl: string): string {
  const cleanPath = relativeOrAbsoluteUrl.startsWith("/") ? relativeOrAbsoluteUrl : `/${relativeOrAbsoluteUrl}`;
  const envPublicUrl = (process.env["PUBLIC_APP_URL"] || process.env["APP_URL"] || "").trim().replace(/\/$/, "");

  if (relativeOrAbsoluteUrl.startsWith("http://") || relativeOrAbsoluteUrl.startsWith("https://")) {
    if (envPublicUrl && (relativeOrAbsoluteUrl.includes("localhost") || relativeOrAbsoluteUrl.includes("127.0.0.1"))) {
      try {
        const parsed = new URL(relativeOrAbsoluteUrl);
        return `${envPublicUrl}${parsed.pathname}${parsed.search}`;
      } catch {}
    }
    return relativeOrAbsoluteUrl;
  }

  const forwardedProto = req?.headers?.["x-forwarded-proto"];
  const forwardedHost = req?.headers?.["x-forwarded-host"];
  const headerHost = (typeof forwardedHost === "string" ? forwardedHost.split(",")[0].trim() : "") || req?.get?.("host") || "";
  const isLocalHost = headerHost.includes("localhost") || headerHost.includes("127.0.0.1") || !headerHost;

  if (!isLocalHost) {
    const proto = typeof forwardedProto === "string" ? forwardedProto.split(",")[0].trim() : (req?.protocol || "https");
    return `${proto}://${headerHost}${cleanPath}`;
  }

  if (envPublicUrl) {
    return `${envPublicUrl}${cleanPath}`;
  }

  return `https://${headerHost || "localhost:3000"}${cleanPath}`;
}

export async function prepareInstagramImage(params: {
  file?: { buffer?: Buffer; path?: string; originalname?: string; mimetype?: string };
  imageUrl?: string;
  req: any;
}): Promise<PreparedInstagramImage> {
  const { file, imageUrl, req } = params;
  const storeId: string = req?.storeId || "shared";

  let inputBuffer: Buffer;
  let tempFilePathToCleanup: string | null = null;

  if (file) {
    if (file.buffer && file.buffer.length > 0) {
      inputBuffer = Buffer.isBuffer(file.buffer) ? file.buffer : Buffer.from(file.buffer);
    } else if (file.path) {
      tempFilePathToCleanup = file.path;
      inputBuffer = await fs.promises.readFile(file.path);
    } else {
      throw new Error("Uploaded file buffer is empty.");
    }
  } else if (imageUrl) {
    const trimmedUrl = imageUrl.trim();
    if (trimmedUrl.includes("/api/uploads/")) {
      const found = await readUploadedObject(trimmedUrl, storeId);
      if (found) {
        inputBuffer = found.body;
      } else {
        inputBuffer = await downloadRemoteImage(trimmedUrl);
      }
    } else {
      inputBuffer = await downloadRemoteImage(trimmedUrl);
    }
  } else {
    throw new Error("No image file or URL provided for Instagram post.");
  }

  if (!inputBuffer || inputBuffer.length === 0) {
    throw new Error("Empty image data received.");
  }

  const outFilename = `ig_optimized_${Date.now()}_${randomUUID().slice(0, 8)}.jpg`;

  let processed: Awaited<ReturnType<typeof normalizeImageForInstagram>>;
  try {
    processed = await normalizeImageForInstagram(inputBuffer);
  } catch (err) {
    // If Worker-mode receives non-JPEG and store has Cloudinary configured, convert via Cloudinary delivery URL
    const cloudCfg = await getCloudinaryConfig(storeId).catch(() => ({ isConfigured: false, cloudName: "", apiKey: "", apiSecret: "" }));
    if (cloudCfg.isConfigured) {
      const cloudRes = await uploadToCloudinary(
        { buffer: inputBuffer, filename: file?.originalname || outFilename, mimeType: file?.mimetype || "image/png" },
        storeId,
        `tenants/${storeId}/instagram`
      );
      const jpegUrl = String(cloudRes.url || "").replace("/upload/", "/upload/f_jpg,q_92,c_pad,b_white,w_1080/");
      return {
        publicUrl: jpegUrl,
        localPath: "",
        filename: outFilename,
        mimeType: "image/jpeg",
        width: cloudRes.width || 1080,
        height: cloudRes.height || 1080,
        size: cloudRes.bytes || inputBuffer.length,
        originalFormat: cloudRes.format || "unknown",
        adjustedAspectRatio: true,
      };
    }
    throw err;
  }

  const saved = await saveUploadedObject({
    relativeKey: outFilename,
    data: processed.buffer,
    contentType: "image/jpeg",
  });

  if (tempFilePathToCleanup && tempFilePathToCleanup !== saved.localPath) {
    fs.promises.unlink(tempFilePathToCleanup).catch(() => {});
  }

  try {
    await db.insert(mediaItemsTable).values({
      id: randomUUID(),
      storeId,
      filename: outFilename,
      url: saved.url,
      mimeType: "image/jpeg",
      size: processed.buffer.length,
      createdAt: new Date(),
    });
  } catch (err) {
    logger.warn({ err }, "Could not record optimized Instagram media item in DB");
  }

  const publicUrl = resolveInstagramPublicUrl(req, saved.url);

  return {
    publicUrl,
    localPath: saved.localPath || "",
    filename: outFilename,
    mimeType: "image/jpeg",
    width: processed.width,
    height: processed.height,
    size: processed.buffer.length,
    originalFormat: processed.originalFormat,
    adjustedAspectRatio: processed.adjustedAspectRatio,
  };
}

async function downloadRemoteImage(url: string): Promise<Buffer> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "LuxeBoutique-InstagramSync/1.0",
        "Accept": "image/jpeg,image/png,image/webp,image/avif,image/*,*/*;q=0.8",
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`Failed to download image from URL (${res.status} ${res.statusText})`);
    }

    const arrayBuf = await res.arrayBuffer();
    return Buffer.from(arrayBuf);
  } finally {
    clearTimeout(timeoutId);
  }
}
