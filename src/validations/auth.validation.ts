import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter"),
});

export const registerSchema = z.object({
  username: z
    .string()
    .min(3, "Username minimal 3 karakter")
    .max(18, "Username maksimal 18 karakter"),

  email: z
    .string()
    .email("Email tidak valid"),

  password: z
    .string()
    .min(8, "Password minimal 8 karakter"),

  gender: z
    .enum(["pria", "wanita", "rahasia"])
    .default("rahasia"),

  phone_number: z
    .string()
    .regex(/^[0-9]{10,15}$/, "Nomor telepon tidak valid")
    .optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;