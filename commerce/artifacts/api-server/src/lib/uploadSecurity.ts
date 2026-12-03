import path from "node:path";

export interface RasterValidationResult {
  valid: boolean;
  detectedMime?: "image/png" | "image/jpeg" | "image/gif" | "image/webp" | "image/avif";
  extension?: ".png" | ".jpg" | ".gif" | ".webp" | ".avif";
  reason?: string;
}

export const SAFE_RASTER_MIMES = new Set<string>([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

/**
 * Validates that an uploaded image buffer is a genuine raster image
 * (PNG, JPEG, GIF, WebP, or AVIF) by inspecting magic bytes and explicitly
 * rejecting SVG / XML / HTML / script payloads (prevents Stored XSS).
 */
export function validateRasterImageBuffer(
  input: Uint8Array | Buffer,
  declaredMime?: string,
  filename?: string
): RasterValidationResult {
  const mime = (declaredMime || "").trim().toLowerCase();
  const ext = filename ? path.extname(filename).trim().toLowerCase() : "";

  if (mime === "image/svg+xml" || mime.includes("svg") || ext === ".svg" || ext === ".svgz") {
    return { valid: false, reason: "SVG uploads are prohibited for security reasons." };
  }

  if (mime && !SAFE_RASTER_MIMES.has(mime)) {
    return {
      valid: false,
      reason: `Unsupported file type: ${mime}. Allowed types: JPG, PNG, WEBP, GIF, AVIF.`,
    };
  }

  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);
  if (buf.length < 12) {
    return { valid: false, reason: "Image payload is empty or truncated." };
  }

  // Reject any XML / SVG / HTML markup masquerading as a raster image
  const headText = buf.subarray(0, Math.min(buf.length, 512)).toString("utf8").trimStart().toLowerCase();
  if (
    headText.startsWith("<svg") ||
    headText.startsWith("<?xml") ||
    headText.startsWith("<!doctype") ||
    headText.startsWith("<html") ||
    headText.startsWith("<script")
  ) {
    return { valid: false, reason: "Markup/SVG payloads are prohibited in image uploads." };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { valid: true, detectedMime: "image/png", extension: ".png" };
  }

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { valid: true, detectedMime: "image/jpeg", extension: ".jpg" };
  }

  // GIF: GIF87a or GIF89a
  const gifSig = buf.subarray(0, 6).toString("ascii");
  if (gifSig === "GIF87a" || gifSig === "GIF89a") {
    return { valid: true, detectedMime: "image/gif", extension: ".gif" };
  }

  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { valid: true, detectedMime: "image/webp", extension: ".webp" };
  }

  // AVIF: ISO BMFF ftyp box with avif / avis / mif1 brand
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buf.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis" || brand === "mif1") {
      return { valid: true, detectedMime: "image/avif", extension: ".avif" };
    }
  }

  return {
    valid: false,
    reason: "File signature does not match a valid PNG, JPEG, GIF, WebP, or AVIF image.",
  };
}

/**
 * Security response headers for serving user-uploaded objects.
 * Forces sandbox CSP + nosniff, and forces download (`attachment`) for any
 * non-safe MIME type (including legacy SVG files).
 */
export function buildSafeUploadResponseHeaders(contentType: string): Record<string, string> {
  const normalized = (contentType || "application/octet-stream").split(";")[0].trim().toLowerCase();
  const isSafeInline = SAFE_RASTER_MIMES.has(normalized) || normalized === "video/mp4" || normalized === "video/quicktime";

  const headers: Record<string, string> = {
    "Content-Type": isSafeInline ? normalized : "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "sandbox; default-src 'none'; style-src 'none'; script-src 'none'",
  };

  if (!isSafeInline) {
    headers["Content-Disposition"] = "attachment";
  }

  return headers;
}
