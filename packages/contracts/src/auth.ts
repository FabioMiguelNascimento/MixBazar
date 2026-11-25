import { z } from "zod";

/** Dados necessários para criar uma conta de cliente no Mix Bazar. */
export const signUpSchema = z.object({
  name: z.string().trim().min(2, "Name must have at least 2 characters."),
  email: z.string().trim().email("Email must be valid."),
  phone: z
    .string()
    .trim()
    .min(10, "Phone must have at least 10 characters.")
    .optional()
    .or(z.literal("")),
  password: z.string().min(8, "Password must have at least 8 characters."),
});

export type SignUpInput = z.infer<typeof signUpSchema>;

/** Dados usados no login por e-mail e senha. */
export const signInSchema = z.object({
  email: z.string().trim().email("Email must be valid."),
  password: z.string().min(1, "Password is required."),
});

export type SignInInput = z.infer<typeof signInSchema>;
