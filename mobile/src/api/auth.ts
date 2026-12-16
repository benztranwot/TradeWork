import { z } from "zod";

import { apiRequest } from "./client";

const roleSchema = z.enum(["Client", "Pro"]);

const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  displayName: z.string(),
  role: roleSchema,
});

export const sessionSchema = z.object({
  accessToken: z.string(),
  user: userSchema,
});

const emailSchema = z
  .string()
  .trim()
  .pipe(z.email("Enter a valid email address."));

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const signUpSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(80, "Use 80 characters or fewer."),
  email: emailSchema,
  password: z
    .string()
    .min(12, "Use at least 12 characters.")
    .max(128, "Use 128 characters or fewer."),
  role: roleSchema,
});

export type Role = z.infer<typeof roleSchema>;
export type User = z.infer<typeof userSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;

export async function login(input: SignInInput): Promise<Session> {
  const body = await apiRequest("/api/v1/auth/login", {
    method: "POST",
    body: input,
  });
  return sessionSchema.parse(body);
}

export async function register(input: SignUpInput): Promise<void> {
  await apiRequest("/api/v1/auth/register", { method: "POST", body: input });
}

export async function getMe(
  accessToken: string,
  signal?: AbortSignal,
): Promise<User> {
  const body = await apiRequest("/api/v1/me", { accessToken, signal });
  return userSchema.parse(body);
}
