import { NotificationStatus, NotificationType } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../common/http/pagination";
import { env } from "../../config/env";

export const notificationListQueryValidator = paginationQuerySchema.extend({
  status: z.nativeEnum(NotificationStatus).optional(),
  type: z.nativeEnum(NotificationType).optional(),
  search: z.string().trim().min(1).max(120).optional()
});

export const processNotificationsValidator = z.object({
  limit: z.coerce.number().int().positive().max(100).default(env.NOTIFICATION_BATCH_SIZE)
});

export const testNotificationValidator = z.object({
  recipient: z.string().trim().email().max(254),
  subject: z.string().trim().min(3).max(160).default("Shiloh email delivery test"),
  message: z.string().trim().min(3).max(1000).default("This is a test email from Shiloh Holiness Global Ministry.")
});
