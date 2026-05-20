import type { DonationStatus, PaymentProvider } from "@prisma/client";

export interface DonationDto {
  id: string;
  amount: string;
  currency: string;
  phone: string;
  donorName: string | null;
  purpose: string | null;
  provider: PaymentProvider;
  status: DonationStatus;
  merchantRequestId: string | null;
  checkoutRequestId: string | null;
  mpesaReceiptNumber: string | null;
  failedReason: string | null;
  reconciliationNote: string | null;
  paidAt: string | null;
  reconciledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DonationListQuery {
  page: number;
  pageSize: number;
  status?: DonationStatus | undefined;
  search?: string | undefined;
}

export interface InitiateDonationInput {
  amount: number;
  phone: string;
  donorName?: string | undefined;
  purpose?: string | undefined;
  website?: string | undefined;
}

export interface InitiateDonationResult {
  id: string;
  status: DonationStatus;
  checkoutRequestId: string | null;
  merchantRequestId: string | null;
  customerMessage: string | null;
}

export interface AdminDonationUpdateInput {
  status: "RECONCILED" | "CANCELLED";
  failedReason?: string | undefined;
  reconciliationNote?: string | undefined;
}

export interface MpesaStatusQueryDto {
  donation: DonationDto;
  provider: {
    merchantRequestId: string | null;
    checkoutRequestId: string | null;
    responseCode: string;
    responseDescription: string;
    resultCode: number | null;
    resultDesc: string | null;
  };
}

export interface ExpireStaleDonationsInput {
  olderThanMinutes?: number | undefined;
}

export interface MpesaReadinessDto {
  environment: string;
  callbackUrl: string | null;
  publicCallbackUrl: string;
  shortcodeConfigured: boolean;
  consumerKeyConfigured: boolean;
  consumerSecretConfigured: boolean;
  passkeyConfigured: boolean;
  readyForStkPush: boolean;
  readyForProductionCallback: boolean;
}
