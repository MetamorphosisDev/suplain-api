import { pool } from "../config/db.js";
import { midtransTransaction, snap } from "../config/midtrans.js";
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

// Create a Snap transaction; the customer picks the payment method inside Midtrans Snap.
export const createPaymentService = async (
  orderId: number,
  buyerId: string,
) => {
  const order = await pool.query(
    `SELECT id, total_price, status FROM orders WHERE id = $1 AND buyer_id = $2`,
    [orderId, buyerId]
  );

  const data = order.rows[0];
  if (!data) throw new Error("Order not found.");
  if (data.status !== "confirmed") {
    // Only confirmed orders can be paid; give a specific message per status.
    const statusLabel: Record<string, string> = {
      pending: "The order is pending and has not been confirmed by the supplier.",
      rejected: "The order was rejected by the supplier and cannot be paid.",
      completed: "The order is already completed and cannot be paid.",
      cancelled: "The order was cancelled and cannot be paid.",
    };
    throw new Error(
      statusLabel[data.status] ??
        "The order has not been confirmed by the supplier and cannot be paid."
    );
  }

  const amount = Number(data.total_price);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("Invalid payment amount.");
  }

  const existingResult = await pool.query(
    "SELECT * FROM payments WHERE order_id = $1",
    [orderId]
  );
  const existing = existingResult.rows[0];

  if (existing?.payment_status === "paid") {
    throw new Error("The order has already been paid.");
  }

  // Reuse a pending Snap checkout if Midtrans hasn't reported paid yet.
  if (existing?.payment_status === "pending") {
    const latestPayment = await checkPaymentStatusService(orderId, buyerId);
    if (latestPayment?.payment_status === "paid") {
      throw new Error("The order has already been paid.");
    }
    if (
      latestPayment?.payment_status === "pending" &&
      latestPayment.snap_token &&
      latestPayment.redirect_url
    ) {
      return latestPayment;
    }
  }

  const midtransOrderId = `SUPLAIN-${orderId}-${Date.now()}`;
  const transaction = await snap.createTransaction({
    transaction_details: {
      order_id: midtransOrderId,
      gross_amount: amount,
    },
  });

  const result = await pool.query(
    `
    INSERT INTO payments (
      order_id, amount, midtrans_order_id, snap_token, redirect_url,
      payment_status, payment_method
    )
    VALUES ($1, $2, $3, $4, $5, 'pending', NULL)
    ON CONFLICT (order_id)
    DO UPDATE SET
      amount = EXCLUDED.amount,
      midtrans_order_id = EXCLUDED.midtrans_order_id,
      snap_token = EXCLUDED.snap_token,
      redirect_url = EXCLUDED.redirect_url,
      transaction_id = NULL,
      payment_status = 'pending',
      payment_method = NULL,
      updated_at = NOW()
    WHERE payments.payment_status <> 'paid'
    RETURNING *
    `,
    [orderId, amount, midtransOrderId, transaction.token, transaction.redirect_url]
  );

  if (!result.rows[0]) {
    throw new Error("Payment has already been processed. Update the order status.");
  }
  return result.rows[0];
};

// Get payment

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
    throw new Error("Payment not found.");
  }

  return result.rows[0];
};

// Supplier earnings: only verified payments whose status is paid are included.
export const getSupplierEarningsService = async (supplierId: string) => {
  const result = await pool.query(
    `
    SELECT
      p.id AS payment_id,
      p.order_id,
      p.amount,
      p.payment_method,
      p.payment_status,
      p.transaction_id,
      p.midtrans_order_id,
      p.updated_at AS paid_at,
      o.order_number,
      COALESCE(bp.business_name, u.name, 'Business Owner') AS buyer_name
    FROM payments p
    JOIN orders o ON o.id = p.order_id
    LEFT JOIN LATERAL (
      SELECT business_name
      FROM business_profiles
      WHERE user_id = o.buyer_id
        AND is_active = TRUE
      ORDER BY created_at DESC
      LIMIT 1
    ) bp ON TRUE
    LEFT JOIN users u ON u.id = o.buyer_id
    WHERE o.supplier_id = $1
      AND p.payment_status = 'paid'
    ORDER BY p.updated_at DESC, p.id DESC
    `,
    [supplierId]
  );

  return result.rows;
};

// Payment history (owner)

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

// Available payment methods

export const getPaymentMethodsService = () => {
  return SUPPORTED_PAYMENT_METHODS;
};

type MidtransStatusPayload = {
  order_id?: unknown;
  transaction_status?: unknown;
  fraud_status?: unknown;
  gross_amount?: unknown;
  transaction_id?: unknown;
  payment_type?: unknown;
  currency?: unknown;
  status_code?: unknown;
};

const mapMidtransStatus = (payload: MidtransStatusPayload): string | null => {
  const transactionStatus = String(payload.transaction_status ?? "").toLowerCase();
  const fraudStatus = String(payload.fraud_status ?? "").toLowerCase();
  const statusCode = String(payload.status_code ?? "");

  // Treat success as verified only when status_code is "200" and, if fraud_status is supplied, it is "accept" (some methods omit fraud_status).
  const successIsVerified =
    statusCode === "200" &&
    (!fraudStatus || fraudStatus === "accept");

  if (transactionStatus === "settlement") {
    return successIsVerified ? "paid" : "pending";
  }
  if (transactionStatus === "capture") {
    return successIsVerified ? "paid" : "pending";
  }
  if (transactionStatus === "pending") return "pending";
  if (transactionStatus === "expire") return "expired";
  if (["deny", "cancel", "failure"].includes(transactionStatus)) return "rejected";
  return null;
};

