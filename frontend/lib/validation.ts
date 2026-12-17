import { z } from "zod";

export const emailSchema = z
  .email("Enter a valid email address.")
  .transform((value) => value.toLowerCase());

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.")
  .regex(/[A-Z]/, "Include at least one uppercase letter.")
  .regex(/[a-z]/, "Include at least one lowercase letter.")
  .regex(/[0-9]/, "Include at least one number.");

export function getPasswordRules(password: string) {
  return [
    {
      label: "8 to 72 characters",
      satisfied: password.length >= 8 && password.length <= 72,
    },
    {
      label: "One uppercase letter",
      satisfied: /[A-Z]/.test(password),
    },
    {
      label: "One lowercase letter",
      satisfied: /[a-z]/.test(password),
    },
    {
      label: "One number",
      satisfied: /[0-9]/.test(password),
    },
  ];
}

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please use at least 2 characters.")
    .max(60, "Please use 60 characters or fewer."),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });
