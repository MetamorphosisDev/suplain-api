
import { pool } from "../config/db.js";
import { snap, midtransTransaction } from "../config/midtrans.js";

// CREATE PAYMENT
export const createPaymentService = async (
  orderId: number,
  buyerId: string
) => {
  // Cek pesanan
  const order = await pool.query(
    `
    SELECT id, total_price, status
    FROM orders
    WHERE id = $1 AND buyer_id = $2
    `,
    [orderId, buyerId]
  );

  const data = order.rows[0];

  if (!data) {
    throw new Error("Pesanan tidak ditemukan.");
  }

  if (data.status !== "confirmed") {
    throw new Error("Pesanan belum dikonfirmasi supplier.");
  }

  const amount = Number(data.total_price);

  if (amount <= 0 || !Number.isSafeInteger(amount)) {
    throw new Error("Nominal pembayaran tidak valid.");
  }

  // Cek pembayaran sebelumnya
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

  // Buat transaksi QRIS Midtrans
  const midtransOrderId = `SUPLAIN-${orderId}-${Date.now()}`;

  const transaction = await snap.createTransaction({
    transaction_details: {
      order_id: midtransOrderId,
      gross_amount: amount,
    },
    enabled_payments: ["qris"],
  } as any);

  // Simpan pembayaran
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

// GET PAYMENT BY ORDER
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

// MIDTRANS NOTIFICATION
export const handlePaymentNotificationService = async (
  notification: Record<string, unknown>
) => {
  const orderId = notification.order_id;

  if (typeof orderId !== "string") {
    throw new Error("Order ID Midtrans tidak valid.");
  }

  // Cek status transaksi ke Midtrans
  const transaction = await midtransTransaction.status(orderId);

  let paymentStatus: string;

  if (transaction.transaction_status === "settlement") {
    paymentStatus = "paid";
  } else if (transaction.transaction_status === "pending") {
    paymentStatus = "pending";
  } else if (transaction.transaction_status === "expire") {
    paymentStatus = "expired";
  } else if (
    ["deny", "cancel", "failure"].includes(transaction.transaction_status)
  ) {
    paymentStatus = "rejected";
  } else {
    return transaction;
  }

  // Update status pembayaran
  const result = await pool.query(
    `
    UPDATE payments
    SET
      payment_status = CASE
        WHEN payment_status = 'paid' THEN 'paid'
        ELSE $1
      END,
      transaction_id = $2,
      updated_at = NOW()
    WHERE midtrans_order_id = $3
      AND amount = $4
    RETURNING *
    `,
    [
      paymentStatus,
      transaction.transaction_id,
      orderId,
      Number(transaction.gross_amount),
    ]
  );

  if (!result.rows[0]) {
    throw new Error("Data pembayaran tidak ditemukan atau nominal tidak sesuai.");
  }

  return result.rows[0];
};
