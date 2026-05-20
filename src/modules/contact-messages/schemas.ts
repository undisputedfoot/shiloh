export const contactMessageCreateBodySchema = {
  type: "object",
  required: ["firstName", "email", "message"],
  additionalProperties: false,
  properties: {
    firstName: { type: "string", minLength: 2, maxLength: 80 },
    lastName: { type: "string", minLength: 2, maxLength: 80 },
    email: { type: "string", format: "email", maxLength: 180 },
    subject: { type: "string", minLength: 2, maxLength: 160 },
    message: { type: "string", minLength: 10, maxLength: 4000 },
    website: { type: "string", maxLength: 200 }
  }
} as const;

export const contactMessageListQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    page: { type: "integer", minimum: 1, default: 1 },
    pageSize: { type: "integer", minimum: 1, maximum: 100, default: 20 },
    status: { type: "string", enum: ["NEW", "ASSIGNED", "RESPONDED", "ARCHIVED"] },
    assignedToId: { type: "string", format: "uuid" },
    search: { type: "string", minLength: 1, maxLength: 120 }
  }
} as const;

export const contactMessageUpdateBodySchema = {
  type: "object",
  additionalProperties: false,
  minProperties: 1,
  properties: {
    status: { type: "string", enum: ["NEW", "ASSIGNED", "RESPONDED", "ARCHIVED"] },
    assignedToId: { type: ["string", "null"], format: "uuid" }
  }
} as const;

export const contactMessageResponseDataSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    firstName: { type: "string" },
    lastName: { type: ["string", "null"] },
    email: { type: "string" },
    subject: { type: ["string", "null"] },
    message: { type: "string" },
    status: { type: "string" },
    assignedToId: { type: ["string", "null"] },
    createdAt: { type: "string" },
    updatedAt: { type: "string" },
    archivedAt: { type: ["string", "null"] }
  },
  required: ["id", "firstName", "lastName", "email", "subject", "message", "status", "assignedToId", "createdAt", "updatedAt", "archivedAt"]
} as const;

export const contactMessageResponseSchema = {
  type: "object",
  properties: { data: contactMessageResponseDataSchema },
  required: ["data"]
} as const;

export const contactMessageListResponseSchema = {
  type: "object",
  properties: {
    data: { type: "array", items: contactMessageResponseDataSchema },
    meta: { type: "object", additionalProperties: true }
  },
  required: ["data", "meta"]
} as const;

export const publicContactMessageAcceptedSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        id: { type: "string" },
        status: { type: "string" },
        createdAt: { type: "string" },
        message: { type: "string" }
      },
      required: ["id", "status", "createdAt", "message"]
    }
  },
  required: ["data"]
} as const;
