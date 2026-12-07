import { z } from "zod";

// PostgreSQL BIGINT identifiers are kept as strings end-to-end. This avoids
// precision loss when IDs exceed JavaScript's safe integer range.
export const paymentOrderIdSchema = z.object({
  orderId: z.string().regex(/^[1-9]\d*$/, "ID pesanan tidak valid."),
});
