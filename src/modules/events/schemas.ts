export const eventBodySchema = {
  type: "object",
  required: ["title", "startsAt", "location", "description"],
  additionalProperties: false,
  properties: {
    title: { type: "string", minLength: 2, maxLength: 180 },
    startsAt: { type: "string", format: "date-time" },
    endsAt: { type: ["string", "null"], format: "date-time" },
    location: { type: "string", minLength: 2, maxLength: 180 },
    description: { type: "string", minLength: 5, maxLength: 4000 },
    badge: { type: ["string", "null"], maxLength: 80 },
    imageId: { type: ["string", "null"], format: "uuid" },
    registrationEnabled: { type: "boolean" },
    capacity: { type: ["integer", "null"], minimum: 1 },
    publicationStatus: { type: "string", enum: ["DRAFT", "PUBLISHED", "ARCHIVED"] }
  }
} as const;

export const eventUpdateBodySchema = { ...eventBodySchema, required: [] } as const;

export const eventResponseDataSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    title: { type: "string" },
    startsAt: { type: "string" },
    endsAt: { type: ["string", "null"] },
    location: { type: "string" },
    description: { type: "string" },
    badge: { type: ["string", "null"] },
    imageId: { type: ["string", "null"] },
    registrationEnabled: { type: "boolean" },
    capacity: { type: ["integer", "null"] },
    publicationStatus: { type: "string" },
    createdAt: { type: "string" },
    updatedAt: { type: "string" }
  },
  required: ["id", "title", "startsAt", "endsAt", "location", "description", "badge", "imageId", "registrationEnabled", "capacity", "publicationStatus", "createdAt", "updatedAt"]
} as const;

export const eventResponseSchema = {
  type: "object",
  properties: { data: eventResponseDataSchema },
  required: ["data"]
} as const;

export const eventListResponseSchema = {
  type: "object",
  properties: {
    data: { type: "array", items: eventResponseDataSchema },
    meta: { type: "object", additionalProperties: true }
  },
  required: ["data", "meta"]
} as const;
