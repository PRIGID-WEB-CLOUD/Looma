export interface ProcessedImageResult {
  buffer: Buffer;
  width: number;
  height: number;
  originalFormat: string;
  adjustedAspectRatio: boolean;
  mimeType: "image/jpeg";
}

export function inspectImageDimensions(buf: Buffer): {
  format: string;
  width: number;
  height: number;
} {
  // PNG signature
  if (
    buf.length >= 24 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return {
      format: "png",
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    };
  }

  // GIF signature
  if (buf.length >= 10 && (buf.subarray(0, 6).toString("ascii") === "GIF89a" || buf.subarray(0, 6).toString("ascii") === "GIF87a")) {
    return {
      format: "gif",
      width: buf.readUInt16LE(6),
      height: buf.readUInt16LE(8),
    };
  }

  // JPEG signature + SOF0/SOF2 scan
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset + 8 < buf.length) {
      if (buf[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = buf[offset + 1];
      if (marker === 0xd9 || marker === 0xda) break;
      if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2;
        continue;
      }
      const segLen = buf.readUInt16BE(offset + 2);
      if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7)) {
        return {
          format: "jpeg",
          height: buf.readUInt16BE(offset + 5),
          width: buf.readUInt16BE(offset + 7),
        };
      }
      if (segLen < 2) break;
      offset += 2 + segLen;
    }
    return { format: "jpeg", width: 1080, height: 1080 };
  }

  // WEBP VP8/VP8L/VP8X
  if (buf.length >= 30 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    const chunk = buf.subarray(12, 16).toString("ascii");
    if (chunk === "VP8X") {
      const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
      const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
      return { format: "webp", width, height };
    }
    return { format: "webp", width: 1080, height: 1080 };
  }

  throw new Error("Unsupported or unrecognized image format. Please upload a valid JPEG, PNG, WEBP, or GIF image.");
}

export async function normalizeImageForInstagram(
  inputBuffer: Buffer
): Promise<ProcessedImageResult> {
  const info = inspectImageDimensions(inputBuffer);
  if (info.format !== "jpeg") {
    throw new Error(
      `Instagram direct publishing from Cloudflare Workers requires a JPEG image (or configured Cloudinary auto-transform). Received ${info.format.toUpperCase()}.`
    );
  }
  return {
    buffer: inputBuffer,
    width: info.width,
    height: info.height,
    originalFormat: info.format,
    adjustedAspectRatio: false,
    mimeType: "image/jpeg",
  };
}
