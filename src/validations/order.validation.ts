
import { z } from "zod";

const orderStatus = z
  .enum(["pending", "confirmed", "rejected", "completed"], "Status pesanan tidak valid")
  .default("pending");

// Create order
export const createOrderSchema = z.object({
  supplier_id: z
    .string()
    .uuid("Pemasok tidak valid"),

  notes: z
    .string()
    .optional(),
});

// Update order status
export const updateOrderStatusSchema = orderStatus;

// Update order notes
export const updateOrderNotesSchema = z.object({
  notes: z
    .string()
    .optional(),
});

// Types
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<
  typeof updateOrderStatusSchema
>;
export type UpdateOrderNotesInput = z.infer<
  typeof updateOrderNotesSchema
>;
