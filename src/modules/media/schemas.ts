export const mediaListQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    page: { type: "integer", minimum: 1, default: 1 },
    pageSize: { type: "integer", minimum: 1, maximum: 100, default: 20 },
    kind: { type: "string", enum: ["IMAGE", "AUDIO", "DOCUMENT"] },
    search: { type: "string", minLength: 1, maxLength: 120 }
  }
} as const;

export const mediaResponseDataSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    kind: { type: "string" },
    originalName: { type: ["string", "null"] },
    storageProvider: { type: "string" },
    storageKey: { type: "string" },
    publicUrl: { type: "string" },
    thumbnailStorageKey: { type: ["string", "null"] },
    thumbnailUrl: { type: ["string", "null"] },
    mimeType: { type: "string" },
    sizeBytes: { type: "integer" },
    checksumSha256: { type: "string" },
    width: { type: ["integer", "null"] },
    height: { type: ["integer", "null"] },
    durationSeconds: { type: ["integer", "null"] },
    altText: { type: ["string", "null"] },
    uploadedById: { type: ["string", "null"] },
    createdAt: { type: "string" },
    updatedAt: { type: "string" }
  },
  required: [
    "id",
    "kind",
    "originalName",
    "storageProvider",
    "storageKey",
    "publicUrl",
    "thumbnailStorageKey",
    "thumbnailUrl",
    "mimeType",
    "sizeBytes",
    "checksumSha256",
    "width",
    "height",
    "durationSeconds",
    "altText",
    "uploadedById",
    "createdAt",
    "updatedAt"
  ]
} as const;

export const mediaResponseSchema = {
  type: "object",
  properties: { data: mediaResponseDataSchema },
  required: ["data"]
} as const;

export const mediaListResponseSchema = {
  type: "object",
  properties: {
    data: { type: "array", items: mediaResponseDataSchema },
    meta: { type: "object", additionalProperties: true }
  },
  required: ["data", "meta"]
} as const;
