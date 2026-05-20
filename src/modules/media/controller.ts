import type { MultipartFile, MultipartValue } from "@fastify/multipart";
import type { FastifyReply, FastifyRequest } from "fastify";
import { ok } from "../../common/http/api-response";
import { auditContextFromRequest } from "../../common/http/request-context";
import { uuidParamValidator } from "../../common/validators/params";
import { ApplicationError } from "../../common/errors/application-error";
import type { MediaService } from "./service";
import { mediaListQueryValidator, uploadMetadataValidator } from "./validators";

function fieldValue(part: MultipartValue): string | undefined {
  return typeof part.value === "string" ? part.value : undefined;
}

export class MediaController {
  public constructor(private readonly service: MediaService) {}

  public async list(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const query = mediaListQueryValidator.parse(request.query);
    const result = await this.service.list(query);
    await reply.send(ok(result.data, result.meta));
  }

  public async get(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    await reply.send(ok(await this.service.get(params.id)));
  }

  public async upload(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    if (!request.isMultipart()) {
      throw new ApplicationError("Expected multipart/form-data", "INVALID_MULTIPART_REQUEST", 400);
    }

    let filePart: MultipartFile | undefined;
    const fields: Record<string, string> = {};

    for await (const part of request.parts()) {
      if (part.type === "file") {
        if (filePart) {
          throw new ApplicationError("Only one file can be uploaded at a time", "TOO_MANY_FILES", 400);
        }
        filePart = part;
        continue;
      }

      const value = fieldValue(part);
      if (value !== undefined) {
        fields[part.fieldname] = value;
      }
    }

    if (!filePart) {
      throw new ApplicationError("Upload file is required", "UPLOAD_FILE_REQUIRED", 400);
    }

    const metadata = uploadMetadataValidator.parse(fields);
    const uploaded = await this.service.upload(
      {
        buffer: await filePart.toBuffer(),
        filename: filePart.filename,
        declaredMimeType: filePart.mimetype,
        altText: metadata.altText
      },
      auditContextFromRequest(request)
    );
    await reply.code(201).send(ok(uploaded));
  }

  public async delete(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const params = uuidParamValidator.parse(request.params);
    await this.service.delete(params.id, auditContextFromRequest(request));
    await reply.send(ok({ deleted: true }));
  }
}
