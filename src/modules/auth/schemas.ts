export const loginBodySchema = {
  type: "object",
  required: ["email", "password"],
  additionalProperties: false,
  properties: {
    email: { type: "string", format: "email" },
    password: { type: "string", minLength: 1 }
  }
} as const;

export const passwordResetRequestBodySchema = {
  type: "object",
  required: ["email"],
  additionalProperties: false,
  properties: {
    email: { type: "string", format: "email" }
  }
} as const;

export const passwordResetConfirmBodySchema = {
  type: "object",
  required: ["token", "newPassword"],
  additionalProperties: false,
  properties: {
    token: { type: "string", minLength: 32 },
    newPassword: { type: "string", minLength: 12 }
  }
} as const;

export const changePasswordBodySchema = {
  type: "object",
  required: ["currentPassword", "newPassword"],
  additionalProperties: false,
  properties: {
    currentPassword: { type: "string", minLength: 1 },
    newPassword: { type: "string", minLength: 12 }
  }
} as const;

export const authUserResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        user: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            email: { type: "string", format: "email" },
            role: { type: "string" }
          },
          required: ["id", "name", "email", "role"]
        },
        csrfToken: { type: "string" },
        expiresAt: { type: "string", format: "date-time" }
      },
      required: ["user"]
    }
  },
  required: ["data"]
} as const;

export const acceptedResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        accepted: { type: "boolean" },
        devResetToken: { type: "string" }
      },
      required: ["accepted"]
    }
  },
  required: ["data"]
} as const;

export const messageResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        message: { type: "string" }
      },
      required: ["message"]
    }
  },
  required: ["data"]
} as const;
