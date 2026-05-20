export const eventRegistrationCreateBodySchema = {
  type: "object",
  required: ["eventId", "name"],
  anyOf: [{ required: ["email"] }, { required: ["phone"] }],
  additionalProperties: false,
  properties: {
    eventId: { type: "string", format: "uuid" },
    name: { type: "string", minLength: 2, maxLength: 120 },
    email: { type: "string", format: "email", maxLength: 180 },
    phone: { type: "string", minLength: 7, maxLength: 32 },
    notes: { type: "string", minLength: 2, maxLength: 2000 },
    website: { type: "string", maxLength: 200 }
  }
} as const;

export const eventRegistrationListQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    page: { type: "integer", minimum: 1, default: 1 },
    pageSize: { type: "integer", minimum: 1, maximum: 100, default: 20 },
    status: { type: "string", enum: ["NEW", "CONFIRMED", "CANCELLED", "ATTENDED", "ARCHIVED"] },
    eventId: { type: "string", format: "uuid" },
    search: { type: "string", minLength: 1, maxLength: 120 }
  }
} as const;

export const eventRegistrationUpdateBodySchema = {
  type: "object",
  required: ["status"],
  additionalProperties: false,
  properties: {
    status: { type: "string", enum: ["NEW", "CONFIRMED", "CANCELLED", "ATTENDED", "ARCHIVED"] }
  }
} as const;

export const eventRegistrationResponseDataSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    eventId: { type: "string" },
    eventTitle: { type: "string" },
    eventStartsAt: { type: "string" },
    name: { type: "string" },
    email: { type: ["string", "null"] },
    phone: { type: ["string", "null"] },
    notes: { type: ["string", "null"] },
    status: { type: "string" },
    createdAt: { type: "string" },
    updatedAt: { type: "string" },
    archivedAt: { type: ["string", "null"] }
  },
  required: ["id", "eventId", "eventTitle", "eventStartsAt", "name", "email", "phone", "notes", "status", "createdAt", "updatedAt", "archivedAt"]
} as const;

export const eventRegistrationResponseSchema = {
  type: "object",
  properties: { data: eventRegistrationResponseDataSchema },
  required: ["data"]
} as const;

export const eventRegistrationListResponseSchema = {
  type: "object",
  properties: {
    data: { type: "array", items: eventRegistrationResponseDataSchema },
    meta: { type: "object", additionalProperties: true }
  },
  required: ["data", "meta"]
} as const;

export const publicEventRegistrationAcceptedSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        id: { type: "string" },
        eventId: { type: "string" },
        status: { type: "string" },
        createdAt: { type: "string" },
        message: { type: "string" }
      },
      required: ["id", "eventId", "status", "createdAt", "message"]
    }
  },
  required: ["data"]
} as const;
