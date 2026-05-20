import { DonationStatus } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../common/http/pagination";

export const initiateDonationValidator = z.object({
  amount: z.coerce.number().int().min(1).max(1_000_000),
  phone: z.string().trim().min(9).max(20),
  donorName: z.string().trim().min(2).max(120).optional(),
  purpose: z.string().trim().min(2).max(160).optional(),
  website: z.string().max(200).optional()
});

export const donationListQueryValidator = paginationQuerySchema.extend({
  status: z.nativeEnum(DonationStatus).optional(),
  search: z.string().trim().min(1).max(120).optional()
});

export const adminDonationUpdateValidator = z.object({
  status: z.enum(["RECONCILED", "CANCELLED"]),
  failedReason: z.string().trim().min(2).max(500).optional(),
  reconciliationNote: z.string().trim().min(2).max(2000).optional()
});

export const expireStaleDonationsValidator = z.object({
  olderThanMinutes: z.coerce.number().int().positive().max(1440).optional()
});
