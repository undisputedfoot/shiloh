import type { HealthStatus, ReadinessStatus } from "./types";
import { HealthRepository } from "./repository";

export class HealthService {
  public constructor(private readonly repository: HealthRepository) {}

  public getHealth(): HealthStatus {
    return {
      status: "ok",
      service: "shiloh-api",
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    };
  }

  public async getReadiness(): Promise<ReadinessStatus> {
    await this.repository.checkDatabase();

    return {
      ...this.getHealth(),
      database: "ok"
    };
  }
}
