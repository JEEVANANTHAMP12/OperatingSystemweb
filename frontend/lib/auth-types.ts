export type AuthField = "name" | "email" | "password" | "confirmPassword";

export type AuthFormState = {
  error?: string;
  message?: string;
  fieldErrors?: Partial<Record<AuthField, string[]>>;
};
