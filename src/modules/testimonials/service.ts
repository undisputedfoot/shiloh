import type { Prisma, Testimonial } from "@prisma/client";
import { AuditService, type AuditContext } from "../../common/audit/audit.service";
import { ApplicationError } from "../../common/errors/application-error";
import { paginationMeta } from "../../common/http/pagination";
import { toPrismaJson } from "../../utils/json";
import { TestimonialsRepository } from "./repository";
import type { CreateTestimonialInput, TestimonialDto, TestimonialListQuery, UpdateTestimonialInput } from "./types";

function toDto(item: Testimonial): TestimonialDto {
  return { id: item.id, authorName: item.authorName, memberSince: item.memberSince, text: item.text, publicationStatus: item.publicationStatus, createdAt: item.createdAt.toISOString(), updatedAt: item.updatedAt.toISOString() };
}
function auditJson(item: Testimonial): Prisma.InputJsonValue { return toPrismaJson(toDto(item)); }

export class TestimonialsService {
  public constructor(private readonly repository: TestimonialsRepository, private readonly audit: AuditService) {}
  public async list(query: TestimonialListQuery): Promise<{ data: TestimonialDto[]; meta: ReturnType<typeof paginationMeta> }> {
    const result = await this.repository.list(query);
    return { data: result.items.map(toDto), meta: paginationMeta(query, result.total) };
  }
  public async listPublished(): Promise<TestimonialDto[]> { return (await this.repository.listPublished()).map(toDto); }
  public async get(id: string): Promise<TestimonialDto> {
    const item = await this.repository.findById(id);
    if (!item) throw new ApplicationError("Testimonial not found", "NOT_FOUND", 404);
    return toDto(item);
  }
  public async create(input: CreateTestimonialInput, context: AuditContext): Promise<TestimonialDto> {
    const created = await this.repository.create(input, context.user.id);
    await this.audit.contentCreate(context, "testimonial", created.id, auditJson(created));
    return toDto(created);
  }
  public async update(id: string, input: UpdateTestimonialInput, context: AuditContext): Promise<TestimonialDto> {
    const existing = await this.repository.findById(id);
    if (!existing) throw new ApplicationError("Testimonial not found", "NOT_FOUND", 404);
    const updated = await this.repository.update(id, input, context.user.id);
    await this.audit.contentUpdate(context, "testimonial", id, auditJson(existing), auditJson(updated));
    return toDto(updated);
  }
  public async delete(id: string, context: AuditContext): Promise<void> {
    const existing = await this.repository.findById(id);
    if (!existing) throw new ApplicationError("Testimonial not found", "NOT_FOUND", 404);
    await this.repository.softDelete(id, context.user.id);
    await this.audit.contentDelete(context, "testimonial", id, auditJson(existing));
  }
}
