import "dotenv/config";
import { NotificationService, type NotificationProcessResult } from "../common/notifications/notification.service";
import { env } from "../config/env";
import { createPrismaClient } from "../database/prisma";
import { DonationsRepository } from "../modules/donations/repository";

export interface MaintenanceResult {
  job: "maintenance";
  completedAt: string;
  notifications: NotificationProcessResult;
  donations: {
    expired: number;
    olderThanMinutes: number;
  };
}

export async function runMaintenance(): Promise<MaintenanceResult> {
  const prisma = createPrismaClient();
  const olderThanMinutes = env.MPESA_PENDING_TIMEOUT_MINUTES;
  const cutoff = new Date(Date.now() - olderThanMinutes * 60_000);

  try {
    const notifications = await new NotificationService(prisma).processPending();
    const expired = await new DonationsRepository(prisma).expireStalePending(
      cutoff,
      `M-Pesa callback timed out after ${olderThanMinutes} minutes`
    );

    return {
      job: "maintenance",
      completedAt: new Date().toISOString(),
      notifications,
      donations: {
        expired,
        olderThanMinutes
      }
    };
  } finally {
    await prisma.$disconnect();
  }
}

async function main(): Promise<void> {
  console.info(JSON.stringify(await runMaintenance()));
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
