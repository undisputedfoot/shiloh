import {
  EventRegistrationStatus,
  PublicationStatus,
  Prisma,
  type Event,
  type EventRegistration,
  type PrismaClient
} from "@prisma/client";
import { ApplicationError } from "../../common/errors/application-error";
import { toSkipTake } from "../../common/http/pagination";
import type { RequestContext } from "../../types";
import type { CreateEventRegistrationInput, EventRegistrationListQuery, UpdateEventRegistrationInput } from "./types";

const activeRegistrationStatuses = [
  EventRegistrationStatus.NEW,
  EventRegistrationStatus.CONFIRMED,
  EventRegistrationStatus.ATTENDED
];

const registrationInclude = {
  event: {
    select: {
      id: true,
      title: true,
      startsAt: true
    }
  }
} as const;

export type EventRegistrationRecord = EventRegistration & {
  event: Pick<Event, "id" | "title" | "startsAt">;
};

function whereFromQuery(query: EventRegistrationListQuery): Prisma.EventRegistrationWhereInput {
  return {
    deletedAt: null,
    ...(query.status ? { status: query.status } : {}),
    ...(query.eventId ? { eventId: query.eventId } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: "insensitive" } },
            { email: { contains: query.search, mode: "insensitive" } },
            { phone: { contains: query.search, mode: "insensitive" } },
            { notes: { contains: query.search, mode: "insensitive" } },
            { event: { title: { contains: query.search, mode: "insensitive" } } }
          ]
        }
      : {})
  };
}

export class EventRegistrationsRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  public async list(query: EventRegistrationListQuery): Promise<{ items: EventRegistrationRecord[]; total: number }> {
    const where = whereFromQuery(query);
    const { skip, take } = toSkipTake(query);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.eventRegistration.findMany({ where, include: registrationInclude, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.eventRegistration.count({ where })
    ]);
    return { items, total };
  }

  public async findById(id: string): Promise<EventRegistrationRecord | null> {
    return this.prisma.eventRegistration.findFirst({ where: { id, deletedAt: null }, include: registrationInclude });
  }

  public async create(input: CreateEventRegistrationInput, context: RequestContext): Promise<EventRegistrationRecord> {
    return this.prisma.$transaction(
      async (tx) => {
        const event = await tx.event.findFirst({
          where: {
            id: input.eventId,
            deletedAt: null,
            publicationStatus: PublicationStatus.PUBLISHED
          }
        });

        if (!event) throw new ApplicationError("Event is not available for registration", "EVENT_NOT_AVAILABLE", 404);
        if (!event.registrationEnabled) throw new ApplicationError("Registration is closed for this event", "REGISTRATION_CLOSED", 409);

        const duplicateFilters: Prisma.EventRegistrationWhereInput[] = [];
        if (input.email) duplicateFilters.push({ email: input.email });
        if (input.phone) duplicateFilters.push({ phone: input.phone });

        if (duplicateFilters.length > 0) {
          const duplicate = await tx.eventRegistration.findFirst({
            where: {
              eventId: input.eventId,
              deletedAt: null,
              status: { in: activeRegistrationStatuses },
              OR: duplicateFilters
            }
          });

          if (duplicate) throw new ApplicationError("This attendee is already registered for the event", "DUPLICATE_REGISTRATION", 409);
        }

        if (event.capacity !== null) {
          const activeCount = await tx.eventRegistration.count({
            where: {
              eventId: input.eventId,
              deletedAt: null,
              status: { in: activeRegistrationStatuses }
            }
          });

          if (activeCount >= event.capacity) throw new ApplicationError("Event registration capacity has been reached", "EVENT_CAPACITY_REACHED", 409);
        }

        return tx.eventRegistration.create({
          data: {
            eventId: input.eventId,
            name: input.name,
            ...(input.email ? { email: input.email } : {}),
            ...(input.phone ? { phone: input.phone } : {}),
            ...(input.notes ? { notes: input.notes } : {}),
            ...(context.ipAddress ? { ipAddress: context.ipAddress } : {}),
            ...(context.userAgent ? { userAgent: context.userAgent } : {})
          },
          include: registrationInclude
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  }

  public async update(id: string, input: UpdateEventRegistrationInput): Promise<EventRegistrationRecord> {
    return this.prisma.eventRegistration.update({
      where: { id },
      data: {
        status: input.status,
        archivedAt: input.status === EventRegistrationStatus.ARCHIVED ? new Date() : null
      },
      include: registrationInclude
    });
  }

  public async softDelete(id: string): Promise<EventRegistrationRecord> {
    return this.prisma.eventRegistration.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        archivedAt: new Date()
      },
      include: registrationInclude
    });
  }
}
