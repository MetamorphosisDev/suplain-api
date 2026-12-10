
import { z } from "zod";

const stockSchema = z
  .number()
  .min(0, "Stock cannot be negative.")
  .max(999999999.999, "Stock exceeds the supported limit.")
  .refine((value) => Number(value.toFixed(3)) === value, "Stock cannot have more than 3 decimal places.");

const minimumOrderQuantitySchema = z
  .number()
  .positive("Minimum order quantity must be greater than zero.")
  .max(999999999.999, "Minimum order quantity exceeds the supported limit.")
  .refine((value) => Number(value.toFixed(3)) === value, "Minimum order quantity cannot have more than 3 decimal places.");

// Create product
export const createProductSchema = z.object({
  category_id: z
    .number()
    .int("Invalid category")
    .positive("Select a category"),

  unit_id: z
    .number()
    .int("Invalid unit")
    .positive("Select a unit"),

  name: z
    .string()
    .trim()
    .min(1, "Product name is required")
    .max(150, "Product name cannot exceed 150 characters"),

  description: z
    .string()
    .trim()
    .min(1, "Product description is required")
    .max(1000, "Product description cannot exceed 1000 characters"),

  price: z
    .number()
    .int("Price must be an integer")
    .min(0, "Price cannot be negative"),

  stock: stockSchema.default(0),

  minimum_order_quantity: minimumOrderQuantitySchema.default(1),

  image_url: z
    .string()
    .url("Enter a valid product image URL")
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
    .max(1000, "Product description cannot exceed 1000 characters")
    .optional(),

  price: createProductSchema.shape.price.optional(),

  stock: stockSchema.optional(),

  minimum_order_quantity: minimumOrderQuantitySchema.optional(),

  image_url: createProductSchema.shape.image_url.optional(),

  is_available: createProductSchema.shape.is_available.optional(),
});

// Update product stock
export const updateProductStockSchema = z.object({
  stock: stockSchema,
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
