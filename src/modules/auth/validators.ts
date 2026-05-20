import { z } from "zod";

export const strongPasswordSchema = z
  .string()
  .min(12, "Password must be at least 12 characters")
  .regex(/[a-z]/, "Password must include a lowercase letter")
  .regex(/[A-Z]/, "Password must include an uppercase letter")
  .regex(/[0-9]/, "Password must include a number")
  .regex(/[^a-zA-Z0-9]/, "Password must include a symbol");

export const loginValidator = z.object({
  email: z.string().email().transform((value) => value.toLowerCase()),
  password: z.string().min(1, "Password is required")
});

export const passwordResetRequestValidator = z.object({
  email: z.string().email().transform((value) => value.toLowerCase())
});

export const passwordResetConfirmValidator = z.object({
  token: z.string().min(32, "Reset token is invalid"),
  newPassword: strongPasswordSchema
});

export const changePasswordValidator = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: strongPasswordSchema
});

export type LoginBody = z.infer<typeof loginValidator>;
export type PasswordResetRequestBody = z.infer<typeof passwordResetRequestValidator>;
export type PasswordResetConfirmBody = z.infer<typeof passwordResetConfirmValidator>;
export type ChangePasswordBody = z.infer<typeof changePasswordValidator>;
