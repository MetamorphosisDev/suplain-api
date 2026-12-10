
import { z } from "zod";

const userRoleSchema = z.enum(["owner", "supplier"]);

// Login
export const loginSchema = z.object({

  email: z
    .string()
    .trim()
    .email("Enter a valid email address."),


  password: z
    .string()
    .min(1, "Password is required"),
});

// Register
export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(150, "Name cannot exceed 150 characters."),

  email: z
    .string()
    .trim()
    .email("Enter a valid email address."),

  password: z
    .string()
    .min(8, "Password must contain at least 8 characters."),

  phone_number: z
    .string()
    .trim()
    .regex(/^[0-9]{10,15}$/, "Enter a valid phone number (10–15 digits)."),

  role: userRoleSchema,
});



// Types
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;