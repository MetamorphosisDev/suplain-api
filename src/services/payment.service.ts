import { pool } from "../config/db.js";
import { snap } from "../config/midtrans.js";
import { verifyMidtransSignature } from "../utils/midtrans-sign.js";
import { createNotificationService } from "./notification.service.js";

/**
 * Supported Midtrans payment methods.
 * Single source of truth: used both when creating a transaction and when
 * exposing available methods to Flutter. Never hardcode QRIS as the only
 * available method here.
 */
export const SUPPORTED_PAYMENT_METHODS: Array<{
  id: string;
  label: string;
}> = [
  { id: "qris", label: "QRIS" },
  { id: "bca_va", label: "Virtual Account BCA" },
  { id: "bni_va", label: "Virtual Account BNI" },
  { id: "bri_va", label: "Virtual Account BRI" },
  { id: "permata_va", label: "Virtual Account Permata" },
  { id: "other_va", label: "Virtual Account Lainnya" },
  { id: "bank_transfer", label: "Transfer Bank" },
  { id: "gopay", label: "GoPay" },
  { id: "shopeepay", label: "ShopeePay" },
  { id: "indomaret", label: "Indomaret" },
  { id: "alfamart", label: "Alfamart" },
];

export const SUPPORTED_PAYMENT_IDS = SUPPORTED_PAYMENT_METHODS.map(
  (m) => m.id
);

// create payment

export const createPaymentService = async (
  orderId: number,
  buyerId: string,
  paymentMethodId?: string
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

  if (amount <= 0 || !Number.isFinite(amount)) {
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

  // Always create a new snap token so user can retry with a different method
  // or if the previous token expired. Overwrites the pending row via ON CONFLICT.
  const midtransOrderId = `SUPLAIN-${orderId}-${Date.now()}`;

  // Force a specific payment method if provided by the client.
  const paymentParams = paymentMethodId ? [{ method: paymentMethodId }] : undefined;

  const transaction = await snap.createTransaction({
    transaction_details: {
      order_id: midtransOrderId,
      gross_amount: amount,
    },
    enabled_payments: SUPPORTED_PAYMENT_IDS,
    payment_params: paymentParams,
  } as any);

  const result = await pool.query(
    `
    INSERT INTO payments (
      order_id,
      amount,
      midtrans_order_id,
      snap_token,
      redirect_url,
      payment_status,
      payment_method
    )
    VALUES ($1, $2, $3, $4, $5, 'pending', $6)
    ON CONFLICT (order_id)
    DO UPDATE SET
      amount = EXCLUDED.amount,
      midtrans_order_id = EXCLUDED.midtrans_order_id,
      snap_token = EXCLUDED.snap_token,
      redirect_url = EXCLUDED.redirect_url,
      transaction_id = NULL,
      payment_status = 'pending',
      payment_method = EXCLUDED.payment_method,
      updated_at = NOW()
    RETURNING *
    `,
    [
      orderId,
      amount,
      midtransOrderId,
      transaction.token,
      transaction.redirect_url,
      paymentMethodId ?? null,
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

// payment history (owner)

export const getPaymentsHistoryService = async (buyerId: string) => {
  const result = await pool.query(
    `
    SELECT
      p.id,
      p.amount,
      p.payment_method,
      p.payment_status,
      p.midtrans_order_id,
      p.transaction_id,
      p.created_at,
      p.updated_at,
      o.order_number,
      o.supplier_id
    FROM payments p
    JOIN orders o ON o.id = p.order_id
    WHERE o.buyer_id = $1
    ORDER BY p.created_at DESC
    `,
    [buyerId]
  );

  return result.rows;
};

// available payment methods

export const getPaymentMethodsService = () => {
  return SUPPORTED_PAYMENT_METHODS;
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
  const paymentType = String(notification.payment_type ?? "");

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
        -- Once paid, never regress to another status.
        WHEN payment_status = 'paid' THEN 'paid'
        -- Do not resurrect terminal states from stale/out-of-order notifications.
        WHEN payment_status IN ('rejected', 'expired') THEN payment_status
        ELSE $1
      END,
      transaction_id = COALESCE($2, transaction_id),
      payment_method = COALESCE($3, payment_method),
      updated_at = NOW()
    WHERE midtrans_order_id = $4
      AND amount = $5
    RETURNING *
    `,
    [
      status,
      (notification.transaction_id as string) ?? null,
      paymentType || null,
      orderId,
      grossAmount,
    ]
  );

  if (!result.rows[0]) {
    // Idempotent no-op: no matching payment found (already processed or unknown order)
    return { updated: false, message: "Payment record not found." };
  }

  const updated = result.rows[0];

  // Notify buyer when payment is successfully settled.
  if (status === "paid") {
    try {
      const orderResult = await pool.query(
        "SELECT id, order_number, buyer_id FROM orders WHERE id = $1",
        [updated.order_id]
      );
      const order = orderResult.rows[0];
      if (order) {
        await createNotificationService(
          String(order.buyer_id),
          "Pembayaran Berhasil",
          `Pembayaran pesanan ${order.order_number} telah dikonfirmasi.`,
          "payment_paid",
          Number(order.id)
        );
      }
    } catch (error) {
      // Notification failure must not fail the webhook response.
      console.error("Gagal mengirim notifikasi pembayaran:", error);
    }
  }

  return updated;
};
