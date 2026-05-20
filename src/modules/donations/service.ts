import { DonationStatus, NotificationType, type Donation, type Prisma } from "@prisma/client";
import { AuditService, type AuditContext } from "../../common/audit/audit.service";
import { ApplicationError } from "../../common/errors/application-error";
import { paginationMeta } from "../../common/http/pagination";
import { NotificationService } from "../../common/notifications/notification.service";
import { assertHumanSubmission } from "../../common/security/spam-guard";
import { env } from "../../config/env";
import type { RequestContext } from "../../types";
import { toPrismaJson } from "../../utils/json";
import { DarajaMpesaClient, type MpesaClient } from "./mpesa-client";
import { parseMpesaCallback } from "./mpesa-callback";
import { normalizeMpesaPhone } from "./phone";
import { DonationsRepository } from "./repository";
import type {
  AdminDonationUpdateInput,
  DonationDto,
  DonationListQuery,
  ExpireStaleDonationsInput,
  InitiateDonationInput,
  InitiateDonationResult,
  MpesaStatusQueryDto
} from "./types";

function toDto(donation: Donation): DonationDto {
  return {
    id: donation.id,
    amount: donation.amount.toFixed(2),
    currency: donation.currency,
    phone: donation.phone,
    donorName: donation.donorName,
    purpose: donation.purpose,
    provider: donation.provider,
    status: donation.status,
    merchantRequestId: donation.merchantRequestId,
    checkoutRequestId: donation.checkoutRequestId,
    mpesaReceiptNumber: donation.mpesaReceiptNumber,
    failedReason: donation.failedReason,
    reconciliationNote: donation.reconciliationNote,
    paidAt: donation.paidAt?.toISOString() ?? null,
    reconciledAt: donation.reconciledAt?.toISOString() ?? null,
    createdAt: donation.createdAt.toISOString(),
    updatedAt: donation.updatedAt.toISOString()
  };
}

function auditJson(donation: Donation): Prisma.InputJsonValue {
  return toPrismaJson(toDto(donation));
}

function accountReference(donation: Donation): string {
  return `SHILOH-${donation.id.slice(0, 8).toUpperCase()}`;
}

function donationDescription(input: InitiateDonationInput): string {
  return input.purpose ? `Shiloh donation: ${input.purpose}`.slice(0, 120) : "Shiloh church donation";
}

export class DonationsService {
  public constructor(
    private readonly repository: DonationsRepository,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
    private readonly mpesa: MpesaClient = new DarajaMpesaClient()
  ) {}

  public async list(query: DonationListQuery): Promise<{ data: DonationDto[]; meta: ReturnType<typeof paginationMeta> }> {
    const result = await this.repository.list(query);
    return { data: result.items.map(toDto), meta: paginationMeta(query, result.total) };
  }

  public async get(id: string): Promise<DonationDto> {
    const donation = await this.repository.findById(id);
    if (!donation) throw new ApplicationError("Donation not found", "NOT_FOUND", 404);
    return toDto(donation);
  }

  public async queryMpesaStatus(id: string, context: AuditContext): Promise<MpesaStatusQueryDto> {
    const donation = await this.repository.findById(id);
    if (!donation) throw new ApplicationError("Donation not found", "NOT_FOUND", 404);
    if (!donation.checkoutRequestId) {
      throw new ApplicationError("Donation does not have an M-Pesa checkout request ID", "MPESA_QUERY_NOT_AVAILABLE", 409);
    }

    const query = await this.mpesa.queryStkPush(donation.checkoutRequestId);
    const updated = await this.repository.applyStkQueryResponse(donation, query);
    await this.audit.donationUpdate(context, "donation", id, auditJson(donation), auditJson(updated));

    return {
      donation: toDto(updated),
      provider: {
        merchantRequestId: query.merchantRequestId,
        checkoutRequestId: query.checkoutRequestId,
        responseCode: query.responseCode,
        responseDescription: query.responseDescription,
        resultCode: query.resultCode,
        resultDesc: query.resultDesc
      }
    };
  }

  public async expireStalePending(input: ExpireStaleDonationsInput = {}): Promise<{ expired: number; olderThanMinutes: number }> {
    const olderThanMinutes = input.olderThanMinutes ?? env.MPESA_PENDING_TIMEOUT_MINUTES;
    const cutoff = new Date(Date.now() - olderThanMinutes * 60_000);
    const expired = await this.repository.expireStalePending(cutoff, `M-Pesa callback timed out after ${olderThanMinutes} minutes`);
    return { expired, olderThanMinutes };
  }

