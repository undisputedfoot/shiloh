import { describe, expect, it } from "vitest";
import { safeEqualHash, sha256 } from "../src/utils/crypto";
import { hashPassword, verifyPassword } from "../src/utils/password";

describe("security utilities", () => {
  it("hashes session tokens deterministically without storing raw tokens", () => {
    const hash = sha256("session-token");

    expect(hash).toHaveLength(64);
    expect(hash).not.toBe("session-token");
    expect(safeEqualHash(hash, sha256("session-token"))).toBe(true);
    expect(safeEqualHash(hash, sha256("different-token"))).toBe(false);
  });

  it("hashes and verifies passwords", async () => {
    const passwordHash = await hashPassword("StrongPassword123!");

    expect(passwordHash).not.toBe("StrongPassword123!");
    await expect(verifyPassword("StrongPassword123!", passwordHash)).resolves.toBe(true);
    await expect(verifyPassword("WrongPassword123!", passwordHash)).resolves.toBe(false);
  });
});
