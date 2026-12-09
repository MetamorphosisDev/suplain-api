import { z } from "zod";

// Create business information
export const createBusinessInformationSchema = z.object({
  business_story: z.string(),

  business_field: z
    .string()
    .max(100, "Bidang usaha maksimal 100 karakter"),

  main_products: z.string(),

  established_year: z
    .number()
    .int("Tahun pendirian harus berupa bilangan bulat")
    .min(1900, "Tahun pendirian tidak valid")
    .max(
      new Date().getFullYear(),
      "Tahun pendirian tidak boleh melebihi tahun sekarang"
    ),

  average_monthly_revenue: z
    .number()
    .int("Pendapatan harus berupa bilangan bulat")
    .min(0, "Pendapatan tidak boleh negatif")
    .safe("Pendapatan terlalu besar"),

  employee_count: z
    .number()
    .int("Jumlah karyawan harus berupa bilangan bulat")
    .min(0, "Jumlah karyawan tidak boleh negatif"),

  business_goals: z.string(),
});

// Type
export type CreateBusinessInformationInput = z.infer<
  typeof createBusinessInformationSchema
>;