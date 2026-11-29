import sharp from "sharp";

export interface ProcessedImageResult {
  buffer: Buffer;
  width: number;
  height: number;
  originalFormat: string;
  adjustedAspectRatio: boolean;
  mimeType: "image/jpeg";
}

export async function normalizeImageForInstagram(
  inputBuffer: Buffer
): Promise<ProcessedImageResult> {
  let pipeline = sharp(inputBuffer, { failOn: "none" });
  pipeline = pipeline.rotate();

  const metadata = await pipeline.metadata();
  if (!metadata.width || !metadata.height) {
    throw new Error("Unable to read image dimensions. Please provide a valid image file.");
  }

  const originalFormat = metadata.format || "unknown";

  if (metadata.hasAlpha) {
    pipeline = pipeline.flatten({ background: "#ffffff" });
  }

  let currentWidth = metadata.width;
  let currentHeight = metadata.height;
  const ratio = currentWidth / currentHeight;
  let adjustedAspectRatio = false;

  const MIN_RATIO = 0.80;
  const MAX_RATIO = 1.91;

  if (ratio < MIN_RATIO) {
    const targetWidth = Math.ceil(currentHeight * MIN_RATIO);
    pipeline = pipeline.resize({
      width: targetWidth,
      height: currentHeight,
      fit: "contain",
      background: "#ffffff",
    });
    currentWidth = targetWidth;
    adjustedAspectRatio = true;
  } else if (ratio > MAX_RATIO) {
    const targetHeight = Math.ceil(currentWidth / MAX_RATIO);
    pipeline = pipeline.resize({
      width: currentWidth,
      height: targetHeight,
      fit: "contain",
      background: "#ffffff",
    });
    currentHeight = targetHeight;
    adjustedAspectRatio = true;
  }

  if (currentWidth > 1440) {
    pipeline = pipeline.resize({
      width: 1080,
      fit: "inside",
      withoutEnlargement: true,
    });
  } else if (currentWidth < 320) {
    pipeline = pipeline.resize({
      width: 320,
      fit: "inside",
    });
  }

  const finalJpegBuffer = await pipeline
    .toColorspace("srgb")
    .jpeg({
      quality: 92,
      progressive: false,
      chromaSubsampling: "4:2:0",
      force: true,
    })
    .toBuffer();

  const finalMeta = await sharp(finalJpegBuffer).metadata();

  return {
    buffer: finalJpegBuffer,
    width: finalMeta.width || currentWidth,
    height: finalMeta.height || currentHeight,
    originalFormat,
    adjustedAspectRatio,
    mimeType: "image/jpeg",
  };
}
