const auditActionValues = [
  "LOGIN_ATTEMPT",
  "LOGIN_SUCCESS",
  "LOGIN_FAILURE",
  "LOGOUT",
  "PASSWORD_CHANGE",
  "PASSWORD_RESET",
  "CONTENT_CREATE",
  "CONTENT_UPDATE",
  "CONTENT_DELETE",
  "DONATION_UPDATE",
  "EXPORT",
  "ROLE_CHANGE",
  "MEDIA_UPLOAD",
  "SUBMISSION_UPDATE"
] as const;

export const auditLogListQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    page: { type: "integer", minimum: 1, default: 1 },
    pageSize: { type: "integer", minimum: 1, maximum: 100, default: 20 },
    action: { type: "string", enum: auditActionValues },
    entityType: { type: "string", minLength: 1, maxLength: 120 },
    entityId: { type: "string", minLength: 1, maxLength: 120 },
    userId: { type: "string", format: "uuid" },
    from: { type: "string", format: "date-time" },
    to: { type: "string", format: "date-time" }
  }
} as const;

export const auditLogExportQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    action: { type: "string", enum: auditActionValues },
    entityType: { type: "string", minLength: 1, maxLength: 120 },
    entityId: { type: "string", minLength: 1, maxLength: 120 },
    userId: { type: "string", format: "uuid" },
    from: { type: "string", format: "date-time" },
    to: { type: "string", format: "date-time" },
    limit: { type: "integer", minimum: 1, maximum: 10000 }
  }
} as const;

export const auditLogResponseDataSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    userId: { type: ["string", "null"] },
    action: { type: "string" },
    entityType: { type: "string" },
    entityId: { type: ["string", "null"] },
    beforeJson: {},
    afterJson: {},
    ipAddress: { type: ["string", "null"] },
    userAgent: { type: ["string", "null"] },
    requestId: { type: ["string", "null"] },
    createdAt: { type: "string" }
  },
  required: ["id", "userId", "action", "entityType", "entityId", "beforeJson", "afterJson", "ipAddress", "userAgent", "requestId", "createdAt"]
} as const;

export const auditLogResponseSchema = {
  type: "object",
  properties: { data: auditLogResponseDataSchema },
  required: ["data"]
} as const;

export const auditLogListResponseSchema = {
  type: "object",
  properties: {
    data: { type: "array", items: auditLogResponseDataSchema },
    meta: { type: "object", additionalProperties: true }
  },
  required: ["data", "meta"]
} as const;

export const auditLogExportResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        exportedAt: { type: "string" },
        count: { type: "integer" },
        records: { type: "array", items: auditLogResponseDataSchema }
      },
      required: ["exportedAt", "count", "records"]
    }
  },
  required: ["data"]
} as const;
