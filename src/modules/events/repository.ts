import { PublicationStatus, type Event, type Prisma, type PrismaClient } from "@prisma/client";
import { toSkipTake } from "../../common/http/pagination";
import type { CreateEventInput, EventListQuery, UpdateEventInput } from "./types";

function whereFromQuery(query: EventListQuery): Prisma.EventWhereInput {
  return {
    deletedAt: null,
    ...(query.publicationStatus ? { publicationStatus: query.publicationStatus } : {}),
    ...(query.search
      ? { OR: [{ title: { contains: query.search, mode: "insensitive" } }, { description: { contains: query.search, mode: "insensitive" } }] }
      : {})
  };
}

export class EventsRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  public async list(query: EventListQuery, publicOnly = false): Promise<{ items: Event[]; total: number }> {
    const where = {
      ...whereFromQuery(query),
      ...(publicOnly ? { publicationStatus: PublicationStatus.PUBLISHED } : {})
    };
    const { skip, take } = toSkipTake(query);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.event.findMany({ where, orderBy: { startsAt: "asc" }, skip, take }),
      this.prisma.event.count({ where })
    ]);
    return { items, total };
  }

  public async listPublished(limit = 10): Promise<Event[]> {
    return this.prisma.event.findMany({
      where: { deletedAt: null, publicationStatus: PublicationStatus.PUBLISHED, startsAt: { gte: new Date() } },
      orderBy: { startsAt: "asc" },
      take: limit
    });
  }

  public async findById(id: string): Promise<Event | null> {
    return this.prisma.event.findFirst({ where: { id, deletedAt: null } });
  }

  public async create(input: CreateEventInput, userId: string): Promise<Event> {
    const data: Prisma.EventUncheckedCreateInput = {
      title: input.title,
      startsAt: input.startsAt,
      location: input.location,
      description: input.description,
      registrationEnabled: input.registrationEnabled ?? true,
      publicationStatus: input.publicationStatus ?? PublicationStatus.DRAFT,
      createdById: userId,
      updatedById: userId
    };
    if (input.endsAt !== undefined) data.endsAt = input.endsAt;
    if (input.badge !== undefined) data.badge = input.badge;
    if (input.imageId !== undefined) data.imageId = input.imageId;
    if (input.capacity !== undefined) data.capacity = input.capacity;

    return this.prisma.event.create({
      data
    });
  }

  public async update(id: string, input: UpdateEventInput, userId: string): Promise<Event> {
    const data: Prisma.EventUncheckedUpdateInput = { updatedById: userId };
    if (input.title !== undefined) data.title = input.title;
    if (input.startsAt !== undefined) data.startsAt = input.startsAt;
    if (input.endsAt !== undefined) data.endsAt = input.endsAt;
    if (input.location !== undefined) data.location = input.location;
    if (input.description !== undefined) data.description = input.description;
    if (input.badge !== undefined) data.badge = input.badge;
    if (input.imageId !== undefined) data.imageId = input.imageId;
    if (input.registrationEnabled !== undefined) data.registrationEnabled = input.registrationEnabled;
    if (input.capacity !== undefined) data.capacity = input.capacity;
    if (input.publicationStatus !== undefined) data.publicationStatus = input.publicationStatus;

    return this.prisma.event.update({
      where: { id },
      data
    });
  }

  public async softDelete(id: string, userId: string): Promise<Event> {
    return this.prisma.event.update({ where: { id }, data: { deletedAt: new Date(), updatedById: userId } });
  }
}
