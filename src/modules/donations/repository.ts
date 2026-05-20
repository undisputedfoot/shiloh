import { DonationStatus, PaymentProvider, Prisma, type Donation, type PrismaClient } from "@prisma/client";
import { toSkipTake } from "../../common/http/pagination";
import type { RequestContext } from "../../types";
import type { AdminDonationUpdateInput, DonationListQuery, InitiateDonationInput } from "./types";
import type { ParsedMpesaCallback } from "./mpesa-callback";
import type { StkPushQueryResponse } from "./mpesa-client";

function whereFromQuery(query: DonationListQuery): Prisma.DonationWhereInput {
  return {
    deletedAt: null,
    ...(query.status ? { status: query.status } : {}),
    ...(query.search
      ? {
          OR: [
            { donorName: { contains: query.search, mode: "insensitive" } },
            { phone: { contains: query.search, mode: "insensitive" } },
            { purpose: { contains: query.search, mode: "insensitive" } },
            { checkoutRequestId: { contains: query.search, mode: "insensitive" } },
            { mpesaReceiptNumber: { contains: query.search, mode: "insensitive" } }
          ]
        }
      : {})
  };
}

export class DonationsRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  public async list(query: DonationListQuery): Promise<{ items: Donation[]; total: number }> {
    const where = whereFromQuery(query);
    const { skip, take } = toSkipTake(query);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.donation.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.donation.count({ where })
    ]);
    return { items, total };
  }

  public async findById(id: string): Promise<Donation | null> {
    return this.prisma.donation.findFirst({ where: { id, deletedAt: null } });
  }

  public async findByCheckoutRequestId(checkoutRequestId: string): Promise<Donation | null> {
    return this.prisma.donation.findFirst({ where: { checkoutRequestId, deletedAt: null } });
  }

  public async createPending(input: InitiateDonationInput & { normalizedPhone: string }, context: RequestContext): Promise<Donation> {
    return this.prisma.donation.create({
      data: {
        amount: input.amount,
        currency: "KES",
        phone: input.normalizedPhone,
        provider: PaymentProvider.MPESA,
        status: DonationStatus.PENDING,
        ...(input.donorName ? { donorName: input.donorName } : {}),
        ...(input.purpose ? { purpose: input.purpose } : {}),
        ...(context.ipAddress ? { ipAddress: context.ipAddress } : {}),
        ...(context.userAgent ? { userAgent: context.userAgent } : {})
      }
    });
  }

  public async saveInitiationResponse(input: {
    id: string;
    merchantRequestId: string | null;
    checkoutRequestId: string | null;
    providerResponse: Prisma.InputJsonValue;
  }): Promise<Donation> {
    return this.prisma.donation.update({
      where: { id: input.id },
      data: {
        merchantRequestId: input.merchantRequestId,
        checkoutRequestId: input.checkoutRequestId,
        providerResponse: input.providerResponse
      }
    });
  }

  public async markInitiationFailed(id: string, failedReason: string, providerResponse?: Prisma.InputJsonValue): Promise<Donation> {
    return this.prisma.donation.update({
      where: { id },
      data: {
        status: DonationStatus.FAILED,
        failedReason,
        ...(providerResponse ? { providerResponse } : {})
      }
    });
  }

  public async applyCallback(
    donation: Donation,
    parsed: ParsedMpesaCallback,
    rawCallback: Prisma.InputJsonValue
  ): Promise<{ donation: Donation; duplicate: boolean; firstSuccess: boolean }> {
    const duplicateFinalStatus =
      donation.status === DonationStatus.SUCCESSFUL || donation.status === DonationStatus.RECONCILED;

    if (duplicateFinalStatus && parsed.resultCode === 0) {
      const updated = await this.prisma.donation.update({
        where: { id: donation.id },
        data: {
          rawCallback,
          providerResponse: rawCallback
        }
      });
      return { donation: updated, duplicate: true, firstSuccess: false };
    }

    if (parsed.resultCode === 0) {
      const updated = await this.prisma.donation.update({
        where: { id: donation.id },
        data: {
          status: DonationStatus.SUCCESSFUL,
          merchantRequestId: parsed.merchantRequestId,
          checkoutRequestId: parsed.checkoutRequestId,
          ...(parsed.receiptNumber ? { mpesaReceiptNumber: parsed.receiptNumber } : {}),
          ...(parsed.amount !== undefined ? { amount: parsed.amount } : {}),
          ...(parsed.phone ? { phone: parsed.phone } : {}),
          providerResponse: rawCallback,
          rawCallback,
          failedReason: null,
          paidAt: parsed.transactionDate ?? new Date()
        }
      });
      return { donation: updated, duplicate: false, firstSuccess: donation.status !== DonationStatus.SUCCESSFUL };
    }

    if (donation.status === DonationStatus.SUCCESSFUL || donation.status === DonationStatus.RECONCILED) {
      const updated = await this.prisma.donation.update({
        where: { id: donation.id },
        data: {
          rawCallback,
          providerResponse: rawCallback
        }
      });
      return { donation: updated, duplicate: true, firstSuccess: false };
    }

    const updated = await this.prisma.donation.update({
      where: { id: donation.id },
      data: {
        status: DonationStatus.FAILED,
        merchantRequestId: parsed.merchantRequestId,
        checkoutRequestId: parsed.checkoutRequestId,
        failedReason: parsed.resultDesc,
        providerResponse: rawCallback,
        rawCallback
      }
    });
    return { donation: updated, duplicate: false, firstSuccess: false };
  }

  public async applyStkQueryResponse(donation: Donation, query: StkPushQueryResponse): Promise<Donation> {
    if (donation.status === DonationStatus.SUCCESSFUL || donation.status === DonationStatus.RECONCILED) {
      return this.prisma.donation.update({
        where: { id: donation.id },
        data: { providerResponse: query.raw as Prisma.InputJsonValue }
      });
    }

    if (donation.status === DonationStatus.PENDING && query.resultCode !== null) {
      if (query.resultCode === 0) {
        return this.prisma.donation.update({
          where: { id: donation.id },
          data: {
            status: DonationStatus.SUCCESSFUL,
            providerResponse: query.raw as Prisma.InputJsonValue,
            failedReason: null,
            paidAt: donation.paidAt ?? new Date()
          }
        });
      }

      return this.prisma.donation.update({
        where: { id: donation.id },
        data: {
          status: DonationStatus.FAILED,
          failedReason: query.resultDesc ?? query.responseDescription,
          providerResponse: query.raw as Prisma.InputJsonValue
        }
      });
    }

    return this.prisma.donation.update({
      where: { id: donation.id },
      data: { providerResponse: query.raw as Prisma.InputJsonValue }
    });
  }

  public async expireStalePending(cutoff: Date, reason: string): Promise<number> {
    const result = await this.prisma.donation.updateMany({
      where: {
        deletedAt: null,
        status: DonationStatus.PENDING,
        createdAt: { lt: cutoff }
      },
      data: {
        status: DonationStatus.FAILED,
        failedReason: reason
      }
    });

    return result.count;
  }

  public async adminUpdate(id: string, input: AdminDonationUpdateInput): Promise<Donation> {
    return this.prisma.donation.update({
      where: { id },
      data: {
        status: input.status,
        ...(input.status === "RECONCILED" ? { reconciledAt: new Date() } : {}),
        ...(input.failedReason ? { failedReason: input.failedReason } : {}),
        ...(input.reconciliationNote ? { reconciliationNote: input.reconciliationNote } : {})
      }
    });
  }
}
