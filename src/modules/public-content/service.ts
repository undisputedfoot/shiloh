import { AuditService } from "../../common/audit/audit.service";
import { EventsRepository } from "../events/repository";
import { EventsService } from "../events/service";
import { LeadersRepository } from "../leaders/repository";
import { LeadersService } from "../leaders/service";
import { SermonsRepository } from "../sermons/repository";
import { SermonsService } from "../sermons/service";
import { ServicesRepository } from "../services/repository";
import { ServicesService } from "../services/service";
import { TestimonialsRepository } from "../testimonials/repository";
import { TestimonialsService } from "../testimonials/service";
import { PublicContentRepository } from "./repository";
import type { PublicSiteDto } from "./types";

export class PublicContentService {
  public constructor(
    private readonly repository: PublicContentRepository,
    private readonly services: ServicesService,
    private readonly events: EventsService,
    private readonly sermons: SermonsService,
    private readonly testimonials: TestimonialsService,
    private readonly leaders: LeadersService
  ) {}

  public static fromPrisma(prisma: ConstructorParameters<typeof PublicContentRepository>[0]): PublicContentService {
    const audit = new AuditService(prisma);
    return new PublicContentService(
      new PublicContentRepository(prisma),
      new ServicesService(new ServicesRepository(prisma), audit),
      new EventsService(new EventsRepository(prisma), audit),
      new SermonsService(new SermonsRepository(prisma), audit),
      new TestimonialsService(new TestimonialsRepository(prisma), audit),
      new LeadersService(new LeadersRepository(prisma), audit)
    );
  }

  public async getSite(): Promise<PublicSiteDto> {
    const [settingsRows, services, events, sermons, testimonials, leaders] = await Promise.all([
      this.repository.siteSettings(),
      this.services.listPublished(),
      this.events.listPublished(6),
      this.sermons.list({ page: 1, pageSize: 6 }, true),
      this.testimonials.listPublished(),
      this.leaders.listPublished()
    ]);

    const settings = Object.fromEntries(settingsRows.map((setting) => [setting.key, setting.value]));

    return {
      settings,
      services,
      events,
      sermons: sermons.data,
      testimonials,
      leaders
    };
  }
}
