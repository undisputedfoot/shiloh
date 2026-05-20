import "dotenv/config";
import { NotificationService } from "../common/notifications/notification.service";
import { createPrismaClient } from "../database/prisma";

async function main(): Promise<void> {
  const prisma = createPrismaClient();

  try {
    const result = await new NotificationService(prisma).processPending();
    console.info(
      JSON.stringify({
        job: "process-notifications",
        ...result
      })
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
