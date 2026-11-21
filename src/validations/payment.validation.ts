
import { z } from "zod";

export const paymentOrderIdSchema = z.object({
  orderId: z.coerce
    .number()
    .int("ID pesanan harus berupa bilangan bulat.")
    .positive("ID pesanan tidak valid."),
});
