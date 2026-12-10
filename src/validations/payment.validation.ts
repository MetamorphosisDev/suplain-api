
import { z } from "zod";

export const paymentOrderIdSchema = z.object({
  orderId: z.coerce
    .number()
    .int("Order ID must be an integer.")
    .positive("Invalid order ID."),
});
