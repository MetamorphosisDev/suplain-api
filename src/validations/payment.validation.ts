import { z } from "zod";

// Payment order ID
export const paymentOrderIdSchema = z.object({
  orderId: z.coerce
    .number()
    .int("ID pesanan tidak valid")
    .positive("ID pesanan tidak valid"),
});

// Midtrans notification
export const midtransNotificationSchema = z.object({
  order_id: z.string().min(1),
  status_code: z.string().min(1),
  gross_amount: z.string().min(1),
  signature_key: z.string().min(1),

  transaction_id: z.string().optional(),
  transaction_status: z.string().optional(),
  payment_type: z.string().optional(),
  fraud_status: z.string().optional(),
  settlement_time: z.string().optional(),
  transaction_time: z.string().optional(),
  expiry_time: z.string().optional(),
});

export type MidtransNotificationInput = z.infer<
  typeof midtransNotificationSchema
>;