
import { z } from "zod";

// Create business information
export const createBusinessInformationSchema = z.object({
  business_story: z
    .string()
    .optional(),

  business_field: z
    .string()
    .max(100, "Bidang usaha maksimal 100 karakter")
    .optional(),

  main_products: z
    .string()
    .optional(),

  established_year: z
    .number()
    .int("Tahun pendirian harus berupa bilangan bulat")
    .min(1900, "Tahun pendirian tidak valid")
    .max(new Date().getFullYear(), "Tahun pendirian tidak boleh melebihi tahun sekarang")
    .optional(),

  average_monthly_revenue: z
    .number()
    .int("Pendapatan harus berupa bilangan bulat")
    .min(0, "Pendapatan tidak boleh negatif")
    .safe("Pendapatan terlalu besar")
    .optional(),

  employee_count: z
    .number()
    .int("Jumlah karyawan harus berupa bilangan bulat")
    .min(0, "Jumlah karyawan tidak boleh negatif")
    .optional(),

  business_goals: z
    .string()
    .optional(),
});

// Update business information
export const updateBusinessInformationSchema =
  createBusinessInformationSchema.partial();

// Types
export type CreateBusinessInformationInput = z.infer<
  typeof createBusinessInformationSchema
>;

export type UpdateBusinessInformationInput = z.infer<
  typeof updateBusinessInformationSchema
>;
