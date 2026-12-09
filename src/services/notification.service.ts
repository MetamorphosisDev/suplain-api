import { pool } from "../config/db.js";

// Create notification
export const createNotificationService = async (
  userId: string,
  title: string,
  message: string,
  type:
    | "new_order"
    | "order_confirmed"
    | "order_rejected"
    | "order_completed"
    | "order_cancelled"
    | "payment_paid"
    | "stock_update",
  orderId?: number
) => {
  const result = await pool.query(
    `
    INSERT INTO notifications (
      user_id,
      title,
      message,
      type,
      order_id
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *
    `,
    [userId, title, message, type, orderId ?? null]
  );

  return result.rows[0];
};

// Get my notifications
export const getMyNotificationsService = async (userId: string) => {
  const result = await pool.query(
    `
    SELECT *
    FROM notifications
    WHERE user_id = $1
    ORDER BY created_at DESC
    `,
    [userId]
  );

  return result.rows;
};

// Get my notification by id
export const getMyNotificationByIdService = async (
  notificationId: string,
  userId: string
) => {
  const result = await pool.query(
    `
    SELECT *
    FROM notifications
    WHERE id = $1 AND user_id = $2
    `,
    [notificationId, userId]
  );

  return result.rows[0] ?? null;
};