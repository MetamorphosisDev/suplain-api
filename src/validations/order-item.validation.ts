
import { z } from "zod";

// Create order item
export const createOrderItemSchema = z.object({
  product_code: z
    .string()
    .min(1, "Select a product")
    .max(20, "Enter a valid product code"),

  quantity: z
    .number()
    .positive("Order quantity must be greater than 0")
    .max(999999999.999, "Order quantity is too large")
    .refine(
      (value) => Number(value.toFixed(3)) === value,
      "Order quantity cannot have more than 3 decimal places"
    ),
});

// Create multiple order items
export const createOrderItemsSchema = z.object({
  items: z
    .array(createOrderItemSchema)
    .min(1, "An order must contain at least one product"),
});

// Update order item quantity
export const updateOrderItemSchema = z.object({
  quantity: z
    .number()
    .positive("Order quantity must be greater than 0")
    .max(999999999.999, "Order quantity is too large")
    .refine(
      (value) => Number(value.toFixed(3)) === value,
      "Order quantity cannot have more than 3 decimal places"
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
