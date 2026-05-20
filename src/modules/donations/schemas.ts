export const initiateDonationBodySchema = {
  type: "object",
  required: ["amount", "phone"],
  additionalProperties: false,
  properties: {
    amount: { type: "integer", minimum: 1, maximum: 1000000 },
    phone: { type: "string", minLength: 9, maxLength: 20 },
    donorName: { type: "string", minLength: 2, maxLength: 120 },
    purpose: { type: "string", minLength: 2, maxLength: 160 },
    website: { type: "string", maxLength: 200 }
  }
} as const;

export const donationListQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    page: { type: "integer", minimum: 1, default: 1 },
    pageSize: { type: "integer", minimum: 1, maximum: 100, default: 20 },
    status: { type: "string", enum: ["PENDING", "SUCCESSFUL", "FAILED", "CANCELLED", "RECONCILED"] },
    search: { type: "string", minLength: 1, maxLength: 120 }
  }
} as const;

export const adminDonationUpdateBodySchema = {
  type: "object",
  required: ["status"],
  additionalProperties: false,
  properties: {
    status: { type: "string", enum: ["RECONCILED", "CANCELLED"] },
    failedReason: { type: "string", minLength: 2, maxLength: 500 },
    reconciliationNote: { type: "string", minLength: 2, maxLength: 2000 }
  }
} as const;

export const expireStaleDonationsBodySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    olderThanMinutes: { type: "integer", minimum: 1, maximum: 1440 }
  }
} as const;

export const mpesaStatusQueryBodySchema = {
  type: "object",
  additionalProperties: false,
  properties: {}
} as const;

export const donationResponseDataSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    amount: { type: "string" },
    currency: { type: "string" },
    phone: { type: "string" },
    donorName: { type: ["string", "null"] },
    purpose: { type: ["string", "null"] },
    provider: { type: "string" },
    status: { type: "string" },
    merchantRequestId: { type: ["string", "null"] },
    checkoutRequestId: { type: ["string", "null"] },
    mpesaReceiptNumber: { type: ["string", "null"] },
    failedReason: { type: ["string", "null"] },
    reconciliationNote: { type: ["string", "null"] },
    paidAt: { type: ["string", "null"] },
    reconciledAt: { type: ["string", "null"] },
    createdAt: { type: "string" },
    updatedAt: { type: "string" }
  },
  required: [
    "id",
    "amount",
    "currency",
    "phone",
    "donorName",
    "purpose",
    "provider",
    "status",
    "merchantRequestId",
    "checkoutRequestId",
    "mpesaReceiptNumber",
    "failedReason",
    "reconciliationNote",
    "paidAt",
    "reconciledAt",
    "createdAt",
    "updatedAt"
  ]
} as const;

export const donationResponseSchema = {
  type: "object",
  properties: { data: donationResponseDataSchema },
  required: ["data"]
} as const;

export const mpesaStatusQueryResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        donation: donationResponseDataSchema,
        provider: {
          type: "object",
          properties: {
            merchantRequestId: { type: ["string", "null"] },
            checkoutRequestId: { type: ["string", "null"] },
            responseCode: { type: "string" },
            responseDescription: { type: "string" },
            resultCode: { type: ["integer", "null"] },
            resultDesc: { type: ["string", "null"] }
          },
          required: [
            "merchantRequestId",
            "checkoutRequestId",
            "responseCode",
            "responseDescription",
            "resultCode",
            "resultDesc"
          ]
        }
      },
      required: ["donation", "provider"]
    }
  },
  required: ["data"]
} as const;

export const expireStaleDonationsResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        expired: { type: "integer" },
        olderThanMinutes: { type: "integer" }
      },
      required: ["expired", "olderThanMinutes"]
    }
  },
  required: ["data"]
} as const;

export const donationListResponseSchema = {
  type: "object",
  properties: {
    data: { type: "array", items: donationResponseDataSchema },
    meta: { type: "object", additionalProperties: true }
  },
  required: ["data", "meta"]
} as const;

export const mpesaReadinessResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        environment: { type: "string" },
        callbackUrl: { type: ["string", "null"] },
        publicCallbackUrl: { type: "string" },
        shortcodeConfigured: { type: "boolean" },
        consumerKeyConfigured: { type: "boolean" },
        consumerSecretConfigured: { type: "boolean" },
        passkeyConfigured: { type: "boolean" },
        readyForStkPush: { type: "boolean" },
        readyForProductionCallback: { type: "boolean" }
      },
      required: [
        "environment",
        "callbackUrl",
        "publicCallbackUrl",
        "shortcodeConfigured",
        "consumerKeyConfigured",
        "consumerSecretConfigured",
        "passkeyConfigured",
        "readyForStkPush",
        "readyForProductionCallback"
      ]
    }
  },
  required: ["data"]
} as const;

export const initiateDonationResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        id: { type: "string" },
        status: { type: "string" },
        checkoutRequestId: { type: ["string", "null"] },
        merchantRequestId: { type: ["string", "null"] },
        customerMessage: { type: ["string", "null"] }
      },
      required: ["id", "status", "checkoutRequestId", "merchantRequestId", "customerMessage"]
    }
  },
  required: ["data"]
} as const;

export const mpesaCallbackBodySchema = {
  type: "object",
  additionalProperties: true
} as const;

export const callbackAcceptedResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        accepted: { type: "boolean" },
        duplicate: { type: "boolean" }
      },
      required: ["accepted"]
    }
  },
  required: ["data"]
} as const;
