import staticFiles from "@fastify/static";
import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env";

function localStorageRoot(): string {
  return path.isAbsolute(env.STORAGE_LOCAL_DIR)
    ? env.STORAGE_LOCAL_DIR
    : path.resolve(process.cwd(), env.STORAGE_LOCAL_DIR);
}

function storagePrefix(): string {
  const url = new URL(env.STORAGE_PUBLIC_BASE_URL);
  const pathname = url.pathname.endsWith("/") ? url.pathname : `${url.pathname}/`;
  return pathname === "/" ? "/uploads/" : pathname;
}

const staticFilesPlugin: FastifyPluginAsync = async (fastify) => {
  if (env.STORAGE_PROVIDER !== "local") {
    return;
  }

  await fs.mkdir(localStorageRoot(), { recursive: true });

  await fastify.register(staticFiles, {
    root: localStorageRoot(),
    prefix: storagePrefix(),
    decorateReply: false,
    dotfiles: "deny",
    index: false
  });
};

export default fp(staticFilesPlugin, {
  name: "static-files-plugin"
});
