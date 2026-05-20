import { PublicationStatus, type Prisma, type PrismaClient, type Testimonial } from "@prisma/client";
import { toSkipTake } from "../../common/http/pagination";
import type { CreateTestimonialInput, TestimonialListQuery, UpdateTestimonialInput } from "./types";

function whereFromQuery(query: TestimonialListQuery): Prisma.TestimonialWhereInput {
  return {
    deletedAt: null,
    ...(query.publicationStatus ? { publicationStatus: query.publicationStatus } : {}),
    ...(query.search ? { OR: [{ authorName: { contains: query.search, mode: "insensitive" } }, { text: { contains: query.search, mode: "insensitive" } }] } : {})
  };
}

export class TestimonialsRepository {
  public constructor(private readonly prisma: PrismaClient) {}
  public async list(query: TestimonialListQuery): Promise<{ items: Testimonial[]; total: number }> {
    const where = whereFromQuery(query);
    const { skip, take } = toSkipTake(query);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.testimonial.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.testimonial.count({ where })
    ]);
    return { items, total };
  }
  public async listPublished(): Promise<Testimonial[]> {
    return this.prisma.testimonial.findMany({ where: { deletedAt: null, publicationStatus: PublicationStatus.PUBLISHED }, orderBy: { createdAt: "desc" } });
  }
  public async findById(id: string): Promise<Testimonial | null> {
    return this.prisma.testimonial.findFirst({ where: { id, deletedAt: null } });
  }
  public async create(input: CreateTestimonialInput, userId: string): Promise<Testimonial> {
    const data: Prisma.TestimonialUncheckedCreateInput = {
      authorName: input.authorName,
      text: input.text,
      publicationStatus: input.publicationStatus ?? PublicationStatus.DRAFT,
      createdById: userId,
      updatedById: userId
    };
    if (input.memberSince !== undefined) data.memberSince = input.memberSince;
    if (input.publicationStatus === PublicationStatus.PUBLISHED) data.approvedById = userId;

    return this.prisma.testimonial.create({
      data
    });
  }
  public async update(id: string, input: UpdateTestimonialInput, userId: string): Promise<Testimonial> {
    const data: Prisma.TestimonialUncheckedUpdateInput = { updatedById: userId };
    if (input.authorName !== undefined) data.authorName = input.authorName;
    if (input.memberSince !== undefined) data.memberSince = input.memberSince;
    if (input.text !== undefined) data.text = input.text;
    if (input.publicationStatus !== undefined) data.publicationStatus = input.publicationStatus;
    if (input.publicationStatus === PublicationStatus.PUBLISHED) data.approvedById = userId;
    return this.prisma.testimonial.update({ where: { id }, data });
  }
  public async softDelete(id: string, userId: string): Promise<Testimonial> {
    return this.prisma.testimonial.update({ where: { id }, data: { deletedAt: new Date(), updatedById: userId } });
  }
}
