
import { z } from "zod";

// Stock movement type
const stockMovementType = z.enum(
  ["initial", "restock", "adjustment", "order", "cancellation"],
  "Jenis perubahan stok tidak valid"
);

// Create stock movement
export const createStockMovementSchema = z.object({
  product_code: z
    .string()
    .min(1, "Produk wajib dipilih")
    .max(20, "Kode produk tidak valid"),

  movement_type: stockMovementType,

  quantity_change: z
    .number()
    .refine((value) => value !== 0, "Perubahan stok tidak boleh 0")
    .max(999999999.999, "Perubahan stok terlalu besar")
    .min(-999999999.999, "Perubahan stok terlalu kecil"),

  order_id: z
    .number()
    .int("ID pesanan tidak valid")
    .positive("ID pesanan tidak valid")
    .optional(),

  note: z
    .string()
    .max(500, "Catatan maksimal 500 karakter")
    .optional(),
});

// Types
export type CreateStockMovementInput = z.infer<
  typeof createStockMovementSchema
>;
