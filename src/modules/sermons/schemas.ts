export const sermonBodySchema = {
  type: "object",
  required: ["title", "speaker", "categoryId"],
  additionalProperties: false,
  properties: {
    title: { type: "string", minLength: 2, maxLength: 180 },
    speaker: { type: "string", minLength: 2, maxLength: 120 },
    preachedAt: { type: ["string", "null"], format: "date-time" },
    durationSeconds: { type: ["integer", "null"], minimum: 1 },
    categoryId: { type: "string", format: "uuid" },
    description: { type: ["string", "null"], maxLength: 4000 },
    videoUrl: { type: ["string", "null"], format: "uri" },
    audioMediaId: { type: ["string", "null"], format: "uuid" },
    thumbnailId: { type: ["string", "null"], format: "uuid" },
    publicationStatus: { type: "string", enum: ["DRAFT", "PUBLISHED", "ARCHIVED"] }
  }
} as const;

export const sermonUpdateBodySchema = { ...sermonBodySchema, required: [] } as const;

export const sermonResponseDataSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    title: { type: "string" },
    speaker: { type: "string" },
    preachedAt: { type: ["string", "null"] },
    durationSeconds: { type: ["integer", "null"] },
    category: {
      type: "object",
      properties: { id: { type: "string" }, name: { type: "string" }, slug: { type: "string" } },
      required: ["id", "name", "slug"]
    },
    description: { type: ["string", "null"] },
    videoUrl: { type: ["string", "null"] },
    audioMediaId: { type: ["string", "null"] },
    audioMedia: { type: ["object", "null"], additionalProperties: true },
    thumbnailId: { type: ["string", "null"] },
    thumbnail: { type: ["object", "null"], additionalProperties: true },
    publicationStatus: { type: "string" },
    createdAt: { type: "string" },
    updatedAt: { type: "string" }
  },
  required: ["id", "title", "speaker", "preachedAt", "durationSeconds", "category", "description", "videoUrl", "audioMediaId", "audioMedia", "thumbnailId", "thumbnail", "publicationStatus", "createdAt", "updatedAt"]
} as const;

export const sermonResponseSchema = { type: "object", properties: { data: sermonResponseDataSchema }, required: ["data"] } as const;
export const sermonListResponseSchema = {
  type: "object",
  properties: { data: { type: "array", items: sermonResponseDataSchema }, meta: { type: "object", additionalProperties: true } },
  required: ["data", "meta"]
} as const;