  public mpesaReadiness(): {
    environment: string;
    callbackUrl: string | null;
    publicCallbackUrl: string;
    shortcodeConfigured: boolean;
    consumerKeyConfigured: boolean;
    consumerSecretConfigured: boolean;
    passkeyConfigured: boolean;
    readyForStkPush: boolean;
    readyForProductionCallback: boolean;
  } {
    const callbackUrl = env.MPESA_CALLBACK_URL ?? null;
    const publicCallbackUrl = `${env.API_BASE_URL.replace(/\/+$/, "")}/api/public/donations/mpesa-callback`;
    const shortcodeConfigured = Boolean(env.MPESA_SHORTCODE);
    const consumerKeyConfigured = Boolean(env.MPESA_CONSUMER_KEY);
    const consumerSecretConfigured = Boolean(env.MPESA_CONSUMER_SECRET);
    const passkeyConfigured = Boolean(env.MPESA_PASSKEY);
    const readyForStkPush = shortcodeConfigured && consumerKeyConfigured && consumerSecretConfigured && passkeyConfigured && Boolean(callbackUrl);
    const readyForProductionCallback = env.MPESA_ENV === "production" && Boolean(callbackUrl?.startsWith("https://"));

    return {
      environment: env.MPESA_ENV,
      callbackUrl,
      publicCallbackUrl,
      shortcodeConfigured,
      consumerKeyConfigured,
      consumerSecretConfigured,
      passkeyConfigured,
      readyForStkPush,
      readyForProductionCallback
    };
  }

  public async initiate(input: InitiateDonationInput, context: RequestContext): Promise<InitiateDonationResult> {
    assertHumanSubmission({
      honeypot: input.website,
      textFields: [input.phone, input.donorName ?? "", input.purpose ?? ""]
    });

    const normalizedPhone = normalizeMpesaPhone(input.phone);
    const pending = await this.repository.createPending({ ...input, normalizedPhone }, context);

    try {
      const stk = await this.mpesa.initiateStkPush({
        phone: normalizedPhone,
        amount: input.amount,
        accountReference: accountReference(pending),
        transactionDesc: donationDescription(input)
      });

      if (stk.responseCode !== "0") {
        await this.repository.markInitiationFailed(pending.id, stk.responseDescription, toPrismaJson(stk.raw));
        throw new ApplicationError("M-Pesa did not accept the payment request", "MPESA_STK_REJECTED", 502);
      }

      const updated = await this.repository.saveInitiationResponse({
        id: pending.id,
        merchantRequestId: stk.merchantRequestId,
        checkoutRequestId: stk.checkoutRequestId,
        providerResponse: toPrismaJson(stk.raw)
      });

      return {
        id: updated.id,
        status: updated.status,
        checkoutRequestId: updated.checkoutRequestId,
        merchantRequestId: updated.merchantRequestId,
        customerMessage: stk.customerMessage
      };
    } catch (error) {
      if (error instanceof ApplicationError) {
        if (error.code !== "MPESA_STK_REJECTED") {
          await this.repository.markInitiationFailed(pending.id, error.message);
        }
        throw error;
      }

      await this.repository.markInitiationFailed(pending.id, "M-Pesa initiation request failed");
      throw new ApplicationError("M-Pesa initiation request failed", "MPESA_PROVIDER_ERROR", 502);
    }
  }

  public async handleCallback(body: unknown): Promise<{ accepted: true; duplicate: boolean }> {
    const parsed = parseMpesaCallback(body);
    const donation = await this.repository.findByCheckoutRequestId(parsed.checkoutRequestId);

    if (!donation) {
      throw new ApplicationError("M-Pesa callback does not match a pending donation", "MPESA_DONATION_NOT_FOUND", 404);
    }

    const result = await this.repository.applyCallback(donation, parsed, toPrismaJson(body));

    if (result.firstSuccess) {
      await this.notifications.queue({
        type: NotificationType.DONATION,
        recipient: env.MAIL_FINANCE_TO ?? env.MAIL_ADMIN_TO ?? "finance@shilohholiness.org",
        subject: "Donation received",
        bodyPreview: `Donation ${result.donation.mpesaReceiptNumber ?? result.donation.id} received`,
        entityType: "donation",
        entityId: result.donation.id
      });
    }

    return { accepted: true, duplicate: result.duplicate };
  }

  public async adminUpdate(id: string, input: AdminDonationUpdateInput, context: AuditContext): Promise<DonationDto> {
    const existing = await this.repository.findById(id);
    if (!existing) throw new ApplicationError("Donation not found", "NOT_FOUND", 404);

    if (input.status === "RECONCILED" && existing.status !== DonationStatus.SUCCESSFUL) {
      throw new ApplicationError("Only successful donations can be reconciled", "INVALID_DONATION_TRANSITION", 409);
    }

    if (input.status === "CANCELLED" && existing.status !== DonationStatus.PENDING) {
      throw new ApplicationError("Only pending donations can be cancelled", "INVALID_DONATION_TRANSITION", 409);
    }

    const updated = await this.repository.adminUpdate(id, input);
    await this.audit.donationUpdate(context, "donation", id, auditJson(existing), auditJson(updated));
    return toDto(updated);
  }
}