const applyVerifiedMidtransStatus = async (payload: MidtransStatusPayload) => {
  const midtransOrderId = String(payload.order_id ?? "");
  const amount = Number(payload.gross_amount ?? NaN);
  const nextStatus = mapMidtransStatus(payload);

  if (!midtransOrderId || !Number.isFinite(amount) || amount <= 0) {
    throw new Error("Invalid Midtrans transaction data.");
  }
  if (String(payload.currency ?? "") !== "IDR") {
    throw new Error("Midtrans transaction currency does not match.");
  }
  if (!nextStatus) {
    return { updated: false, ignored: true, status: String(payload.transaction_status ?? "unknown") };
  }

  // Atomic transition: a paid transaction never regresses when an older pending/failed notification arrives later.
  const result = await pool.query(
    `
    WITH current_payment AS (
      SELECT id, payment_status, order_id
      FROM payments
      WHERE midtrans_order_id = $1 AND amount = $2
      FOR UPDATE
    ), updated_payment AS (
      UPDATE payments AS p
      SET
        payment_status = CASE
          WHEN current_payment.payment_status = 'paid' THEN 'paid'
          WHEN current_payment.payment_status IN ('rejected', 'expired')
            AND $3 = 'pending' THEN current_payment.payment_status
          ELSE $3
        END,
        transaction_id = COALESCE($4, p.transaction_id),
        payment_method = COALESCE($5, p.payment_method),
        updated_at = CASE
          WHEN current_payment.payment_status = 'paid' THEN p.updated_at
          ELSE NOW()
        END
      FROM current_payment
      WHERE p.id = current_payment.id
      RETURNING p.*, current_payment.payment_status AS previous_status
    )
    SELECT * FROM updated_payment
    `,
    [
      midtransOrderId,
      amount,
      nextStatus,
      payload.transaction_id ? String(payload.transaction_id) : null,
      payload.payment_type ? String(payload.payment_type) : null,
    ]
  );

  const updated = result.rows[0];
  if (!updated) {
    throw new Error("Payment not found or transaction amount does not match.");
  }

  if (updated.payment_status === "paid" && updated.previous_status !== "paid") {
    try {
      const orderResult = await pool.query(
        "SELECT id, order_number, buyer_id FROM orders WHERE id = $1",
        [updated.order_id]
      );
      const order = orderResult.rows[0];
      if (order) {
        await createNotificationService(
          String(order.buyer_id),
          "Payment Successful",
          `Payment for order ${order.order_number} has been confirmed.`,
          "payment_paid",
          Number(order.id)
        );
      }
    } catch (error) {
      console.error("Failed to send payment notification:", error);
    }
  }

  const { previous_status: _previousStatus, ...payment } = updated;
  return payment;
};

// Check payment status on demand; the webhook is the primary update path.
export const checkPaymentStatusService = async (orderId: number, userId: string) => {
  const paymentResult = await pool.query(
    `
    SELECT p.*
    FROM payments p
    JOIN orders o ON o.id = p.order_id
    WHERE p.order_id = $1 AND o.buyer_id = $2
    `,
    [orderId, userId]
  );
  const payment = paymentResult.rows[0];
  if (!payment) throw new Error("Payment not found.");
  if (payment.payment_status === "paid") return payment;

  try {
    const status = await midtransTransaction.status(String(payment.midtrans_order_id));
    if (String(status.order_id ?? "") !== String(payment.midtrans_order_id)) {
      throw new Error("Midtrans order ID does not match.");
    }
    if (String(status.currency ?? "") !== "IDR") {
      throw new Error("Midtrans transaction currency does not match.");
    }
    const midtransAmount = Number(status.gross_amount ?? NaN);
    if (!Number.isFinite(midtransAmount) || midtransAmount !== Number(payment.amount)) {
      throw new Error("Midtrans transaction amount does not match.");
    }
    await applyVerifiedMidtransStatus(status as MidtransStatusPayload);
  } catch (error) {
    // A 404 from Midtrans means the customer hasn't picked a payment method yet — a legitimate pending state, not a failure.
    const statusCode = (error as { httpStatusCode?: number })?.httpStatusCode;
    if (statusCode !== 404) throw error;
  }

  const refreshed = await pool.query(
    "SELECT * FROM payments WHERE order_id = $1",
    [orderId]
  );
  return refreshed.rows[0] ?? payment;
};

// Midtrans HTTP notification (signature verified before applying status).
export const handlePaymentNotificationService = async (
  notification: Record<string, unknown>
) => {
  const orderId = notification.order_id;
  if (typeof orderId !== "string") {
    throw new Error("Invalid Midtrans order ID.");
  }

  const isValidSignature = verifyMidtransSignature({
    order_id: orderId,
    status_code: String(notification.status_code ?? ""),
    gross_amount: String(notification.gross_amount ?? "0"),
    signature_key: String(notification.signature_key ?? ""),
  });
  if (!isValidSignature) throw new Error("Invalid Midtrans signature.");

  return applyVerifiedMidtransStatus(notification as MidtransStatusPayload);
};
