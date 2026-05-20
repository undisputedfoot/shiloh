import { MediaKind } from "@prisma/client";
import path from "node:path";
import { ApplicationError } from "../../common/errors/application-error";
import { env } from "../../config/env";

export interface DetectedUpload {
  kind: MediaKind;
  mimeType: string;
  extension: string;
  maxBytes: number;
}

function startsWith(buffer: Buffer, signature: readonly number[]): boolean {
  if (buffer.length < signature.length) {
    return false;
  }

  return signature.every((byte, index) => buffer[index] === byte);
}

function ascii(buffer: Buffer, start: number, end: number): string {
  return buffer.subarray(start, end).toString("ascii");
}

function isMp3(buffer: Buffer): boolean {
  const secondByte = buffer[1];
  return startsWith(buffer, [0x49, 0x44, 0x33]) || (buffer.length > 1 && buffer[0] === 0xff && secondByte !== undefined && (secondByte & 0xe0) === 0xe0);
}

function isMp4AudioContainer(buffer: Buffer): boolean {
  if (buffer.length < 12 || ascii(buffer, 4, 8) !== "ftyp") {
    return false;
  }

  const brandText = ascii(buffer, 8, Math.min(buffer.length, 32));
  return ["M4A", "mp42", "isom", "iso2"].some((brand) => brandText.includes(brand));
}

function mbToBytes(value: number): number {
  return value * 1024 * 1024;
}

export function detectUpload(buffer: Buffer, filename: string): DetectedUpload {
  if (buffer.length === 0) {
    throw new ApplicationError("Uploaded file is empty", "UPLOAD_EMPTY", 400);
  }

  const extension = path.extname(filename).toLowerCase();

  if (startsWith(buffer, [0xff, 0xd8, 0xff])) {
    return { kind: MediaKind.IMAGE, mimeType: "image/jpeg", extension: ".jpg", maxBytes: mbToBytes(env.UPLOAD_MAX_IMAGE_MB) };
  }

  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { kind: MediaKind.IMAGE, mimeType: "image/png", extension: ".png", maxBytes: mbToBytes(env.UPLOAD_MAX_IMAGE_MB) };
  }

  if (buffer.length >= 12 && ascii(buffer, 0, 4) === "RIFF" && ascii(buffer, 8, 12) === "WEBP") {
    return { kind: MediaKind.IMAGE, mimeType: "image/webp", extension: ".webp", maxBytes: mbToBytes(env.UPLOAD_MAX_IMAGE_MB) };
  }

  if (startsWith(buffer, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
    return { kind: MediaKind.DOCUMENT, mimeType: "application/pdf", extension: ".pdf", maxBytes: mbToBytes(env.UPLOAD_MAX_DOCUMENT_MB) };
  }

  if (isMp3(buffer)) {
    return { kind: MediaKind.AUDIO, mimeType: "audio/mpeg", extension: ".mp3", maxBytes: mbToBytes(env.UPLOAD_MAX_AUDIO_MB) };
  }

  if (extension === ".m4a" && isMp4AudioContainer(buffer)) {
    return { kind: MediaKind.AUDIO, mimeType: "audio/mp4", extension: ".m4a", maxBytes: mbToBytes(env.UPLOAD_MAX_AUDIO_MB) };
  }

  throw new ApplicationError("Unsupported file type", "UNSUPPORTED_MEDIA_TYPE", 400, {
    file: "Supported upload types are JPG, PNG, WebP, PDF, MP3, and M4A"
  });
}

export function assertUploadSize(buffer: Buffer, detected: DetectedUpload): void {
  if (buffer.length > detected.maxBytes) {
    throw new ApplicationError("Uploaded file is too large", "UPLOAD_TOO_LARGE", 413);
  }
}

export function sanitizeOriginalName(filename: string): string {
  const baseName = path.basename(filename).replace(/[^\w.\- ]+/g, "").trim();
  return baseName.length > 0 ? baseName.slice(0, 180) : "upload";
}
