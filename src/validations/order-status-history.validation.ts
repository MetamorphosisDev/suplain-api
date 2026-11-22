
import { z } from "zod";

// order status
const orderStatus = z.enum(
  ["pending", "confirmed", "rejected", "completed", "cancelled"],
  "Status pesanan tidak valid"
);

// create order status history
export const createOrderStatusHistorySchema = z.object({
  order_id: z
    .number()
    .int("ID pesanan tidak valid")
    .positive("ID pesanan tidak valid"),

  previous_status: orderStatus.nullable().optional(),

  new_status: orderStatus,

  note: z
    .string()
    .max(500, "Catatan maksimal 500 karakter")
    .optional(),
});

// types
export type CreateOrderStatusHistoryInput = z.infer<
  typeof createOrderStatusHistorySchema
>;
