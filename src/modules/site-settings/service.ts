import type { Prisma, SiteSetting } from "@prisma/client";
import { ApplicationError } from "../../common/errors/application-error";
import { AuditService, type AuditContext } from "../../common/audit/audit.service";
import { toPrismaJson } from "../../utils/json";
import { SiteSettingsRepository } from "./repository";
import type { CreateSiteSettingInput, SiteSettingDto, UpdateSiteSettingInput } from "./types";

function toDto(setting: SiteSetting): SiteSettingDto {
  return {
    id: setting.id,
    key: setting.key,
    value: setting.value,
    description: setting.description,
    createdAt: setting.createdAt.toISOString(),
    updatedAt: setting.updatedAt.toISOString()
  };
}

function settingAuditJson(setting: SiteSetting): Prisma.InputJsonValue {
  return toPrismaJson(toDto(setting));
}

export class SiteSettingsService {
  public constructor(
    private readonly repository: SiteSettingsRepository,
    private readonly audit: AuditService
  ) {}

  public async list(): Promise<SiteSettingDto[]> {
    const settings = await this.repository.list();
    return settings.map(toDto);
  }

  public async get(id: string): Promise<SiteSettingDto> {
    const setting = await this.repository.findById(id);
    if (!setting) {
      throw new ApplicationError("Site setting not found", "NOT_FOUND", 404);
    }

    return toDto(setting);
  }

  public async create(input: CreateSiteSettingInput, context: AuditContext): Promise<SiteSettingDto> {
    const existing = await this.repository.findByKey(input.key);
    if (existing) {
      throw new ApplicationError("Site setting key already exists", "DUPLICATE_SITE_SETTING", 409);
    }

    const created = await this.repository.create(input, context.user.id);
    await this.audit.contentCreate(context, "site_setting", created.id, settingAuditJson(created));
    return toDto(created);
  }

  public async update(id: string, input: UpdateSiteSettingInput, context: AuditContext): Promise<SiteSettingDto> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new ApplicationError("Site setting not found", "NOT_FOUND", 404);
    }

    const updated = await this.repository.update(id, input, context.user.id);
    await this.audit.contentUpdate(context, "site_setting", id, settingAuditJson(existing), settingAuditJson(updated));
    return toDto(updated);
  }

  public async delete(id: string, context: AuditContext): Promise<void> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new ApplicationError("Site setting not found", "NOT_FOUND", 404);
    }

    await this.repository.softDelete(id, context.user.id);
    await this.audit.contentDelete(context, "site_setting", id, settingAuditJson(existing));
  }
}
