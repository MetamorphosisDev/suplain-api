
import { z } from "zod";

// Stock movement type
const stockMovementType = z.enum(
  ["initial", "restock", "adjustment", "order", "cancellation"],
  "Invalid stock movement type"
);

// Create stock movement
export const createStockMovementSchema = z.object({
  product_code: z
    .string()
    .min(1, "Select a product")
    .max(20, "Enter a valid product code"),

  movement_type: stockMovementType,

  quantity_change: z
    .number()
    .refine((value) => value !== 0, "Stock change cannot be zero")
    .max(999999999.999, "Stock change is too large.")
    .min(-999999999.999, "Stock change is too small.")
    .refine((value) => Number(value.toFixed(3)) === value, "Stock change cannot have more than 3 decimal places."),

  order_id: z
    .number()
    .int("Invalid order ID")
    .positive("Invalid order ID")
    .optional(),

  note: z
    .string()
    .max(500, "Notes cannot exceed 500 characters")
    .optional(),
});

// Types
export type CreateStockMovementInput = z.infer<
  typeof createStockMovementSchema
>;
