
import { z } from "zod";

export const createProfileSchema = z.object({
  name: z.string()
    .min(1, "Nama wajib diisi")
    .max(150, "Nama maksimal 150 karakter"),

  email: z.string()
    .min(1, "Email wajib diisi")
    .email("Format email tidak valid")
    .max(255, "Email maksimal 255 karakter"),

  phone: z.string()
    .min(1, "Nomor telepon wajib diisi")
    .max(20, "Nomor telepon maksimal 20 karakter"),

  birth_date: z.string()
    .date("Format tanggal lahir tidak valid")
    .nullable()
    .optional(),

  address: z.string()
    .max(1000, "Alamat maksimal 1000 karakter")
    .nullable()
    .optional(),

  village: z.string()
    .max(100, "Nama kelurahan/desa maksimal 100 karakter")
    .nullable()
    .optional(),

  district: z.string()
    .max(100, "Nama kecamatan maksimal 100 karakter")
    .nullable()
    .optional(),

  city: z.string()
    .max(100, "Nama kota maksimal 100 karakter")
    .optional(),

  province: z.string()
    .max(100, "Nama provinsi maksimal 100 karakter")
    .optional(),

  postal_code: z.string()
    .max(10, "Kode pos maksimal 10 karakter")
    .nullable()
    .optional(),
});

export const updateProfileSchema = createProfileSchema;

export type CreateProfileInput = z.infer<typeof createProfileSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
