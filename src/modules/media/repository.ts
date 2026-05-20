import { type MediaFile, type MediaKind, type Prisma, type PrismaClient } from "@prisma/client";
import { toSkipTake } from "../../common/http/pagination";
import type { CreateMediaRecordInput, MediaListQuery } from "./types";

function whereFromQuery(query: MediaListQuery): Prisma.MediaFileWhereInput {
  return {
    deletedAt: null,
    ...(query.kind ? { kind: query.kind } : {}),
    ...(query.search
      ? {
          OR: [
            { originalName: { contains: query.search, mode: "insensitive" } },
            { altText: { contains: query.search, mode: "insensitive" } },
            { mimeType: { contains: query.search, mode: "insensitive" } }
          ]
        }
      : {})
  };
}

export class MediaRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  public async list(query: MediaListQuery): Promise<{ items: MediaFile[]; total: number }> {
    const where = whereFromQuery(query);
    const { skip, take } = toSkipTake(query);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.mediaFile.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.mediaFile.count({ where })
    ]);
    return { items, total };
  }

  public async findById(id: string): Promise<MediaFile | null> {
    return this.prisma.mediaFile.findFirst({ where: { id, deletedAt: null } });
  }

  public async create(input: CreateMediaRecordInput): Promise<MediaFile> {
    const data: Prisma.MediaFileUncheckedCreateInput = {
      kind: input.kind,
      storageProvider: input.storageProvider,
      storageKey: input.storageKey,
      publicUrl: input.publicUrl,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      checksumSha256: input.checksumSha256,
      uploadedById: input.uploadedById
    };
    if (input.originalName !== undefined) data.originalName = input.originalName;
    if (input.thumbnailStorageKey !== undefined) data.thumbnailStorageKey = input.thumbnailStorageKey;
    if (input.thumbnailUrl !== undefined) data.thumbnailUrl = input.thumbnailUrl;
    if (input.width !== undefined) data.width = input.width;
    if (input.height !== undefined) data.height = input.height;
    if (input.durationSeconds !== undefined) data.durationSeconds = input.durationSeconds;
    if (input.altText !== undefined) data.altText = input.altText;

    return this.prisma.mediaFile.create({ data });
  }

  public async softDelete(id: string): Promise<MediaFile> {
    return this.prisma.mediaFile.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  public async hasReferences(id: string, kind: MediaKind): Promise<boolean> {
    if (kind === "IMAGE") {
      const [events, sermonThumbs, leaders] = await this.prisma.$transaction([
        this.prisma.event.count({ where: { imageId: id, deletedAt: null } }),
        this.prisma.sermon.count({ where: { thumbnailId: id, deletedAt: null } }),
        this.prisma.leader.count({ where: { photoId: id, deletedAt: null } })
      ]);
      return events + sermonThumbs + leaders > 0;
    }

    if (kind === "AUDIO") {
      const sermonAudios = await this.prisma.sermon.count({ where: { audioMediaId: id, deletedAt: null } });
      return sermonAudios > 0;
    }

    return false;
  }
}
