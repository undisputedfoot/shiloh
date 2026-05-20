import { describe, expect, it } from "vitest";
import { backupFileName, pgDumpConnectionArgs, resolvePgDumpPath } from "../src/jobs/backup-database";

describe("database backup helpers", () => {
  it("builds deterministic backup filenames", () => {
    expect(backupFileName(new Date("2026-05-12T16:05:04.000Z"))).toMatch(/^shiloh-20260512-\d{6}\.dump$/);
  });

  it("keeps database passwords out of pg_dump arguments", () => {
    const connection = pgDumpConnectionArgs("postgresql://shiloh:secret-pass@localhost:5432/shiloh_db?schema=public");

    expect(connection.password).toBe("secret-pass");
    expect(connection.args.join(" ")).not.toContain("secret-pass");
    expect(connection.args).toContain("--host");
    expect(connection.args).toContain("localhost");
    expect(connection.args).toContain("--dbname");
    expect(connection.args).toContain("shiloh_db");
  });

  it("prefers an explicitly configured pg_dump path", () => {
    expect(resolvePgDumpPath("C:\\PostgreSQL\\bin\\pg_dump.exe")).toBe("C:\\PostgreSQL\\bin\\pg_dump.exe");
  });
});
