import type { Prisma } from "@prisma/client";
import type { EventDto } from "../events/types";
import type { LeaderDto } from "../leaders/types";
import type { SermonDto } from "../sermons/types";
import type { ServiceDto } from "../services/types";
import type { TestimonialDto } from "../testimonials/types";

export interface PublicSiteDto {
  settings: Record<string, Prisma.JsonValue>;
  services: ServiceDto[];
  events: EventDto[];
  sermons: SermonDto[];
  testimonials: TestimonialDto[];
  leaders: LeaderDto[];
}
