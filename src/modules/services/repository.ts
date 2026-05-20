import { PublicationStatus, type Prisma, type PrismaClient, type Service } from "@prisma/client";
import { toSkipTake } from "../../common/http/pagination";
import type { CreateServiceInput, ServiceListQuery, UpdateServiceInput } from "./types";

function whereFromQuery(query: ServiceListQuery): Prisma.ServiceWhereInput {
  return {
    deletedAt: null,
    ...(query.publicationStatus ? { publicationStatus: query.publicationStatus } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: "insensitive" } },
            { description: { contains: query.search, mode: "insensitive" } }
          ]
        }
      : {})
  };
}

export class ServicesRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  public async list(query: ServiceListQuery): Promise<{ items: Service[]; total: number }> {
    const where = whereFromQuery(query);
    const { skip, take } = toSkipTake(query);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.service.findMany({
        where,
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
        skip,
        take
      }),
      this.prisma.service.count({ where })
    ]);

    return { items, total };
  }

  public async listPublished(): Promise<Service[]> {
    return this.prisma.service.findMany({
      where: { deletedAt: null, publicationStatus: PublicationStatus.PUBLISHED },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }]
    });
  }

  public async findById(id: string): Promise<Service | null> {
    return this.prisma.service.findFirst({ where: { id, deletedAt: null } });
  }

  public async create(input: CreateServiceInput, userId: string): Promise<Service> {
    return this.prisma.service.create({
      data: {
        day: input.day,
        name: input.name,
        time: input.time,
        description: input.description,
        sortOrder: input.sortOrder ?? 0,
        publicationStatus: input.publicationStatus ?? PublicationStatus.DRAFT,
        createdById: userId,
        updatedById: userId
      }
    });
  }

  public async update(id: string, input: UpdateServiceInput, userId: string): Promise<Service> {
    const data: Prisma.ServiceUpdateInput = { updatedById: userId };
    if (input.day !== undefined) data.day = input.day;
    if (input.name !== undefined) data.name = input.name;
    if (input.time !== undefined) data.time = input.time;
    if (input.description !== undefined) data.description = input.description;
    if (input.sortOrder !== undefined) data.sortOrder = input.sortOrder;
    if (input.publicationStatus !== undefined) data.publicationStatus = input.publicationStatus;

    return this.prisma.service.update({
      where: { id },
      data
    });
  }

  public async softDelete(id: string, userId: string): Promise<Service> {
    return this.prisma.service.update({
      where: { id },
      data: { deletedAt: new Date(), updatedById: userId }
    });
  }
}
