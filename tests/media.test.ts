import { describe, expect, it } from "vitest";
import { ApplicationError } from "../src/common/errors/application-error";
import { assertUploadSize, detectUpload } from "../src/modules/media/file-detection";
import { assertFileScanClean } from "../src/modules/media/scanner";

describe("media file detection", () => {
  it("detects supported image uploads from file bytes", () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xdb, 0x00]);
    const detected = detectUpload(jpeg, "worship.jpg");

    expect(detected.kind).toBe("IMAGE");
    expect(detected.mimeType).toBe("image/jpeg");
    expect(detected.extension).toBe(".jpg");
  });

  it("detects supported PDF uploads from file bytes", () => {
    const pdf = Buffer.from("%PDF-1.7\n", "ascii");
    const detected = detectUpload(pdf, "bulletin.pdf");

    expect(detected.kind).toBe("DOCUMENT");
    expect(detected.mimeType).toBe("application/pdf");
  });

  it("rejects unsupported uploads", () => {
    expect(() => detectUpload(Buffer.from("plain text"), "notes.txt")).toThrowError(ApplicationError);
  });

  it("enforces per-kind size limits", () => {
    const pdf = Buffer.from("%PDF-1.7\n", "ascii");
    const detected = detectUpload(pdf, "bulletin.pdf");

    expect(() => assertUploadSize(Buffer.alloc(detected.maxBytes + 1), detected)).toThrowError("Uploaded file is too large");
  });
});

describe("media scanner", () => {
  it("rejects EICAR test signatures", async () => {
    await expect(
      assertFileScanClean(Buffer.from("X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*", "ascii"))
    ).rejects.toThrowError("Uploaded file failed security scanning");
  });
});
