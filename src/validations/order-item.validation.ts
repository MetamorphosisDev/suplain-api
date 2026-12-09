
import { z } from "zod";

// Create order item
export const createOrderItemSchema = z.object({
  product_code: z
    .string()
    .min(1, "Produk wajib dipilih")
    .max(20, "Kode produk tidak valid"),

  quantity: z
    .number()
    .positive("Jumlah pesanan harus lebih dari 0")
    .max(999999999.999, "Jumlah pesanan terlalu besar")
    .refine(
      (value) => Number(value.toFixed(3)) === value,
      "Jumlah pesanan maksimal 3 angka desimal"
    ),
});

// Create multiple order items
export const createOrderItemsSchema = z.object({
  items: z
    .array(createOrderItemSchema)
    .min(1, "Pesanan minimal harus memiliki 1 produk"),
});

// Update order item quantity
export const updateOrderItemSchema = z.object({
  quantity: z
    .number()
    .positive("Jumlah pesanan harus lebih dari 0")
    .max(999999999.999, "Jumlah pesanan terlalu besar")
    .refine(
      (value) => Number(value.toFixed(3)) === value,
      "Jumlah pesanan maksimal 3 angka desimal"
    ),
});

// Types
export type CreateOrderItemInput = z.infer<
  typeof createOrderItemSchema
>;

export type CreateOrderItemsInput = z.infer<
  typeof createOrderItemsSchema
>;

export type UpdateOrderItemInput = z.infer<
  typeof updateOrderItemSchema
>;
