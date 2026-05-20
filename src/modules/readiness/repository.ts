import { DonationStatus, NotificationStatus, UserRole, type PrismaClient } from "@prisma/client";
import type { ReadinessMetrics } from "./types";

export class ReadinessRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  public async metrics(): Promise<ReadinessMetrics> {
    const [activeUsers, activeSuperAdmins, pendingNotifications, pendingDonations] = await this.prisma.$transaction([
      this.prisma.user.count({
        where: {
          isActive: true,
          deletedAt: null
        }
      }),
      this.prisma.user.count({
        where: {
          role: UserRole.SUPER_ADMIN,
          isActive: true,
          deletedAt: null
        }
      }),
      this.prisma.notificationLog.count({
        where: {
          status: NotificationStatus.PENDING
        }
      }),
      this.prisma.donation.count({
        where: {
          status: DonationStatus.PENDING,
          deletedAt: null
        }
      })
    ]);

    return {
      activeUsers,
      activeSuperAdmins,
      pendingNotifications,
      pendingDonations
    };
  }
}
