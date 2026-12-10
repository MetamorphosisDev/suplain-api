
import { z } from "zod";

// Order status
const orderStatus = z.enum(
  ["pending", "confirmed", "rejected", "completed", "cancelled"],
  "Invalid order status"
);

// Create order status history
export const createOrderStatusHistorySchema = z.object({
  order_id: z
    .number()
    .int("Invalid order ID")
    .positive("Invalid order ID"),

  previous_status: orderStatus.nullable().optional(),

  new_status: orderStatus,

  note: z
    .string()
    .max(500, "Notes cannot exceed 500 characters")
    .optional(),
});

// Types
export type CreateOrderStatusHistoryInput = z.infer<
  typeof createOrderStatusHistorySchema
>;
