
import { z } from "zod";

// create order
export const createOrderSchema = z.object({
  supplier_id: z.string().uuid("Pemasok tidak valid"),

  notes: z.string().optional(),

  items: z
    .array(
      z.object({
        product_code: z
          .string()
          .min(1, "Kode produk wajib diisi"),

        quantity: z
          .number()
          .positive("Jumlah harus lebih dari 0"),
      })
    )
    .min(1, "Pesanan minimal memiliki 1 produk"),
});

// update order status
export const updateOrderStatusSchema = z.enum(
  ["confirmed", "rejected", "completed"],
  "Status pesanan tidak valid"
);

// update order notes
export const updateOrderNotesSchema = z.object({
  notes: z.string().optional(),
});

// types
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export type UpdateOrderStatusInput = z.infer<
  typeof updateOrderStatusSchema
>;

export type UpdateOrderNotesInput = z.infer<
  typeof updateOrderNotesSchema
>;
