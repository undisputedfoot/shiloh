const userRoleValues = ["SUPER_ADMIN", "EDITOR", "FINANCE", "PRAYER_TEAM", "VIEWER"] as const;

const userDataSchema = {
  type: "object",
  properties: {
    id: { type: "string", format: "uuid" },
    name: { type: "string" },
    email: { type: "string", format: "email" },
    role: { type: "string", enum: userRoleValues },
    isActive: { type: "boolean" },
    lastLoginAt: { type: "string", format: "date-time", nullable: true },
    createdAt: { type: "string", format: "date-time" },
    updatedAt: { type: "string", format: "date-time" }
  },
  required: ["id", "name", "email", "role", "isActive", "lastLoginAt", "createdAt", "updatedAt"]
} as const;

export const userListQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    page: { type: "integer", minimum: 1, default: 1 },
    pageSize: { type: "integer", minimum: 1, maximum: 100, default: 20 },
    role: { type: "string", enum: userRoleValues },
    isActive: { type: "boolean" },
    search: { type: "string" }
  }
} as const;

export const userBodySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 2, maxLength: 160 },
    email: { type: "string", format: "email", maxLength: 254 },
    password: { type: "string", minLength: 12, maxLength: 128 },
    role: { type: "string", enum: userRoleValues },
    isActive: { type: "boolean" }
  },
  required: ["name", "email", "password", "role"]
} as const;

export const userUpdateBodySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 2, maxLength: 160 },
    email: { type: "string", format: "email", maxLength: 254 },
    role: { type: "string", enum: userRoleValues },
    isActive: { type: "boolean" }
  }
} as const;

export const userPasswordResetBodySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    newPassword: { type: "string", minLength: 12, maxLength: 128 },
    revokeSessions: { type: "boolean", default: true }
  },
  required: ["newPassword"]
} as const;

export const userResponseSchema = {
  type: "object",
  properties: {
    data: userDataSchema
  },
  required: ["data"]
} as const;

export const userListResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "array",
      items: userDataSchema
    },
    meta: {
      type: "object",
      properties: {
        page: { type: "integer" },
        pageSize: { type: "integer" },
        total: { type: "integer" },
        totalPages: { type: "integer" }
      },
      required: ["page", "pageSize", "total", "totalPages"]
    }
  },
  required: ["data", "meta"]
} as const;
