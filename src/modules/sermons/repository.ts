import { MediaKind, PublicationStatus, type Prisma, type PrismaClient } from "@prisma/client";
import { toSkipTake } from "../../common/http/pagination";
import type { CreateSermonInput, SermonListQuery, UpdateSermonInput } from "./types";

const sermonInclude = {
  category: { select: { id: true, name: true, slug: true } },
  audioMedia: true,
  thumbnail: true
} as const;
export type SermonRecord = Prisma.SermonGetPayload<{ include: typeof sermonInclude }>;

function whereFromQuery(query: SermonListQuery, publicOnly: boolean): Prisma.SermonWhereInput {
  return {
    deletedAt: null,
    ...(publicOnly ? { publicationStatus: PublicationStatus.PUBLISHED } : {}),
    ...(!publicOnly && query.publicationStatus ? { publicationStatus: query.publicationStatus } : {}),
    ...(query.category ? { category: { slug: query.category } } : {}),
    ...(query.search
      ? { OR: [{ title: { contains: query.search, mode: "insensitive" } }, { speaker: { contains: query.search, mode: "insensitive" } }, { description: { contains: query.search, mode: "insensitive" } }] }
      : {})
  };
}

export class SermonsRepository {
  public constructor(private readonly prisma: PrismaClient) {}
  public async list(query: SermonListQuery, publicOnly = false): Promise<{ items: SermonRecord[]; total: number }> {
    const where = whereFromQuery(query, publicOnly);
    const { skip, take } = toSkipTake(query);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.sermon.findMany({ where, include: sermonInclude, orderBy: [{ preachedAt: "desc" }, { createdAt: "desc" }], skip, take }),
      this.prisma.sermon.count({ where })
    ]);
    return { items, total };
  }
  public async findById(id: string): Promise<SermonRecord | null> {
    return this.prisma.sermon.findFirst({ where: { id, deletedAt: null }, include: sermonInclude });
  }
  public async create(input: CreateSermonInput, userId: string): Promise<SermonRecord> {
    const data: Prisma.SermonUncheckedCreateInput = {
      title: input.title,
      speaker: input.speaker,
      categoryId: input.categoryId,
      publicationStatus: input.publicationStatus ?? PublicationStatus.DRAFT,
      createdById: userId,
      updatedById: userId
    };
    if (input.preachedAt !== undefined) data.preachedAt = input.preachedAt;
    if (input.durationSeconds !== undefined) data.durationSeconds = input.durationSeconds;
    if (input.description !== undefined) data.description = input.description;
    if (input.videoUrl !== undefined) data.videoUrl = input.videoUrl;
    if (input.audioMediaId !== undefined) data.audioMediaId = input.audioMediaId;
    if (input.thumbnailId !== undefined) data.thumbnailId = input.thumbnailId;

    return this.prisma.sermon.create({
      data,
      include: sermonInclude
    });
  }
  public async update(id: string, input: UpdateSermonInput, userId: string): Promise<SermonRecord> {
    const data: Prisma.SermonUncheckedUpdateInput = { updatedById: userId };
    if (input.title !== undefined) data.title = input.title;
    if (input.speaker !== undefined) data.speaker = input.speaker;
    if (input.preachedAt !== undefined) data.preachedAt = input.preachedAt;
    if (input.durationSeconds !== undefined) data.durationSeconds = input.durationSeconds;
    if (input.categoryId !== undefined) data.categoryId = input.categoryId;
    if (input.description !== undefined) data.description = input.description;
    if (input.videoUrl !== undefined) data.videoUrl = input.videoUrl;
    if (input.audioMediaId !== undefined) data.audioMediaId = input.audioMediaId;
    if (input.thumbnailId !== undefined) data.thumbnailId = input.thumbnailId;
    if (input.publicationStatus !== undefined) data.publicationStatus = input.publicationStatus;

    return this.prisma.sermon.update({ where: { id }, data, include: sermonInclude });
  }
  public async softDelete(id: string, userId: string): Promise<SermonRecord> {
    return this.prisma.sermon.update({ where: { id }, data: { deletedAt: new Date(), updatedById: userId }, include: sermonInclude });
  }
  public async categoryExists(categoryId: string): Promise<boolean> {
    const category = await this.prisma.sermonCategory.findFirst({ where: { id: categoryId, deletedAt: null }, select: { id: true } });
    return Boolean(category);
  }
  public async mediaExists(id: string, kind: MediaKind): Promise<boolean> {
    const media = await this.prisma.mediaFile.findFirst({ where: { id, kind, deletedAt: null }, select: { id: true } });
    return Boolean(media);
  }
}
