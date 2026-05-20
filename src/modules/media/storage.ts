import fs from "node:fs/promises";
import path from "node:path";
import { ApplicationError } from "../../common/errors/application-error";
import { env } from "../../config/env";

export interface StoreObjectInput {
  key: string;
  buffer: Buffer;
  contentType: string;
}

export interface StoredObject {
  storageProvider: string;
  storageKey: string;
  publicUrl: string;
}

export interface StorageProvider {
  store(input: StoreObjectInput): Promise<StoredObject>;
}

function localRoot(): string {
  return path.isAbsolute(env.STORAGE_LOCAL_DIR)
    ? env.STORAGE_LOCAL_DIR
    : path.resolve(process.cwd(), env.STORAGE_LOCAL_DIR);
}

function publicUrlForKey(key: string): string {
  return `${env.STORAGE_PUBLIC_BASE_URL.replace(/\/+$/, "")}/${key.replace(/^\/+/, "")}`;
}

export class LocalStorageProvider implements StorageProvider {
  public async store(input: StoreObjectInput): Promise<StoredObject> {
    const normalizedKey = input.key.replace(/\\/g, "/").replace(/^\/+/, "");
    const targetPath = path.resolve(localRoot(), normalizedKey);
    const rootPath = path.resolve(localRoot());

    if (!targetPath.startsWith(rootPath)) {
      throw new ApplicationError("Invalid storage key", "INVALID_STORAGE_KEY", 400);
    }

    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, input.buffer);

    return {
      storageProvider: "local",
      storageKey: normalizedKey,
      publicUrl: publicUrlForKey(normalizedKey)
    };
  }
}

export class UnsupportedCloudStorageProvider implements StorageProvider {
  public constructor(private readonly providerName: string) {}

  public async store(): Promise<StoredObject> {
    throw new ApplicationError(
      `${this.providerName} storage is configured but not implemented in this deployment`,
      "STORAGE_PROVIDER_NOT_CONFIGURED",
      500
    );
  }
}

export function buildStorageProvider(): StorageProvider {
  if (env.STORAGE_PROVIDER === "local") {
    return new LocalStorageProvider();
  }

  return new UnsupportedCloudStorageProvider(env.STORAGE_PROVIDER);
}
