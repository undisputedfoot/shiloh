import type { FastifyPluginAsync, FastifyReply } from "fastify";
import fp from "fastify-plugin";
import fs from "node:fs/promises";
import path from "node:path";

const projectRoot = process.cwd();

async function sendHtml(reply: FastifyReply, fileName: string): Promise<void> {
  const filePath = path.resolve(projectRoot, fileName);

  if (!filePath.startsWith(projectRoot)) {
    await reply.code(404).send();
    return;
  }

  try {
    const html = await fs.readFile(filePath, "utf8");
    reply.header("cache-control", "no-store");
    await reply.type("text/html; charset=utf-8").send(html);
  } catch {
    await reply.code(404).send();
  }
}

const frontendPagesPlugin: FastifyPluginAsync = async (fastify) => {
  fastify.get("/website", async (_request, reply) => {
    await sendHtml(reply, "shiloh-holiness.html");
  });

  fastify.get("/shiloh-holiness.html", async (_request, reply) => {
    await sendHtml(reply, "shiloh-holiness.html");
  });

  fastify.get("/admin", async (_request, reply) => {
    await sendHtml(reply, "shiloh-admin.html");
  });

  fastify.get("/shiloh-admin.html", async (_request, reply) => {
    await sendHtml(reply, "shiloh-admin.html");
  });
};

export default fp(frontendPagesPlugin, {
  name: "frontend-pages-plugin"
});
