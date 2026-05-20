import { PrayerStatus, UserRole, type PrayerRequest, type Prisma, type PrismaClient, type User } from "@prisma/client";
import { toSkipTake } from "../../common/http/pagination";
import type { RequestContext } from "../../types";
import type { CreatePrayerRequestInput, PrayerRequestListQuery, UpdatePrayerRequestInput } from "./types";

function whereFromQuery(query: PrayerRequestListQuery): Prisma.PrayerRequestWhereInput {
  return {
    deletedAt: null,
    ...(query.status ? { status: query.status } : {}),
    ...(query.assignedToId ? { assignedToId: query.assignedToId } : {}),
    ...(query.search
      ? {
          OR: [
            { firstName: { contains: query.search, mode: "insensitive" } },
            { email: { contains: query.search, mode: "insensitive" } },
            { category: { contains: query.search, mode: "insensitive" } },
            { requestText: { contains: query.search, mode: "insensitive" } }
          ]
        }
      : {})
  };
}

export class PrayerRequestsRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  public async list(query: PrayerRequestListQuery): Promise<{ items: PrayerRequest[]; total: number }> {
    const where = whereFromQuery(query);
    const { skip, take } = toSkipTake(query);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.prayerRequest.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.prayerRequest.count({ where })
    ]);
    return { items, total };
  }

  public async findById(id: string): Promise<PrayerRequest | null> {
    return this.prisma.prayerRequest.findFirst({ where: { id, deletedAt: null } });
  }

  public async findAssignableUser(id: string): Promise<Pick<User, "id" | "role" | "isActive" | "deletedAt"> | null> {
    return this.prisma.user.findFirst({
      where: {
        id,
        deletedAt: null,
        isActive: true,
        role: { in: [UserRole.SUPER_ADMIN, UserRole.PRAYER_TEAM] }
      },
      select: { id: true, role: true, isActive: true, deletedAt: true }
    });
  }

  public async create(input: CreatePrayerRequestInput, context: RequestContext): Promise<PrayerRequest> {
    const data: Prisma.PrayerRequestCreateInput = {
      firstName: input.firstName,
      requestText: input.requestText,
      isConfidential: input.isConfidential ?? false,
      wantsContact: input.wantsContact ?? false,
      ...(input.email ? { email: input.email } : {}),
      ...(input.category ? { category: input.category } : {}),
      ...(context.ipAddress ? { ipAddress: context.ipAddress } : {}),
      ...(context.userAgent ? { userAgent: context.userAgent } : {})
    };

    return this.prisma.prayerRequest.create({ data });
  }

  public async update(id: string, input: UpdatePrayerRequestInput): Promise<PrayerRequest> {
    const data: Prisma.PrayerRequestUncheckedUpdateInput = {};
    if (input.status !== undefined) {
      data.status = input.status;
      data.archivedAt = input.status === PrayerStatus.ARCHIVED ? new Date() : null;
    }
    if (input.assignedToId !== undefined) data.assignedToId = input.assignedToId;

    return this.prisma.prayerRequest.update({ where: { id }, data });
  }

  public async softDelete(id: string): Promise<PrayerRequest> {
    return this.prisma.prayerRequest.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        archivedAt: new Date()
      }
    });
  }
}
