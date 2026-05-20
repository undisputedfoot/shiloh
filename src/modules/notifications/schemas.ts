export const notificationListQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    page: { type: "integer", minimum: 1, default: 1 },
    pageSize: { type: "integer", minimum: 1, maximum: 100, default: 20 },
    status: { type: "string", enum: ["PENDING", "SENT", "FAILED"] },
    type: { type: "string", enum: ["PRAYER_REQUEST", "CONTACT_MESSAGE", "DONATION", "PASSWORD_RESET", "EVENT_REG"] },
    search: { type: "string", minLength: 1, maxLength: 120 }
  }
} as const;

export const processNotificationsBodySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    limit: { type: "integer", minimum: 1, maximum: 100 }
  }
} as const;

export const testNotificationBodySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    recipient: { type: "string", format: "email", maxLength: 254 },
    subject: { type: "string", minLength: 3, maxLength: 160 },
    message: { type: "string", minLength: 3, maxLength: 1000 }
  },
  required: ["recipient"]
} as const;

export const notificationResponseDataSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    type: { type: "string" },
    recipient: { type: "string" },
    subject: { type: "string" },
    bodyPreview: { type: ["string", "null"] },
    status: { type: "string" },
    attemptCount: { type: "integer" },
    lastError: { type: ["string", "null"] },
    provider: { type: ["string", "null"] },
    entityType: { type: ["string", "null"] },
    entityId: { type: ["string", "null"] },
    sentAt: { type: ["string", "null"] },
    failedAt: { type: ["string", "null"] },
    createdAt: { type: "string" },
    updatedAt: { type: "string" }
  },
  required: [
    "id",
    "type",
    "recipient",
    "subject",
    "bodyPreview",
    "status",
    "attemptCount",
    "lastError",
    "provider",
    "entityType",
    "entityId",
    "sentAt",
    "failedAt",
    "createdAt",
    "updatedAt"
  ]
} as const;

export const notificationResponseSchema = {
  type: "object",
  properties: { data: notificationResponseDataSchema },
  required: ["data"]
} as const;

export const notificationListResponseSchema = {
  type: "object",
  properties: {
    data: { type: "array", items: notificationResponseDataSchema },
    meta: { type: "object", additionalProperties: true }
  },
  required: ["data", "meta"]
} as const;

export const processNotificationsResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        processed: { type: "integer" },
        sent: { type: "integer" },
        failed: { type: "integer" }
      },
      required: ["processed", "sent", "failed"]
    }
  },
  required: ["data"]
} as const;

export const testNotificationResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        providerConfigured: { type: "boolean" },
        notification: notificationResponseDataSchema
      },
      required: ["providerConfigured", "notification"]
    }
  },
  required: ["data"]
} as const;
