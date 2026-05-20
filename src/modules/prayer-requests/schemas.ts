export const prayerRequestCreateBodySchema = {
  type: "object",
  required: ["firstName", "requestText"],
  additionalProperties: false,
  properties: {
    firstName: { type: "string", minLength: 2, maxLength: 80 },
    email: { type: "string", format: "email", maxLength: 180 },
    category: { type: "string", minLength: 2, maxLength: 80 },
    requestText: { type: "string", minLength: 10, maxLength: 4000 },
    isConfidential: { type: "boolean" },
    wantsContact: { type: "boolean" },
    website: { type: "string", maxLength: 200 }
  }
} as const;

export const prayerRequestListQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    page: { type: "integer", minimum: 1, default: 1 },
    pageSize: { type: "integer", minimum: 1, maximum: 100, default: 20 },
    status: { type: "string", enum: ["NEW", "PRAYING", "CONTACTED", "ARCHIVED"] },
    assignedToId: { type: "string", format: "uuid" },
    search: { type: "string", minLength: 1, maxLength: 120 }
  }
} as const;

export const prayerRequestUpdateBodySchema = {
  type: "object",
  additionalProperties: false,
  minProperties: 1,
  properties: {
    status: { type: "string", enum: ["NEW", "PRAYING", "CONTACTED", "ARCHIVED"] },
    assignedToId: { type: ["string", "null"], format: "uuid" }
  }
} as const;

export const prayerRequestResponseDataSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    firstName: { type: "string" },
    email: { type: ["string", "null"] },
    category: { type: ["string", "null"] },
    requestText: { type: "string" },
    isConfidential: { type: "boolean" },
    wantsContact: { type: "boolean" },
    status: { type: "string" },
    assignedToId: { type: ["string", "null"] },
    createdAt: { type: "string" },
    updatedAt: { type: "string" },
    archivedAt: { type: ["string", "null"] }
  },
  required: [
    "id",
    "firstName",
    "email",
    "category",
    "requestText",
    "isConfidential",
    "wantsContact",
    "status",
    "assignedToId",
    "createdAt",
    "updatedAt",
    "archivedAt"
  ]
} as const;

export const prayerRequestResponseSchema = {
  type: "object",
  properties: { data: prayerRequestResponseDataSchema },
  required: ["data"]
} as const;

export const prayerRequestListResponseSchema = {
  type: "object",
  properties: {
    data: { type: "array", items: prayerRequestResponseDataSchema },
    meta: { type: "object", additionalProperties: true }
  },
  required: ["data", "meta"]
} as const;

export const publicPrayerRequestAcceptedSchema = {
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
