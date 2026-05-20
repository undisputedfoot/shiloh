import multipart from "@fastify/multipart";
import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { env } from "../config/env";

function mbToBytes(value: number): number {
  return value * 1024 * 1024;
}

const maxUploadBytes = Math.max(env.UPLOAD_MAX_IMAGE_MB, env.UPLOAD_MAX_AUDIO_MB, env.UPLOAD_MAX_DOCUMENT_MB) * 1024 * 1024;

const multipartPlugin: FastifyPluginAsync = async (fastify) => {
  await fastify.register(multipart, {
    throwFileSizeLimit: true,
    limits: {
      files: 1,
      fields: 3,
      parts: 4,
      fileSize: maxUploadBytes,
      fieldSize: mbToBytes(1)
    }
  });
};

export default fp(multipartPlugin, {
  name: "multipart-plugin"
});
