export const serviceBodySchema = {
  type: "object",
  required: ["day", "name", "time", "description"],
  additionalProperties: false,
  properties: {
    day: { type: "string", minLength: 2, maxLength: 32 },
    name: { type: "string", minLength: 2, maxLength: 160 },
    time: { type: "string", minLength: 2, maxLength: 80 },
    description: { type: "string", minLength: 5, maxLength: 2000 },
    sortOrder: { type: "integer", minimum: 0 },
    publicationStatus: { type: "string", enum: ["DRAFT", "PUBLISHED", "ARCHIVED"] }
  }
} as const;

export const serviceUpdateBodySchema = {
  ...serviceBodySchema,
  required: []
} as const;

export const serviceResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        id: { type: "string" },
        day: { type: "string" },
        name: { type: "string" },
        time: { type: "string" },
        description: { type: "string" },
        sortOrder: { type: "integer" },
        publicationStatus: { type: "string" },
        createdAt: { type: "string" },
        updatedAt: { type: "string" }
      },
      required: ["id", "day", "name", "time", "description", "sortOrder", "publicationStatus", "createdAt", "updatedAt"]
    }
  },
  required: ["data"]
} as const;

export const serviceListResponseSchema = {
  type: "object",
  properties: {
    data: { type: "array", items: serviceResponseSchema.properties.data },
    meta: { type: "object", additionalProperties: true }
  },
  required: ["data", "meta"]
} as const;
