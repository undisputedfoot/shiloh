import "dotenv/config";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env";

export interface PgDumpConnection {
  args: string[];
  password?: string | undefined;
}

export interface BackupResult {
  filePath: string;
  prunedFiles: number;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function backupFileName(date = new Date()): string {
  const stamp = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    "-",
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds())
  ].join("");

  return `shiloh-${stamp}.dump`;
}

export function pgDumpConnectionArgs(databaseUrl: string): PgDumpConnection {
  const parsed = new URL(databaseUrl);
  const database = parsed.pathname.replace(/^\/+/, "");

  if (!database) {
    throw new Error("DATABASE_URL must include a database name");
  }

  const args = [
    "--host",
    parsed.hostname,
    "--port",
    parsed.port || "5432",
    "--username",
    decodeURIComponent(parsed.username),
    "--dbname",
    database,
    "--format",
    "custom",
    "--no-owner"
  ];

  return {
    args,
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined
  };
}

export function resolvePgDumpPath(configuredPath?: string | undefined): string {
  if (configuredPath?.trim()) {
    return configuredPath.trim();
  }

  const windowsCandidate = "C:\\Program Files\\PostgreSQL\\18\\bin\\pg_dump.exe";
  if (process.platform === "win32" && existsSync(windowsCandidate)) {
    return windowsCandidate;
  }

  return "pg_dump";
}

async function pruneOldBackups(backupDir: string, retentionDays: number, now = new Date()): Promise<number> {
  let pruned = 0;
  const cutoffMs = now.getTime() - retentionDays * 24 * 60 * 60 * 1000;
  const entries = await readdir(backupDir, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".dump")) {
      continue;
    }

    const filePath = path.join(backupDir, entry.name);
    const info = await stat(filePath);
    if (info.mtime.getTime() < cutoffMs) {
      await unlink(filePath);
      pruned += 1;
    }
  }

  return pruned;
}

export async function backupDatabase(): Promise<BackupResult> {
  const backupDir = path.resolve(process.cwd(), env.BACKUP_DIR);
  await mkdir(backupDir, { recursive: true });

  const filePath = path.join(backupDir, backupFileName());
  const connection = pgDumpConnectionArgs(env.DATABASE_URL);
  const pgDumpPath = resolvePgDumpPath(env.PG_DUMP_PATH);
  const args = [...connection.args, "--file", filePath];

  await new Promise<void>((resolve, reject) => {
    const child = spawn(pgDumpPath, args, {
      env: {
        ...process.env,
        ...(connection.password ? { PGPASSWORD: connection.password } : {})
      },
      stdio: ["ignore", "inherit", "pipe"]
    });

    let stderr = "";
    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`pg_dump failed with exit code ${code ?? "unknown"}: ${stderr.trim()}`));
    });
  });

  return {
    filePath,
    prunedFiles: await pruneOldBackups(backupDir, env.BACKUP_RETENTION_DAYS)
  };
}

async function main(): Promise<void> {
  const result = await backupDatabase();
  console.info(
    JSON.stringify({
      job: "backup-database",
      filePath: result.filePath,
      prunedFiles: result.prunedFiles
    })
  );
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
