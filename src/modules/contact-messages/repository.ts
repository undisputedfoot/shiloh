import { ContactStatus, UserRole, type ContactMessage, type Prisma, type PrismaClient, type User } from "@prisma/client";
import { toSkipTake } from "../../common/http/pagination";
import type { RequestContext } from "../../types";
import type { ContactMessageListQuery, CreateContactMessageInput, UpdateContactMessageInput } from "./types";

function whereFromQuery(query: ContactMessageListQuery): Prisma.ContactMessageWhereInput {
  return {
    deletedAt: null,
    ...(query.status ? { status: query.status } : {}),
    ...(query.assignedToId ? { assignedToId: query.assignedToId } : {}),
    ...(query.search
      ? {
          OR: [
            { firstName: { contains: query.search, mode: "insensitive" } },
            { lastName: { contains: query.search, mode: "insensitive" } },
            { email: { contains: query.search, mode: "insensitive" } },
            { subject: { contains: query.search, mode: "insensitive" } },
            { message: { contains: query.search, mode: "insensitive" } }
          ]
        }
      : {})
  };
}

export class ContactMessagesRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  public async list(query: ContactMessageListQuery): Promise<{ items: ContactMessage[]; total: number }> {
    const where = whereFromQuery(query);
    const { skip, take } = toSkipTake(query);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.contactMessage.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.contactMessage.count({ where })
    ]);
    return { items, total };
  }

  public async findById(id: string): Promise<ContactMessage | null> {
    return this.prisma.contactMessage.findFirst({ where: { id, deletedAt: null } });
  }

  public async findAssignableUser(id: string): Promise<Pick<User, "id" | "role" | "isActive" | "deletedAt"> | null> {
    return this.prisma.user.findFirst({
      where: {
        id,
        deletedAt: null,
        isActive: true,
        role: { in: [UserRole.SUPER_ADMIN, UserRole.EDITOR] }
      },
      select: { id: true, role: true, isActive: true, deletedAt: true }
    });
  }

  public async create(input: CreateContactMessageInput, context: RequestContext): Promise<ContactMessage> {
    const data: Prisma.ContactMessageCreateInput = {
      firstName: input.firstName,
      email: input.email,
      message: input.message,
      ...(input.lastName ? { lastName: input.lastName } : {}),
      ...(input.subject ? { subject: input.subject } : {}),
      ...(context.ipAddress ? { ipAddress: context.ipAddress } : {}),
      ...(context.userAgent ? { userAgent: context.userAgent } : {})
    };

    return this.prisma.contactMessage.create({ data });
  }

  public async update(id: string, input: UpdateContactMessageInput): Promise<ContactMessage> {
    const data: Prisma.ContactMessageUncheckedUpdateInput = {};
    if (input.status !== undefined) {
      data.status = input.status;
      data.archivedAt = input.status === ContactStatus.ARCHIVED ? new Date() : null;
    }
    if (input.assignedToId !== undefined) data.assignedToId = input.assignedToId;

    return this.prisma.contactMessage.update({ where: { id }, data });
  }

  public async softDelete(id: string): Promise<ContactMessage> {
    return this.prisma.contactMessage.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        archivedAt: new Date()
      }
    });
  }
}
