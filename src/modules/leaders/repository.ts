import { MediaKind, PublicationStatus, type Prisma, type PrismaClient } from "@prisma/client";
import { toSkipTake } from "../../common/http/pagination";
import type { CreateLeaderInput, LeaderListQuery, UpdateLeaderInput } from "./types";

const leaderInclude = { photo: true } as const;
export type LeaderRecord = Prisma.LeaderGetPayload<{ include: typeof leaderInclude }>;

function whereFromQuery(query: LeaderListQuery): Prisma.LeaderWhereInput {
  return {
    deletedAt: null,
    ...(query.publicationStatus ? { publicationStatus: query.publicationStatus } : {}),
    ...(query.search ? { OR: [{ name: { contains: query.search, mode: "insensitive" } }, { title: { contains: query.search, mode: "insensitive" } }] } : {})
  };
}

export class LeadersRepository {
  public constructor(private readonly prisma: PrismaClient) {}
  public async list(query: LeaderListQuery): Promise<{ items: LeaderRecord[]; total: number }> {
    const where = whereFromQuery(query);
    const { skip, take } = toSkipTake(query);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.leader.findMany({ where, include: leaderInclude, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], skip, take }),
      this.prisma.leader.count({ where })
    ]);
    return { items, total };
  }
  public async listPublished(): Promise<LeaderRecord[]> {
    return this.prisma.leader.findMany({
      where: { deletedAt: null, publicationStatus: PublicationStatus.PUBLISHED },
      include: leaderInclude,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }]
    });
  }
  public async findById(id: string): Promise<LeaderRecord | null> { return this.prisma.leader.findFirst({ where: { id, deletedAt: null }, include: leaderInclude }); }
  public async mediaExists(id: string, kind: MediaKind): Promise<boolean> {
    const media = await this.prisma.mediaFile.findFirst({ where: { id, kind, deletedAt: null }, select: { id: true } });
    return Boolean(media);
  }
  public async create(input: CreateLeaderInput, userId: string): Promise<LeaderRecord> {
    const data: Prisma.LeaderUncheckedCreateInput = {
      name: input.name,
      title: input.title,
      sortOrder: input.sortOrder ?? 0,
      publicationStatus: input.publicationStatus ?? PublicationStatus.DRAFT,
      createdById: userId,
      updatedById: userId
    };
    if (input.bio !== undefined) data.bio = input.bio;
    if (input.ministryArea !== undefined) data.ministryArea = input.ministryArea;
    if (input.photoId !== undefined) data.photoId = input.photoId;
    return this.prisma.leader.create({ data, include: leaderInclude });
  }
  public async update(id: string, input: UpdateLeaderInput, userId: string): Promise<LeaderRecord> {
    const data: Prisma.LeaderUncheckedUpdateInput = { updatedById: userId };
    if (input.name !== undefined) data.name = input.name;
    if (input.title !== undefined) data.title = input.title;
    if (input.bio !== undefined) data.bio = input.bio;
    if (input.ministryArea !== undefined) data.ministryArea = input.ministryArea;
    if (input.photoId !== undefined) data.photoId = input.photoId;
    if (input.sortOrder !== undefined) data.sortOrder = input.sortOrder;
    if (input.publicationStatus !== undefined) data.publicationStatus = input.publicationStatus;
    return this.prisma.leader.update({ where: { id }, data, include: leaderInclude });
  }
  public async softDelete(id: string, userId: string): Promise<LeaderRecord> {
    return this.prisma.leader.update({ where: { id }, data: { deletedAt: new Date(), updatedById: userId }, include: leaderInclude });
  }
}
