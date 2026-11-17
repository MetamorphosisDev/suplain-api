
import { z } from "zod";

// Create business profile
export const createBusinessProfileSchema = z.object({
  business_name: z
    .string()
    .min(1, "Nama usaha wajib diisi")
    .max(100, "Nama usaha maksimal 100 karakter"),

  business_description: z
    .string()
    .max(500, "Deskripsi usaha maksimal 500 karakter")
    .optional(),

  business_type: z
    .string()
    .max(50, "Jenis usaha maksimal 50 karakter")
    .optional(),

  business_category: z
    .string()
    .max(50, "Kategori usaha maksimal 50 karakter")
    .optional(),

  established_date: z
    .iso
    .date("Format tanggal pendirian tidak valid")
    .optional(),

  business_email: z
    .string()
    .email("Email usaha tidak valid")
    .max(100, "Email usaha maksimal 100 karakter")
    .optional(),

  business_phone: z
    .string()
    .regex(/^[0-9]{10,15}$/, "Nomor telepon usaha tidak valid")
    .optional(),

  website_url: z
    .string()
    .url("URL website tidak valid")
    .max(255, "URL website maksimal 255 karakter")
    .optional(),

  business_logo_url: z
    .string()
    .url("URL logo tidak valid")
    .max(255, "URL logo maksimal 255 karakter")
    .optional(),

  business_image_url: z
    .string()
    .url("URL foto usaha tidak valid")
    .optional(),

  business_address: z
    .string()
    .min(15, "Alamat harus lengkap")
    .max(255, "Alamat usaha maksimal 255 karakter"),

  village: z
    .string()
    .max(50, "Kelurahan maksimal 50 karakter")
    .optional(),

  district: z
    .string()
    .max(50, "Kecamatan maksimal 50 karakter")
    .optional(),

  city: z
    .string()
    .max(50, "Kota maksimal 50 karakter")
    .default("Depok"),

  province: z
    .string()
    .max(50, "Provinsi maksimal 50 karakter")
    .default("Jawa Barat"),

  postal_code: z
    .string()
    .regex(/^[0-9]{5}$/, "Kode pos harus terdiri dari 5 digit")
    .optional(),
});

export const updateBusinessProfileSchema =
  createBusinessProfileSchema.partial();

export type CreateBusinessProfileInput = z.infer<
  typeof createBusinessProfileSchema
>;

export type UpdateBusinessProfileInput = z.infer<
  typeof updateBusinessProfileSchema
>;
