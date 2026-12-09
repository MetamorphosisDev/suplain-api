
import { z } from "zod";

// Create business profile
export const createBusinessProfileSchema = z.object({
  business_name: z.string()
    .min(1, "Nama usaha wajib diisi")
    .max(150, "Nama usaha maksimal 150 karakter"),

  business_description: z.string()
    .min(1, "Deskripsi usaha wajib diisi")
    .max(2000, "Deskripsi usaha maksimal 2000 karakter"),

  business_category: z.string()
    .min(1, "Kategori usaha wajib dipilih")
    .max(100, "Kategori usaha maksimal 100 karakter"),

  established_date: z.string()
    .date("Format tanggal berdiri tidak valid"),

  business_email: z.string()
    .email("Format email usaha tidak valid")
    .max(255, "Email usaha maksimal 255 karakter"),

  business_phone: z.string()
    .min(1, "Nomor telepon usaha wajib diisi")
    .max(20, "Nomor telepon usaha maksimal 20 karakter"),

  alternative_phone: z.string()
    .max(20, "Nomor telepon alternatif maksimal 20 karakter")
    .optional(),

  socialmedia_url: z.string()
    .max(255, "URL media sosial maksimal 255 karakter")
    .optional(),

  website_url: z.string()
    .max(255, "URL website maksimal 255 karakter")
    .optional(),

  business_logo_url: z.string()
    .optional(),

  business_image_url: z.string()
    .optional(),

  // Address
  business_address: z.string()
    .min(1, "Alamat usaha wajib diisi"),

  village: z.string()
    .min(1, "Kelurahan/desa wajib diisi")
    .max(100, "Nama kelurahan/desa maksimal 100 karakter"),

  district: z.string()
    .min(1, "Kecamatan wajib diisi")
    .max(100, "Nama kecamatan maksimal 100 karakter"),

  city: z.string()
    .min(1, "Kota wajib diisi")
    .max(100, "Nama kota maksimal 100 karakter")
    .default("Depok"),

  province: z.string()
    .min(1, "Provinsi wajib diisi")
    .max(100, "Nama provinsi maksimal 100 karakter")
    .default("Jawa Barat"),

  postal_code: z.string()
    .max(10, "Kode pos maksimal 10 karakter")
    .optional(),

  // Operational information
  operating_days: z.string()
    .max(100, "Hari operasional maksimal 100 karakter")
    .optional(),

  opening_time: z.string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam buka harus HH:mm")
    .optional(),

  closing_time: z.string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam tutup harus HH:mm")
    .optional(),

  // Bank account
  bank_name: z.string()
    .max(50, "Nama bank maksimal 50 karakter")
    .optional(),

  bank_account_number: z.string()
    .max(50, "Nomor rekening maksimal 50 karakter")
    .optional(),

  bank_account_holder: z.string()
    .max(150, "Nama pemilik rekening maksimal 150 karakter")
    .optional(),
});

// Update business profile
export const updateBusinessProfileSchema =
  createBusinessProfileSchema.partial();

// Types
export type CreateBusinessProfileInput =
  z.infer<typeof createBusinessProfileSchema>;

export type BusinessProfileInput =
  z.infer<typeof updateBusinessProfileSchema>;
