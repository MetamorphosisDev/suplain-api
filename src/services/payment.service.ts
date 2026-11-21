
import { pool } from "../config/db.js";
import { snap } from "../config/midtrans.js";
import { verifyMidtransSignature } from "../utils/midtrans-sign.js";
import type { MidtransNotificationInput } from "../validations/payment.validation.js";

// Create payment
export const createPaymentService = async (
  orderId: number,
  buyerId: string
) => {
  const order = await pool.query(
    `
    SELECT *
    FROM orders
    WHERE id = $1 AND buyer_id = $2
    `,
    [orderId, buyerId]
  );

  if (!order.rows[0]) throw new Error("Pesanan tidak ditemukan.");
  if (order.rows[0].status !== "confirmed") {
    throw new Error("Pesanan belum dikonfirmasi supplier.");
  }

  const amount = Number(order.rows[0].total_price);

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("Nominal pembayaran tidak valid.");
  }

  const existing = await pool.query(
    `
    SELECT *
    FROM payments
    WHERE order_id = $1 AND payment_status = 'pending'
    ORDER BY created_at DESC
    LIMIT 1
    `,
    [orderId]
  );

  if (existing.rows[0]) return existing.rows[0];

  const midtransOrderId = `SUP-${orderId}-${Date.now()}`;

  const transaction = await snap.createTransaction({
    transaction_details: {
      order_id: midtransOrderId,
      gross_amount: amount,
    },
  });

  const result = await pool.query(
    `
    INSERT INTO payments (
      order_id, midtrans_order_id, snap_token, redirect_url, amount
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *
    `,
    [orderId, midtransOrderId, transaction.token, transaction.redirect_url, amount]
  );

  return result.rows[0];
};

// Get payment
export const getPaymentByOrderService = async (
  orderId: number,
  buyerId: string
) => {
  const result = await pool.query(
    `
    SELECT p.*
    FROM payments p
    JOIN orders o ON o.id = p.order_id
    WHERE p.order_id = $1 AND o.buyer_id = $2
    ORDER BY p.created_at DESC
    LIMIT 1
    `,
    [orderId, buyerId]
  );

  if (!result.rows[0]) throw new Error("Pembayaran tidak ditemukan.");

  return result.rows[0];
};

// Handle notification
export const handlePaymentNotificationService = async (
  notification: MidtransNotificationInput
) => {
  if (!verifyMidtransSignature(notification)) {
    throw new Error("Signature tidak valid.");
  }

  const payment = await pool.query(
    `SELECT * FROM payments WHERE midtrans_order_id = $1`,
    [notification.order_id]
  );

  if (!payment.rows[0]) throw new Error("Pembayaran tidak ditemukan.");

  if (Number(payment.rows[0].amount) !== Number(notification.gross_amount)) {
    throw new Error("Nominal pembayaran tidak sesuai.");
  }

  const status: Record<string, string> = {
    settlement: "paid",
    capture: notification.fraud_status === "accept" ? "paid" : "pending",
    pending: "pending",
    deny: "failed",
    expire: "expired",
    cancel: "cancelled",
    refund: "refunded",
    partial_refund: "refunded",
  };

  const result = await pool.query(
    `
    UPDATE payments
    SET
      transaction_id = COALESCE($1::VARCHAR, transaction_id),
      payment_status = $2::VARCHAR,
      payment_type = COALESCE($3::VARCHAR, payment_type),
      transaction_status = $4::VARCHAR,
      paid_at = CASE WHEN $2 = 'paid' THEN COALESCE(paid_at, NOW()) ELSE paid_at END,
      updated_at = NOW()
    WHERE midtrans_order_id = $5
    RETURNING *
    `,
    [
      notification.transaction_id ?? null,
      status[notification.transaction_status ?? ""] ?? "pending",
      notification.payment_type ?? null,
      notification.transaction_status ?? null,
      notification.order_id,
    ]
  );

  return result.rows[0];
};
