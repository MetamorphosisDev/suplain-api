
import { z } from "zod";

// Create product
export const createProductSchema = z.object({
  category_id: z
    .number()
    .int("Kategori tidak valid")
    .positive("Kategori wajib dipilih"),

  unit_id: z
    .number()
    .int("Satuan tidak valid")
    .positive("Satuan wajib dipilih"),

  name: z
    .string()
    .trim()
    .min(1, "Nama produk wajib diisi")
    .max(150, "Nama produk maksimal 150 karakter"),

  description: z
    .string()
    .trim()
    .min(1, "Deskripsi produk wajib diisi")
    .max(1000, "Deskripsi produk maksimal 1000 karakter"),

  price: z
    .number()
    .int("Harga harus berupa bilangan bulat")
    .min(0, "Harga tidak boleh negatif"),

  stock: z
    .number()
    .min(0, "Stok tidak boleh negatif")
    .default(0),

  minimum_order_quantity: z
    .number()
    .positive("Minimum pemesanan harus lebih dari 0")
    .default(1),

  image_url: z
    .string()
    .url("URL gambar produk tidak valid")
    .optional(),

  is_available: z
    .boolean()
    .default(true),
});

// Update product
export const updateProductSchema = z.object({
  category_id: createProductSchema.shape.category_id.optional(),

  unit_id: createProductSchema.shape.unit_id.optional(),

  name: createProductSchema.shape.name.optional(),

  // Update allows an empty description.
  description: z
    .string()
    .trim()
    .max(1000, "Deskripsi produk maksimal 1000 karakter")
    .optional(),

  price: createProductSchema.shape.price.optional(),

  stock: z
    .number()
    .min(0, "Stok tidak boleh negatif")
    .optional(),

  minimum_order_quantity:
    createProductSchema.shape.minimum_order_quantity.optional(),

  image_url: createProductSchema.shape.image_url.optional(),

  is_available: createProductSchema.shape.is_available.optional(),
});

// Update product stock
export const updateProductStockSchema = z.object({
  stock: z
    .number()
    .min(0, "Stok tidak boleh negatif"),
});

// Types
export type CreateProductInput = z.infer<
  typeof createProductSchema
>;

export type UpdateProductInput = z.infer<
  typeof updateProductSchema
>;

export type UpdateProductStockInput = z.infer<
  typeof updateProductStockSchema
>;
