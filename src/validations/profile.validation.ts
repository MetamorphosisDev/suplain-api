
import { z } from "zod";

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} cannot exceed ${max} characters.`)
    .nullable()
    .optional();

const cityField = z.literal("Depok").default("Depok");

const provinceField = z.literal("Jawa Barat").default("Jawa Barat");

export const createProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(150, "Name cannot exceed 150 characters."),

  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(255, "Email cannot exceed 255 characters."),

  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required.")
    .max(20, "Phone number cannot exceed 20 characters."),

  address: optionalText(1000, "Address"),

  village: optionalText(100, "Village"),

  district: optionalText(100, "District"),

  city: cityField,

  province: provinceField,
});

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(150, "Name cannot exceed 150 characters.")
    .optional(),

  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(255, "Email cannot exceed 255 characters.")
    .optional(),

  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required.")
    .max(20, "Phone number cannot exceed 20 characters.")
    .optional(),

  address: optionalText(1000, "Address"),

  village: optionalText(100, "Village"),

  district: optionalText(100, "District"),

  city: z.literal("Depok").optional(),

  province: z.literal("Jawa Barat").optional(),
});

export type CreateProfileInput = z.infer<typeof createProfileSchema>;

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
