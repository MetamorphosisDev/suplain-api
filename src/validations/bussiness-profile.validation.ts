
import { z } from "zod";

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} cannot exceed ${max} characters.`)
    .optional();

const nullableText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} cannot exceed ${max} characters.`)
    .nullable()
    .optional();

const optionalUrl = (label: string) =>
  z
    .string()
    .trim()
    .url(`Enter a valid ${label} URL.`)
    .refine(
      (value) => /^https?:\/\//i.test(value),
      `The ${label} URL must start with http:// or https://.`,
    )
    .max(255, `${label} URL cannot exceed 255 characters.`)
    .nullable()
    .optional();

const timeField = z
  .string()
  .regex(
    /^([01]\d|2[0-3]):[0-5]\d$/,
    "Use 24-hour time in HH:mm format.",
  );

export const createBusinessProfileSchema = z.object({
  business_name: z
    .string()
    .trim()
    .min(1, "Business name is required.")
    .max(150, "Business name cannot exceed 150 characters."),

  business_description: z
    .string()
    .trim()
    .min(1, "Business description is required.")
    .max(2000, "Business description cannot exceed 2,000 characters."),

  business_category: z
    .string()
    .trim()
    .min(1, "Business category is required.")
    .max(100, "Business category cannot exceed 100 characters."),

  established_date: z.string().date("Enter a valid establishment date."),

  business_email: z
    .string()
    .trim()
    .email("Enter a valid business email address.")
    .max(255, "Business email cannot exceed 255 characters.")
    .nullable()
    .optional(),

  business_phone: z
    .string()
    .trim()
    .min(1, "Business phone number is required.")
    .max(20, "Business phone number cannot exceed 20 characters."),

  alternative_phone: nullableText(20, "Alternative phone number"),

  socialmedia_url: optionalUrl("social media"),

  website_url: optionalUrl("website"),

  business_logo_url: optionalUrl("business logo"),

  business_image_url: optionalUrl("business image"),

  business_address: z
    .string()
    .trim()
    .min(1, "Business address is required.")
    .max(1000, "Business address cannot exceed 1,000 characters."),

  village: z
    .string()
    .trim()
    .min(1, "Village is required.")
    .max(100, "Village cannot exceed 100 characters."),

  district: z
    .string()
    .trim()
    .min(1, "District is required.")
    .max(100, "District cannot exceed 100 characters."),

  city: z
    .string()
    .trim()
    .min(1, "City is required.")
    .max(100, "City cannot exceed 100 characters.")
    .default("Depok"),

  province: z
    .string()
    .trim()
    .min(1, "Province is required.")
    .max(100, "Province cannot exceed 100 characters.")
    .default("Jawa Barat"),

  postal_code: nullableText(10, "Postal code"),

  operating_days: nullableText(100, "Operating days"),

  opening_time: timeField.nullable().optional(),

  closing_time: timeField.nullable().optional(),

  bank_name: nullableText(50, "Bank name"),

  bank_account_number: nullableText(50, "Bank account number"),

  bank_account_holder: nullableText(150, "Bank account holder"),
});

export const updateBusinessProfileSchema = z.object({
  business_name: z
    .string()
    .trim()
    .min(1, "Business name is required.")
    .max(150, "Business name cannot exceed 150 characters.")
    .optional(),

  business_description: nullableText(2000, "Business description"),

  business_category: nullableText(100, "Business category"),

  established_date: z
    .string()
    .date("Enter a valid establishment date.")
    .nullable()
    .optional(),

  business_email: z
    .string()
    .trim()
    .email("Enter a valid business email address.")
    .max(255, "Business email cannot exceed 255 characters.")
    .nullable()
    .optional(),

  business_phone: nullableText(20, "Business phone number"),

  alternative_phone: nullableText(20, "Alternative phone number"),

  socialmedia_url: optionalUrl("social media"),

  website_url: optionalUrl("website"),

  business_logo_url: optionalUrl("business logo"),

  business_image_url: optionalUrl("business image"),

  business_address: z
    .string()
    .trim()
    .min(1, "Business address is required.")
    .max(1000, "Business address cannot exceed 1,000 characters.")
    .optional(),

  village: nullableText(100, "Village"),

  district: nullableText(100, "District"),

  city: z
    .string()
    .trim()
    .min(1, "City is required.")
    .max(100, "City cannot exceed 100 characters.")
    .optional(),

  province: z
    .string()
    .trim()
    .min(1, "Province is required.")
    .max(100, "Province cannot exceed 100 characters.")
    .optional(),

  postal_code: nullableText(10, "Postal code"),

  operating_days: nullableText(100, "Operating days"),

  opening_time: timeField.nullable().optional(),

  closing_time: timeField.nullable().optional(),

  bank_name: nullableText(50, "Bank name"),

  bank_account_number: nullableText(50, "Bank account number"),

  bank_account_holder: nullableText(150, "Bank account holder"),
});

export type CreateBusinessProfileInput = z.infer<
  typeof createBusinessProfileSchema
>;

export type BusinessProfileInput = z.infer<
  typeof updateBusinessProfileSchema
>;
