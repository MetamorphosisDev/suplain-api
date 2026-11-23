
import { pool } from "../config/db.js";
import { snap } from "../config/midtrans.js";
import { verifyMidtransSignature } from "../utils/midtrans-sign.js";

// create payment

export const createPaymentService = async (
  orderId: number,
  buyerId: string
) => {
  const order = await pool.query(
    `
    SELECT id, total_price, status
    FROM orders
    WHERE id = $1 AND buyer_id = $2
    `,
    [orderId, buyerId]
  );

  const data = order.rows[0];

  if (!data) throw new Error("Pesanan tidak ditemukan.");
  if (data.status !== "confirmed") {
    throw new Error("Pesanan belum dikonfirmasi supplier.");
  }

  const amount = Number(data.total_price);

  if (amount <= 0 || !Number.isSafeInteger(amount)) {
    throw new Error("Nominal pembayaran tidak valid.");
  }

  const existing = await pool.query(
    "SELECT * FROM payments WHERE order_id = $1",
    [orderId]
  );

  const payment = existing.rows[0];

  if (payment?.payment_status === "paid") {
    throw new Error("Pesanan sudah dibayar.");
  }

  if (payment?.payment_status === "pending" && payment.snap_token) {
    return payment;
  }

  const midtransOrderId = `SUPLAIN-${orderId}-${Date.now()}`;

  const transaction = await snap.createTransaction({
    transaction_details: {
      order_id: midtransOrderId,
      gross_amount: amount,
    },
    enabled_payments: [
      "gopay",
      "shopeepay",
      "bank_transfer",
      "qris",
      "permata_va",
      "bca_va",
      "bni_va",
      "bri_va",
      "other_va",
      "indomaret",
      "alfamart"
    ],
  } as any);

  const result = await pool.query(
    `
    INSERT INTO payments (
      order_id,
      amount,
      midtrans_order_id,
      snap_token,
      redirect_url,
      payment_status
    )
    VALUES ($1, $2, $3, $4, $5, 'pending')
    ON CONFLICT (order_id)
    DO UPDATE SET
      amount = EXCLUDED.amount,
      midtrans_order_id = EXCLUDED.midtrans_order_id,
      snap_token = EXCLUDED.snap_token,
      redirect_url = EXCLUDED.redirect_url,
      transaction_id = NULL,
      payment_status = 'pending',
      updated_at = NOW()
    RETURNING *
    `,
    [
      orderId,
      amount,
      midtransOrderId,
      transaction.token,
      transaction.redirect_url,
    ]
  );

  return result.rows[0];
};

// get payment
export const getPaymentByOrderService = async (
  orderId: number,
  userId: string
) => {
  const result = await pool.query(
    `
    SELECT p.*
    FROM payments p
    JOIN orders o ON o.id = p.order_id
    WHERE p.order_id = $1
      AND (o.buyer_id = $2 OR o.supplier_id = $2)
    `,
    [orderId, userId]
  );

  if (!result.rows[0]) {
    throw new Error("Pembayaran tidak ditemukan.");
  }

  return result.rows[0];
};

// midtrans notification
export const handlePaymentNotificationService = async (
  notification: Record<string, unknown>
) => {
  const orderId = notification.order_id;

  if (typeof orderId !== "string") {
    throw new Error("Order ID Midtrans tidak valid.");
  }

  // Verify signature — reject unsigned or tampered webhooks
  const isValidSignature = verifyMidtransSignature({
    order_id: orderId,
    status_code: String(notification.status_code ?? ""),
    gross_amount: String(notification.gross_amount ?? "0"),
    signature_key: String(notification.signature_key ?? ""),
  });

  if (!isValidSignature) {
    throw new Error("Signature Midtrans tidak valid.");
  }

  const midtransStatus = notification.transaction_status as string;
  const grossAmount = Number(notification.gross_amount ?? 0);

  let status: string;

  if (midtransStatus === "settlement" || midtransStatus === "capture") {
    status = "paid";
  } else if (midtransStatus === "pending") {
    status = "pending";
  } else if (midtransStatus === "expire") {
    status = "expired";
  } else if (
    ["deny", "cancel", "failure"].includes(midtransStatus)
  ) {
    status = "rejected";
  } else {
    // Unknown status — no DB update
    return { ignored: true, status: midtransStatus };
  }

  const result = await pool.query(
    `
    UPDATE payments
    SET
      payment_status = CASE
        WHEN payment_status = 'paid' THEN 'paid'
        ELSE $1
      END,
      transaction_id = COALESCE($2, transaction_id),
      updated_at = NOW()
    WHERE midtrans_order_id = $3
      AND amount = $4
    RETURNING *
    `,
    [
      status,
      (notification.transaction_id as string) ?? null,
      orderId,
      grossAmount,
    ]
  );

  if (!result.rows[0]) {
    // Idempotent no-op: no matching payment found (already processed or unknown order)
    return { updated: false, message: "Payment record not found." };
  }

  return result.rows[0];
};

