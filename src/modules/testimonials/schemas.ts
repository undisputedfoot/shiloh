export const testimonialBodySchema = {
  type: "object",
  required: ["authorName", "text"],
  additionalProperties: false,
  properties: {
    authorName: { type: "string", minLength: 2, maxLength: 120 },
    memberSince: { type: ["string", "null"], maxLength: 20 },
    text: { type: "string", minLength: 5, maxLength: 4000 },
    publicationStatus: { type: "string", enum: ["DRAFT", "PUBLISHED", "ARCHIVED"] }
  }
} as const;

export const testimonialUpdateBodySchema = { ...testimonialBodySchema, required: [] } as const;

export const testimonialResponseDataSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    authorName: { type: "string" },
    memberSince: { type: ["string", "null"] },
    text: { type: "string" },
    publicationStatus: { type: "string" },
    createdAt: { type: "string" },
    updatedAt: { type: "string" }
  },
  required: ["id", "authorName", "memberSince", "text", "publicationStatus", "createdAt", "updatedAt"]
} as const;

export const testimonialResponseSchema = { type: "object", properties: { data: testimonialResponseDataSchema }, required: ["data"] } as const;
export const testimonialListResponseSchema = {
  type: "object",
  properties: { data: { type: "array", items: testimonialResponseDataSchema }, meta: { type: "object", additionalProperties: true } },
  required: ["data", "meta"]
} as const;
