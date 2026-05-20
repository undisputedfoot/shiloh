export const siteSettingBodySchema = {
  type: "object",
  required: ["key", "value"],
  additionalProperties: false,
  properties: {
    key: { type: "string", minLength: 2, maxLength: 120 },
    value: {},
    description: { type: "string", maxLength: 500 }
  }
} as const;

export const siteSettingUpdateBodySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    value: {},
    description: { type: ["string", "null"], maxLength: 500 }
  }
} as const;

export const siteSettingResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        id: { type: "string" },
        key: { type: "string" },
        value: {},
        description: { type: ["string", "null"] },
        createdAt: { type: "string" },
        updatedAt: { type: "string" }
      },
      required: ["id", "key", "value", "description", "createdAt", "updatedAt"]
    }
  },
  required: ["data"]
} as const;

export const siteSettingsListResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "array",
      items: siteSettingResponseSchema.properties.data
    }
  },
  required: ["data"]
} as const;
