import { pool } from "../config/db.js";
import { midtransTransaction } from "../config/midtrans.js";

/**
 * Refund service.
 *
 * Refunds are initiated exclusively by the backend (never from Flutter) using
 * the Midtrans Refund API with the Server Key, which remains on the server.
 * Suplain receives funds through its own Midtrans merchant account; supplier
 * payouts are handled manually outside the application.
 */

interface MidtransRefundResponse {
  refund_id?: string;
  status?: string;
  amount?: number;
  [key: string]: unknown;
}

/**
 * Create a refund request for a paid payment.
 *
 * Rules enforced:
 * - Only the order's buyer (owner) may request a refund.
 * - The payment must be in 'paid' status.
 * - The refund amount must not exceed the paid amount.
 * - Duplicate refund requests (pending/success) for the same payment are rejected.
 * - The Midtrans Server Key is used exclusively on the backend.
 */
export const createRefundService = async (
  paymentId: string,
  buyerId: string,
  amount?: number,
  reason?: string
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the payment row to prevent concurrent refund requests.
    const paymentResult = await client.query(
      `
      SELECT p.id, p.order_id, p.amount, p.payment_status,
             p.midtrans_order_id, o.buyer_id
      FROM payments p
      JOIN orders o ON o.id = p.order_id
      WHERE p.id = $1
      FOR UPDATE
      `,
      [paymentId]
    );

    const payment = paymentResult.rows[0];

    if (!payment) {
      await client.query("ROLLBACK");
      throw new Error("Pembayaran tidak ditemukan.");
    }

    // Only the buyer may refund their own payment.
    if (String(payment.buyer_id) !== buyerId) {
      await client.query("ROLLBACK");
      throw new Error("Anda tidak berhak meminta pengembalian pembayaran ini.");
    }

    // Refund only successful payments.
    if (payment.payment_status !== "paid") {
      await client.query("ROLLBACK");
      throw new Error("Hanya pembayaran yang lunas yang dapat dikembalikan dana.");
    }

    // No duplicate refund requests.
    const existingRefundResult = await client.query(
      `
      SELECT id, refund_status
      FROM refunds
      WHERE payment_id = $1
        AND refund_status IN ('pending', 'success')
      ORDER BY created_at DESC
      LIMIT 1
      `,
      [paymentId]
    );

    if (existingRefundResult.rows.length > 0) {
      const existing = existingRefundResult.rows[0];
      await client.query("ROLLBACK");
      if (existing.refund_status === "success") {
        throw new Error("Pembayaran ini sudah dikembalikan dana sebelumnya.");
      }
      throw new Error("Permintaan pengembalian dana masih diproses.");
    }

    // Determine refund amount (default = full paid amount).
    const paidAmount = Number(payment.amount);
    const refundAmount = amount != null ? Number(amount) : paidAmount;

    if (!Number.isSafeInteger(refundAmount) || refundAmount <= 0) {
      await client.query("ROLLBACK");
      throw new Error("Nominal pengembalian dana tidak valid.");
    }

    if (refundAmount > paidAmount) {
      await client.query("ROLLBACK");
      throw new Error(
        "Nominal pengembalian dana melebihi jumlah pembayaran."
      );
    }

    // Idempotency key for Midtrans refund request.
    const merchantRefundId = `SUPLAIN-REFUND-${paymentId}-${Date.now()}`;

    // A paid payment must retain its original Midtrans order reference.
    if (!payment.midtrans_order_id) {
      throw new Error("Referensi transaksi Midtrans tidak ditemukan.");
    }

    // Submit refund to Midtrans using the Server Key (backend only).
    let midtransResponse: MidtransRefundResponse | null = null;
    let refundStatus = "pending";

    {
      try {
        // Midtrans refund API identifies the original transaction by its
        // merchant order_id, not by the internal PostgreSQL payment row ID.
        midtransResponse = (await midtransTransaction.refund(
          String(payment.midtrans_order_id),
          {
            amount: refundAmount,
            reason: reason ?? null,
            merchant_refund_id: merchantRefundId,
          }
        )) as MidtransRefundResponse;

        const midtransStatus = String(midtransResponse.status ?? "").toLowerCase();

        if (midtransStatus === "success" || midtransStatus === "refunded") {
          refundStatus = "success";
        } else if (midtransStatus === "failed") {
          refundStatus = "failed";
        } else {
          refundStatus = "pending";
        }
      } catch (error) {
        // Midtrans API error - record as failed so it can be retried/investigated.
        refundStatus = "failed";
      }
    }

    // Store refund record.
    const refundResult = await client.query(
      `
      INSERT INTO refunds (
        payment_id,
        merchant_refund_id,
        midtrans_refund_id,
        amount,
        reason,
        refund_status
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
      `,
      [
        paymentId,
        merchantRefundId,
        midtransResponse?.refund_id ?? null,
        refundAmount,
        reason ?? null,
        refundStatus,
      ]
    );

    await client.query("COMMIT");

    return refundResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

/**
 * Get refund record for a payment (buyer or related supplier).
 */
export const getRefundByPaymentService = async (
  paymentId: string,
  userId: string
) => {
  const result = await pool.query(
    `
    SELECT r.*
    FROM refunds r
    JOIN payments p ON p.id = r.payment_id
    JOIN orders o ON o.id = p.order_id
    WHERE r.payment_id = $1
      AND (o.buyer_id = $2 OR o.supplier_id = $2)
    ORDER BY r.created_at DESC
    `,
    [paymentId, userId]
  );

  if (!result.rows[0]) {
    throw new Error("Data pengembalian dana tidak ditemukan.");
  }

  return result.rows[0];
};

/**
 * Get refund history for the authenticated buyer (owner).
 */
export const getRefundsByBuyerService = async (buyerId: string) => {
  const result = await pool.query(
    `
    SELECT r.*, p.midtrans_order_id, o.order_number
    FROM refunds r
    JOIN payments p ON p.id = r.payment_id
    JOIN orders o ON o.id = p.order_id
    WHERE o.buyer_id = $1
    ORDER BY r.created_at DESC
    `,
    [buyerId]
  );

  return result.rows;
};
