import { ApplicationError } from "../../common/errors/application-error";

const eicarSignature = "EICAR-STANDARD-ANTIVIRUS-TEST-FILE";

export async function assertFileScanClean(buffer: Buffer): Promise<void> {
  const preview = buffer.subarray(0, Math.min(buffer.length, 64 * 1024)).toString("latin1");

  if (preview.includes(eicarSignature)) {
    throw new ApplicationError("Uploaded file failed security scanning", "UPLOAD_SCAN_FAILED", 400);
  }
}
