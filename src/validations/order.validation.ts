
import { z } from "zod";

// Create order
export const createOrderSchema = z.object({
  supplier_id: z.string().uuid("Invalid supplier"),

  notes: z.string().optional(),

  items: z
    .array(
      z.object({
        product_code: z
          .string()
          .min(1, "Product code is required"),

        quantity: z
          .number()
          .positive("Quantity must be greater than zero.")
          .max(999999999.999, "Quantity exceeds the supported limit.")
          .refine((value) => Number(value.toFixed(3)) === value, "Quantity cannot have more than 3 decimal places."),
      })
    )
    .min(1, "An order must contain at least one item"),
});

// Update order status
export const updateOrderStatusSchema = z.enum(
  ["confirmed", "rejected", "completed"],
  "Invalid order status"
);

// Update order notes
export const updateOrderNotesSchema = z.object({
  notes: z.string().optional(),
});

// Types
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export type UpdateOrderStatusInput = z.infer<
  typeof updateOrderStatusSchema
>;

export type UpdateOrderNotesInput = z.infer<
  typeof updateOrderNotesSchema
>;
