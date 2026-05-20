import sharp from "sharp";

export interface ProcessedImage {
  buffer: Buffer;
  thumbnailBuffer: Buffer;
  mimeType: "image/webp";
  extension: ".webp";
  width: number;
  height: number;
}

export async function processImage(buffer: Buffer): Promise<ProcessedImage> {
  const image = sharp(buffer, { failOn: "warning" }).rotate();
  const optimized = await image
    .clone()
    .resize({
      width: 1920,
      height: 1920,
      fit: "inside",
      withoutEnlargement: true
    })
    .webp({ quality: 82, effort: 4 })
    .toBuffer({ resolveWithObject: true });

  const thumbnailBuffer = await sharp(optimized.data)
    .resize({
      width: 480,
      height: 480,
      fit: "inside",
      withoutEnlargement: true
    })
    .webp({ quality: 74, effort: 4 })
    .toBuffer();

  return {
    buffer: optimized.data,
    thumbnailBuffer,
    mimeType: "image/webp",
    extension: ".webp",
    width: optimized.info.width,
    height: optimized.info.height
  };
}
