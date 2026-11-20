
import { pool } from "../config/db.js";
import type { CreateOrderStatusHistoryInput } from "../validations/order-status-history.validation.js";

// Get order status histories
export const getOrderStatusHistoriesService = async (
  orderId: string,
  userId: string,
  role: "owner" | "supplier"
) => {
  const result = await pool.query(
    `
    SELECT osh.*
    FROM order_status_histories osh
    JOIN orders o ON o.id = osh.order_id
    WHERE osh.order_id = $1
      AND (
        ($2 = 'owner' AND o.buyer_id = $3)
        OR ($2 = 'supplier' AND o.supplier_id = $3)
      )
    ORDER BY osh.created_at DESC
    `,
    [orderId, role, userId]
  );

  return result.rows;
};

// Create order status history
export const createOrderStatusHistoryService = async (
  changedBy: string,
  data: CreateOrderStatusHistoryInput
) => {
  const result = await pool.query(
    `
    INSERT INTO order_status_histories (
      order_id,
      previous_status,
      new_status,
      changed_by,
      note
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *
    `,
    [
      data.order_id,
      data.previous_status ?? null,
      data.new_status,
      changedBy,
      data.note ?? null,
    ]
  );

  return result.rows[0];
};
