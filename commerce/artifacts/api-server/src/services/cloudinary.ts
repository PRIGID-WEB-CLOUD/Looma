import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { db, appSettingsTable } from "@workspace/db";
import { decryptCredential, isEncryptedCredential } from "./credentialVault";
import { eq } from "drizzle-orm";

export async function getCloudinaryConfig(storeId: string) {
  const rows = await db.select().from(appSettingsTable).where(eq(appSettingsTable.storeId, storeId));
  const settings = Object.fromEntries(rows.map((row) => [row.key, row.value]));

  const cloudName = (settings.cloudinary_cloud_name || process.env.CLOUDINARY_CLOUD_NAME || "").trim();
  const apiKey = (settings.cloudinary_api_key || process.env.CLOUDINARY_API_KEY || "").trim();
  let rawSecret = (settings.cloudinary_api_secret || process.env.CLOUDINARY_API_SECRET || "").trim();

  if (rawSecret && isEncryptedCredential(rawSecret)) {
    try {
      rawSecret = decryptCredential(rawSecret).trim();
    } catch {
      // ignore
    }
  }

  const isConfigured = Boolean(
    cloudName &&
      apiKey &&
      rawSecret &&
      cloudName !== "undefined" &&
      apiKey !== "undefined" &&
      rawSecret !== "undefined"
  );
  return { cloudName, apiKey, apiSecret: rawSecret, isConfigured };
}

export async function testCloudinaryConnection(storeId: string) {
  const config = await getCloudinaryConfig(storeId);
  if (!config.isConfigured) {
    throw new Error("Cloudinary credentials (cloud_name, api_key, api_secret) are not fully configured.");
  }

  const basicAuth = Buffer.from(`${config.apiKey}:${config.apiSecret}`).toString("base64");
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/ping`,
    {
      method: "GET",
      headers: { Authorization: `Basic ${basicAuth}` },
      signal: AbortSignal.timeout(10_000),
    }
  );
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const errMsg =
      (data?.error as { message?: string } | undefined)?.message ||
      `Cloudinary ping failed (HTTP ${res.status})`;
    throw new Error(errMsg);
  }
  return { ok: true, cloudName: config.cloudName, ping: data };
}

export type CloudinaryUploadInput =
  | string
  | {
      buffer: Buffer | Uint8Array;
      filename?: string;
      mimeType?: string;
    };

function buildCloudinarySignature(params: Record<string, string>, apiSecret: string): string {
  const sorted = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== "")
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return crypto.createHash("sha1").update(`${sorted}${apiSecret}`).digest("hex");
}

export async function uploadToCloudinary(
  fileInput: CloudinaryUploadInput,
  storeId: string,
  folder?: string
) {
  const targetFolder = folder || `tenants/${storeId}/uploads`;
  const config = await getCloudinaryConfig(storeId);
  if (!config.isConfigured) {
    throw new Error("Cloudinary credentials not configured.");
  }

  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = buildCloudinarySignature(
    { folder: targetFolder, timestamp },
    config.apiSecret
  );

  let fileBytes: Buffer;
  let filename = "upload.bin";
  let mimeType = "application/octet-stream";

  if (typeof fileInput === "string") {
    fileBytes = await fs.promises.readFile(fileInput);
    filename = path.basename(fileInput) || filename;
  } else {
    fileBytes = Buffer.isBuffer(fileInput.buffer)
      ? fileInput.buffer
      : Buffer.from(fileInput.buffer);
    filename = fileInput.filename || filename;
    mimeType = fileInput.mimeType || mimeType;
  }

  const form = new FormData();
  form.append(
    "file",
    new Blob([new Uint8Array(fileBytes)], { type: mimeType }),
    filename
  );
  form.append("api_key", config.apiKey);
  form.append("timestamp", timestamp);
  form.append("folder", targetFolder);
  form.append("signature", signature);

  const uploadRes = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/auto/upload`,
    {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(30_000),
    }
  );

  const payload = (await uploadRes.json().catch(() => ({}))) as Record<string, any>;
  if (!uploadRes.ok || payload.error) {
    throw new Error(
      payload?.error?.message || `Cloudinary upload failed (HTTP ${uploadRes.status}).`
    );
  }

  return {
    url: payload.secure_url || payload.url,
    publicId: payload.public_id,
    format: payload.format,
    width: payload.width,
    height: payload.height,
    bytes: payload.bytes,
  };
}
