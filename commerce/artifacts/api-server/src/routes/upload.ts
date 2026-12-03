import { Router, type Response } from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { db, mediaItemsTable } from "@workspace/db";
import { requireAdmin } from "../middleware/requireAdmin";
import { logger } from "../lib/logger";
import { getCloudinaryConfig, uploadToCloudinary } from "../services/cloudinary";
import { type TenantRequest } from "../middleware/tenantContext";
import { getUploadsDir, saveUploadedObject } from "../lib/objectStorage";
import { SAFE_RASTER_MIMES, validateRasterImageBuffer } from "../lib/uploadSecurity";

const router = Router();

export const uploadsDir = getUploadsDir();

const fileFilter = (
  _req: any,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const mime = (file.mimetype || "").toLowerCase();
  const ext = path.extname(file.originalname || "").toLowerCase();
  if (mime === "image/svg+xml" || mime.includes("svg") || ext === ".svg" || ext === ".svgz") {
    return cb(new Error("SVG uploads are prohibited for security reasons."));
  }
  if (SAFE_RASTER_MIMES.has(mime)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${file.mimetype}. Allowed types: JPG, PNG, WEBP, GIF, AVIF.`));
  }
};

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB max
    files: 10,
  },
});

const handleUpload = async (req: TenantRequest, res: Response) => {
  const storeId = req.storeId!;
  try {
    const files: Express.Multer.File[] = [];
    if (Array.isArray(req.files)) {
      files.push(...req.files);
    } else if (req.files && typeof req.files === "object") {
      Object.values(req.files).forEach((arr) => {
        if (Array.isArray(arr)) files.push(...arr);
      });
    }
    if (req.file) {
      files.push(req.file);
    }

    if (files.length === 0) {
      return res.status(400).json({ error: "No image file provided for upload." });
    }

    const cloudinaryCfg = await getCloudinaryConfig(storeId).catch(() => ({
      isConfigured: false,
      cloudName: "",
      apiKey: "",
      apiSecret: "",
    }));
    const savedRecords = [];
    const urls: string[] = [];

    const safeStoreSegment = storeId.replace(/[^a-zA-Z0-9_-]/g, "_");
    const cloudinaryFolder = `tenants/${storeId}/uploads`;

    for (const file of files) {
      const fileBuffer = file.buffer && file.buffer.length > 0
        ? file.buffer
        : file.path
          ? await fs.promises.readFile(file.path)
          : Buffer.alloc(0);

      const validation = validateRasterImageBuffer(fileBuffer, file.mimetype, file.originalname);
      if (!validation.valid || !validation.detectedMime || !validation.extension) {
        return res.status(400).json({
          error: validation.reason || "Invalid or unsafe image file.",
          code: "INVALID_IMAGE_UPLOAD",
        });
      }

      const ext = validation.extension;
      const verifiedMime = validation.detectedMime;
      const cleanName = path.basename(file.originalname || "img", path.extname(file.originalname || "")).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40);
      const uniqueName = `${cleanName || "img"}-${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
      const relativeKey = `${safeStoreSegment}/${uniqueName}`;

      let fileUrl = `/api/uploads/${relativeKey}`;
      let publicId: string = randomUUID();
      let format = ext.replace(".", "") || "jpg";
      let width: number | null = null;
      let height: number | null = null;
      let uploadedToCloud = false;

      if (cloudinaryCfg.isConfigured && cloudinaryCfg.cloudName && cloudinaryCfg.cloudName !== "undefined") {
        try {
          const cloudRes = await uploadToCloudinary(
            { buffer: fileBuffer, filename: uniqueName, mimeType: verifiedMime },
            storeId,
            cloudinaryFolder
          );
          if (cloudRes.url && !cloudRes.url.includes("/undefined/")) {
            fileUrl = cloudRes.url;
            publicId = cloudRes.publicId;
            format = cloudRes.format || format;
            width = cloudRes.width || null;
            height = cloudRes.height || null;
            uploadedToCloud = true;
          } else {
            logger.warn("Cloudinary returned a malformed URL with 'undefined'; saving to R2/local storage fallback");
          }
        } catch (cErr: any) {
          logger.warn({ err: cErr }, "Cloudinary upload failed, falling back to R2/local storage");
        }
      }

      if (!uploadedToCloud) {
        const stored = await saveUploadedObject({
          relativeKey,
          data: fileBuffer,
          contentType: verifiedMime,
        });
        fileUrl = stored.url;
      }

      const id = randomUUID();
      urls.push(fileUrl);

      const record = {
        id,
        storeId,
        filename: file.originalname || uniqueName,
        url: fileUrl,
        mimeType: verifiedMime,
        size: file.size || fileBuffer.length,
        createdAt: new Date(),
      };

      try {
        await db.insert(mediaItemsTable).values(record);
      } catch (dbErr) {
        logger.warn({ err: dbErr }, "Failed to record uploaded media in database");
      }

      savedRecords.push({
        id,
        publicId,
        url: fileUrl,
        secureUrl: fileUrl,
        originalName: file.originalname || uniqueName,
        format,
        width,
        height,
        bytes: record.size,
        folder: uploadedToCloud ? cloudinaryFolder : `uploads/${safeStoreSegment}`,
        createdAt: new Date(record.createdAt).toISOString(),
      });
    }

    return res.json({
      ok: true,
      url: urls[0],
      urls,
      files: savedRecords.map((r) => ({
        id: r.id,
        url: r.url,
        filename: r.originalName,
        size: r.bytes,
        mimeType: files.find((f) => r.originalName === f.originalname)?.mimetype || "image/jpeg",
      })),
      assets: savedRecords,
    });
  } catch (err: any) {
    logger.error({ err }, "Image upload processing failed");
    return res.status(500).json({ error: err.message || "Failed to process image upload." });
  }
};

// Accept multiple field variations for broad compatibility
const uploadFields = upload.fields([
  { name: "files", maxCount: 10 },
  { name: "file", maxCount: 1 },
  { name: "image", maxCount: 1 },
  { name: "images", maxCount: 10 },
]);

router.post("/upload", requireAdmin, uploadFields, handleUpload as any);
router.post("/media/upload", requireAdmin, uploadFields, handleUpload as any);

export default router;
