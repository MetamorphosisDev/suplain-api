import { pool } from "../config/db.js";
import { snap, midtransTransaction } from "../config/midtrans.js";
import { verifyMidtransSignature } from "../utils/midtrans-sign.js";
import { createNotificationService } from "./notification.service.js";

type PaymentStatus = "pending" | "paid" | "rejected" | "expired";

const toAmount = (value: unknown): number => {
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("Nominal pembayaran tidak valid.");
  }
  return amount;
};

const mapMidtransStatus = (transaction: Record<string, unknown>): PaymentStatus | null => {
  const status = String(transaction.transaction_status ?? "").toLowerCase();
  const fraudStatus = String(transaction.fraud_status ?? "").toLowerCase();

  if (status === "settlement") return "paid";
  if (status === "capture") {
    if (fraudStatus === "deny") return "rejected";
    if (fraudStatus === "challenge") return "pending";
    return "paid";
  }
  if (status === "pending") return "pending";
  if (status === "expire") return "expired";
  if (["deny", "cancel", "failure"].includes(status)) return "rejected";
  return null;
};

const notifyBuyerPaid = async (payment: Record<string, unknown>) => {
  try {
    const orderResult = await pool.query(
      "SELECT id, order_number, buyer_id FROM orders WHERE id = $1",
      [payment.order_id]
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
    console.error(
      "Gagal mengirim notifikasi pembayaran:",
      error instanceof Error ? error.message : error
    );
  }
};

const syncPaymentFromMidtrans = async (
  midtransOrderId: string,
  expectedAmount: number
) => {
  const currentResult = await pool.query(
    "SELECT * FROM payments WHERE midtrans_order_id = $1",
    [midtransOrderId]
  );
  const current = currentResult.rows[0];
  if (!current) return null;

  const transaction = (await midtransTransaction.status(
    midtransOrderId
  )) as Record<string, unknown>;

  const returnedAmount = Number(transaction.gross_amount);
  if (!Number.isFinite(returnedAmount) || Math.round(returnedAmount) !== expectedAmount) {
    throw new Error("Nominal transaksi Midtrans tidak sesuai dengan pesanan.");
  }

  const status = mapMidtransStatus(transaction);
  if (!status) return null;

  const result = await pool.query(
    `
    UPDATE payments
    SET
      payment_status = CASE
        WHEN payment_status = 'paid' THEN 'paid'
        WHEN $1 = 'paid' THEN 'paid'
        WHEN payment_status IN ('rejected', 'expired') THEN payment_status
        ELSE $1
      END,
      transaction_id = COALESCE($2, transaction_id),
      payment_method = COALESCE($3, payment_method),
      updated_at = NOW()
    WHERE midtrans_order_id = $4
    RETURNING *
    `,
    [
      status,
      transaction.transaction_id == null ? null : String(transaction.transaction_id),
      transaction.payment_type == null ? null : String(transaction.payment_type),
      midtransOrderId,
    ]
  );

  const updated = result.rows[0] ?? null;
  if (updated && current.payment_status !== "paid" && updated.payment_status === "paid") {
    await notifyBuyerPaid(updated);
  }
  return updated;
};

/**
 * Create or resume one Midtrans Snap transaction for one confirmed order.
 * The order row is locked so concurrent requests cannot create duplicate
 * active transactions for the same order.
 */
export const createPaymentService = async (orderId: string, buyerId: string) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const orderResult = await client.query(
      `
      SELECT id, total_price, status
      FROM orders
      WHERE id = $1 AND buyer_id = $2
      FOR UPDATE
      `,
      [orderId, buyerId]
    );
    const order = orderResult.rows[0];

    if (!order) throw new Error("Pesanan tidak ditemukan.");
    if (order.status !== "confirmed") {
      throw new Error("Pesanan belum dikonfirmasi supplier.");
    }

    const amount = toAmount(order.total_price);

    const existingResult = await client.query(
      "SELECT * FROM payments WHERE order_id = $1 FOR UPDATE",
      [orderId]
    );
    let existing = existingResult.rows[0];
    let notifyAfterCommit: Record<string, unknown> | null = null;

    if (existing?.payment_status === "paid") {
      await client.query("COMMIT");
      return existing;
    }

    // Resume an existing pending transaction instead of creating a new one.
    // First ask Midtrans for its latest state. If the status API is temporarily
    // unavailable, reuse the existing token rather than risking a duplicate.
    if (
      existing?.payment_status === "pending" &&
      existing.snap_token &&
      existing.midtrans_order_id
    ) {
      try {
        const synced = await midtransTransaction.status(
          String(existing.midtrans_order_id)
        ) as Record<string, unknown>;
        const returnedAmount = Number(synced.gross_amount);
        if (!Number.isFinite(returnedAmount) || Math.round(returnedAmount) !== amount) {
          throw new Error("Nominal transaksi Midtrans tidak sesuai dengan pesanan.");
        }

        const status = mapMidtransStatus(synced);
        if (status) {
          const updateResult = await client.query(
            `
            UPDATE payments
            SET
              payment_status = CASE
                WHEN payment_status = 'paid' THEN 'paid'
                WHEN $1 = 'paid' THEN 'paid'
                WHEN payment_status IN ('rejected', 'expired') THEN payment_status
                ELSE $1
              END,
              transaction_id = COALESCE($2, transaction_id),
              payment_method = COALESCE($3, payment_method),
              updated_at = NOW()
            WHERE id = $4
            RETURNING *
            `,
            [
              status,
              synced.transaction_id == null ? null : String(synced.transaction_id),
              synced.payment_type == null ? null : String(synced.payment_type),
              existing.id,
            ]
          );
          const previousStatus = existing.payment_status;
          existing = updateResult.rows[0] ?? existing;
          if (previousStatus !== "paid" && existing.payment_status === "paid") {
            notifyAfterCommit = existing;
          }
        }
      } catch (error) {
        // A status lookup failure must not create a second transaction.
        if (error instanceof Error && error.message.includes("Nominal transaksi")) {
          throw error;
        }
      }

      if (existing.payment_status === "paid") {
        await client.query("COMMIT");
        if (notifyAfterCommit) await notifyBuyerPaid(notifyAfterCommit);
        return existing;
      }
      if (existing.payment_status === "pending") {
        await client.query("COMMIT");
        return existing;
      }
    }

    const midtransOrderId = `SUPLAIN-${String(order.id)}-${Date.now()}`;
    const transaction = await snap.createTransaction({
      transaction_details: {
        order_id: midtransOrderId,
        gross_amount: amount,
      },
      // Leave channel selection to Midtrans Snap and the merchant dashboard.
    });

    if (!transaction.token || !transaction.redirect_url) {
      throw new Error("Midtrans tidak mengembalikan data checkout yang lengkap.");
    }

    const paymentResult = await client.query(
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
      RETURNING *
      `,
      [orderId, amount, midtransOrderId, transaction.token, transaction.redirect_url]
    );

    await client.query("COMMIT");
    return paymentResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

/** Retrieve payment for an order and refresh pending state from Midtrans. */
export const getPaymentByOrderService = async (orderId: string, userId: string) => {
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

  const payment = result.rows[0];
  if (!payment) throw new Error("Pembayaran tidak ditemukan.");

  if (payment.payment_status === "pending" && payment.midtrans_order_id) {
    try {
      const refreshed = await syncPaymentFromMidtrans(
        String(payment.midtrans_order_id),
        toAmount(payment.amount)
      );
      return refreshed ?? payment;
    } catch (error) {
      // The stored state remains usable when Midtrans is temporarily offline.
      console.error(
        "Gagal memperbarui status pembayaran dari Midtrans:",
        error instanceof Error ? error.message : error
      );
    }
  }

  return payment;
};

export const getPaymentsHistoryService = async (buyerId: string) => {
  const result = await pool.query(
    `
    SELECT
      p.id,
      p.order_id,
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

/** Process a signed Midtrans notification idempotently. */
export const handlePaymentNotificationService = async (
  notification: Record<string, unknown>
) => {
  const midtransOrderId = notification.order_id;
  if (typeof midtransOrderId !== "string" || !midtransOrderId.trim()) {
    throw new Error("Order ID Midtrans tidak valid.");
  }

  const isValidSignature = verifyMidtransSignature({
    order_id: midtransOrderId,
    status_code: String(notification.status_code ?? ""),
    gross_amount: String(notification.gross_amount ?? ""),
    signature_key: String(notification.signature_key ?? ""),
  });
  if (!isValidSignature) throw new Error("Signature Midtrans tidak valid.");

  const amount = Number(notification.gross_amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Nominal notifikasi Midtrans tidak valid.");
  }

  const status = mapMidtransStatus(notification);
  if (!status) {
    return { ignored: true, status: String(notification.transaction_status ?? "unknown") };
  }

  const client = await pool.connect();
  let updatedPayment: Record<string, unknown> | null = null;
  let becamePaid = false;

  try {
    await client.query("BEGIN");
    const currentResult = await client.query(
      `SELECT * FROM payments WHERE midtrans_order_id = $1 FOR UPDATE`,
      [midtransOrderId]
    );
    const current = currentResult.rows[0];

    if (!current) {
      throw new Error("Payment record not found for Midtrans notification.");
    }

    if (Math.round(Number(current.amount)) !== Math.round(amount)) {
      throw new Error("Nominal notifikasi Midtrans tidak sesuai.");
    }

    const nextStatus: PaymentStatus =
      current.payment_status === "paid" ||
      (status !== "paid" && ["rejected", "expired"].includes(current.payment_status))
        ? current.payment_status
        : status;

    const updateResult = await client.query(
      `
      UPDATE payments
      SET
        payment_status = $1,
        transaction_id = COALESCE($2, transaction_id),
        payment_method = COALESCE($3, payment_method),
        updated_at = NOW()
      WHERE id = $4
      RETURNING *
      `,
      [
        nextStatus,
        notification.transaction_id == null ? null : String(notification.transaction_id),
        notification.payment_type == null ? null : String(notification.payment_type),
        current.id,
      ]
    );

    updatedPayment = updateResult.rows[0] ?? null;
    becamePaid = current.payment_status !== "paid" && nextStatus === "paid";
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  // Notifications are best-effort and only emitted on the first transition to paid.
  if (becamePaid && updatedPayment) {
    await notifyBuyerPaid(updatedPayment);
  }

  return updatedPayment ?? { updated: false };
};
