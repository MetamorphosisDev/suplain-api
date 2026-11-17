
import { z } from "zod";

const userRoleSchema = z.enum(["owner", "supplier"]);
const genderSchema = z.enum(["pria", "wanita", "rahasia"]).default('rahasia');

// Login
export const loginSchema = z.object({

  email: z
    .string()
    .regex(
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
      "Format email tidak valid"
    )
    .email("Email tidak valid"),


  password: z
    .string()
    .min(1, "Password wajib diisi"),
});

// Register
export const registerSchema = z.object({
  name: z
    .string()
    .min(1, "Nama wajib diisi")
    .max(150, "Nama maksimal 150 karakter"),

  email: z
    .string()
    .email("Email tidak valid"),

  password: z
    .string()
    .min(8, "Password minimal 8 karakter"),

  phone_number: z
    .string()
    .regex(/^[0-9]{10,15}$/, "Nomor telepon tidak valid")
    .optional(),

  role: userRoleSchema,
});



// Types
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;