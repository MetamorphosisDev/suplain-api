
import { pool } from "../config/db.js";
import type {
  CreateOrderItemsInput,
  UpdateOrderItemInput,
} from "../validations/order-item.validation.js";

// Calculate order total
const updateOrderTotal = async (orderId: string) => {
  await pool.query(
    `
    UPDATE orders
    SET total_price = (
      SELECT COALESCE(SUM(subtotal), 0)
      FROM order_items
      WHERE order_id = $1
    )
    WHERE id = $1
    `,
    [orderId]
  );
};

// Get all order items
export const getOrderItemsService = async (orderId: string) => {
  const result = await pool.query(
    `
    SELECT *
    FROM order_items
    WHERE order_id = $1
    ORDER BY created_at ASC
    `,
    [orderId]
  );

  return result.rows;
};

// Create order items
export const createOrderItemsService = async (
  orderId: string,
  data: CreateOrderItemsInput
) => {
  const result = await pool.query(
    `
    INSERT INTO order_items (
      order_id,
      product_code,
      product_name,
      unit_name,
      unit_price,
      quantity,
      subtotal
    )
    SELECT
      $1,
      p.code,
      p.name,
      u.name,
      p.price,
      item.quantity,
      ROUND(p.price * item.quantity)
    FROM jsonb_to_recordset($2::jsonb)
      AS item(product_code VARCHAR(20), quantity NUMERIC(12,3))
    JOIN products p ON p.code = item.product_code
    JOIN product_units u ON u.id = p.unit_id
    RETURNING *
    `,
    [orderId, JSON.stringify(data.items)]
  );

  // If no rows were inserted, at least one product code was invalid
  if (result.rows.length === 0) {
    return null;
  }

  await updateOrderTotal(orderId);

  return result.rows;
};

// Update order item quantity
export const updateOrderItemService = async (
  orderItemId: string,
  buyerId: string,
  data: UpdateOrderItemInput
) => {
  const result = await pool.query(
    `
    UPDATE order_items oi
    SET
      quantity = $1::NUMERIC,
      subtotal = ROUND(oi.unit_price * $1::NUMERIC)
    FROM orders o
    WHERE oi.id = $2
      AND oi.order_id = o.id
      AND o.buyer_id = $3
      AND o.status = 'pending'
    RETURNING oi.*
    `,
    [data.quantity, orderItemId, buyerId]
  );

  const orderItem = result.rows[0];

  if (!orderItem) return null;

  await updateOrderTotal(orderItem.order_id);

  return orderItem;
};

// Delete order item
export const deleteOrderItemService = async (
  orderItemId: string,
  buyerId: string
) => {
  const result = await pool.query(
    `
    DELETE FROM order_items oi
    USING orders o
    WHERE oi.id = $1
      AND oi.order_id = o.id
      AND o.buyer_id = $2
      AND o.status = 'pending'
    RETURNING oi.*
    `,
    [orderItemId, buyerId]
  );

  const orderItem = result.rows[0];

  if (!orderItem) return null;

  await updateOrderTotal(orderItem.order_id);

  return orderItem;
};
