import { createPrismaClient } from "../database/prisma";
import { ReadinessRepository } from "../modules/readiness/repository";
import { ReadinessService } from "../modules/readiness/service";
import type { ReadinessCheck } from "../modules/readiness/types";

function lineFor(check: ReadinessCheck): string {
  const suffix = check.recommendation ? ` Recommendation: ${check.recommendation}` : "";
  return `[${check.status}] ${check.category} - ${check.label}: ${check.message}${suffix}`;
}

async function main(): Promise<void> {
  const prisma = createPrismaClient();

  try {
    const report = await new ReadinessService(new ReadinessRepository(prisma)).report();

    console.log(`Shiloh production readiness: ${report.status.toUpperCase()}`);
    console.log(`Environment: ${report.environment}`);
    console.log(
      `Checks: ${report.summary.passed} passed, ${report.summary.warnings} warning(s), ${report.summary.failed} failed`
    );
    console.log("");
    for (const check of report.checks) {
      console.log(lineFor(check));
    }
    console.log("");
    console.log("Manual launch confirmations:");
    for (const check of report.manualChecks) {
      console.log(lineFor(check));
    }

    if (report.summary.failed > 0) {
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
