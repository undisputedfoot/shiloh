import "dotenv/config";
import { env } from "../config/env";
import { createPrismaClient } from "../database/prisma";
import { DonationsRepository } from "../modules/donations/repository";

async function main(): Promise<void> {
  const prisma = createPrismaClient();
  const olderThanMinutes = env.MPESA_PENDING_TIMEOUT_MINUTES;
  const cutoff = new Date(Date.now() - olderThanMinutes * 60_000);

  try {
    const expired = await new DonationsRepository(prisma).expireStalePending(
      cutoff,
      `M-Pesa callback timed out after ${olderThanMinutes} minutes`
    );
    console.info(
      JSON.stringify({
        job: "expire-stale-donations",
        expired,
        olderThanMinutes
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
