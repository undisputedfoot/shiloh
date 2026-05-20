export const errorResponseSchema = {
  type: "object",
  properties: {
    error: {
      type: "object",
      properties: {
        code: { type: "string" },
        message: { type: "string" },
        fields: { type: "object", additionalProperties: true }
      },
      required: ["code", "message"]
    }
  },
  required: ["error"]
} as const;

export const idParamSchema = {
  type: "object",
  required: ["id"],
  additionalProperties: false,
  properties: {
    id: { type: "string", format: "uuid" }
  }
} as const;

export const paginationQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    page: { type: "integer", minimum: 1, default: 1 },
    pageSize: { type: "integer", minimum: 1, maximum: 100, default: 20 },
    publicationStatus: { type: "string", enum: ["DRAFT", "PUBLISHED", "ARCHIVED"] },
    search: { type: "string" },
    category: { type: "string" }
  }
} as const;

export const deletedResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        deleted: { type: "boolean" }
      },
      required: ["deleted"]
    }
  },
  required: ["data"]
} as const;
