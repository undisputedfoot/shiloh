export const leaderBodySchema = {
  type: "object",
  required: ["name", "title"],
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 2, maxLength: 160 },
    title: { type: "string", minLength: 2, maxLength: 160 },
    bio: { type: ["string", "null"], maxLength: 5000 },
    ministryArea: { type: ["string", "null"], maxLength: 160 },
    photoId: { type: ["string", "null"], format: "uuid" },
    sortOrder: { type: "integer", minimum: 0 },
    publicationStatus: { type: "string", enum: ["DRAFT", "PUBLISHED", "ARCHIVED"] }
  }
} as const;

export const leaderUpdateBodySchema = { ...leaderBodySchema, required: [] } as const;

export const leaderResponseDataSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    name: { type: "string" },
    title: { type: "string" },
    bio: { type: ["string", "null"] },
    ministryArea: { type: ["string", "null"] },
    photoId: { type: ["string", "null"] },
    photo: { type: ["object", "null"], additionalProperties: true },
    sortOrder: { type: "integer" },
    publicationStatus: { type: "string" },
    createdAt: { type: "string" },
    updatedAt: { type: "string" }
  },
  required: ["id", "name", "title", "bio", "ministryArea", "photoId", "photo", "sortOrder", "publicationStatus", "createdAt", "updatedAt"]
} as const;

export const leaderResponseSchema = { type: "object", properties: { data: leaderResponseDataSchema }, required: ["data"] } as const;
export const leaderListResponseSchema = {
  type: "object",
  properties: { data: { type: "array", items: leaderResponseDataSchema }, meta: { type: "object", additionalProperties: true } },
  required: ["data", "meta"]
} as const;
