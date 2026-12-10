import { z } from "zod";

export const createBusinessInformationSchema = z.object({
  business_story: z
    .string()
    .trim()
    .min(1, "Business story is required.")
    .max(2000, "Business story cannot exceed 2,000 characters."),

  business_field: z
    .string()
    .trim()
    .min(1, "Business field is required.")
    .max(100, "Business field cannot exceed 100 characters."),

  main_products: z
    .string()
    .trim()
    .min(1, "Main products are required.")
    .max(1000, "Main products cannot exceed 1,000 characters."),

  established_year: z
    .number()
    .int("Establishment year must be an integer.")
    .min(1900, "Enter a valid establishment year.")
    .max(new Date().getFullYear(), "Establishment year cannot be in the future."),

  average_monthly_revenue: z
    .number()
    .int("Monthly revenue must be an integer.")
    .min(0, "Monthly revenue cannot be negative.")
    .safe("Monthly revenue is too large."),

  employee_count: z
    .number()
    .int("Employee count must be an integer.")
    .min(0, "Employee count cannot be negative.")
    .max(1000000, "Employee count is too large."),

  business_goals: z
    .string()
    .trim()
    .min(1, "Business goals are required.")
    .max(1000, "Business goals cannot exceed 1,000 characters."),
});

export type CreateBusinessInformationInput = z.infer<
  typeof createBusinessInformationSchema
>;
