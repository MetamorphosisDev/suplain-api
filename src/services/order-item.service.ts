
import { pool } from "../config/db.js";
import type { PoolClient } from "pg";

import type {
  CreateOrderItemsInput,
  UpdateOrderItemInput,
} from "../validations/order-item.validation.js";

// calculate order total
const updateOrderTotal = async (client: PoolClient, orderId: string) => {
  await client.query(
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

// get all order items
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

// create order items
export const createOrderItemsService = async (
  orderId: string,
  data: CreateOrderItemsInput
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // check order
    const orderResult = await client.query(
      `
      SELECT id
      FROM orders
      WHERE id = $1 AND status = 'pending'
      FOR UPDATE
      `,
      [orderId]
    );

    if (!orderResult.rows[0]) {
      throw new Error("Pesanan tidak ditemukan atau tidak dapat diubah.");
    }

    // insert order items
    const result = await client.query(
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

    if (result.rows.length !== data.items.length) {
      throw new Error("Beberapa produk tidak ditemukan.");
    }

    await updateOrderTotal(client, orderId);

    await client.query("COMMIT");

    return result.rows;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

// update order item quantity
export const updateOrderItemService = async (
  orderItemId: string,
  buyerId: string,
  data: UpdateOrderItemInput
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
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

    if (!orderItem) {
      await client.query("ROLLBACK");
      return null;
    }

    await updateOrderTotal(client, String(orderItem.order_id));

    await client.query("COMMIT");

    return orderItem;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

// delete order item
export const deleteOrderItemService = async (
  orderItemId: string,
  buyerId: string
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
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

    if (!orderItem) {
      await client.query("ROLLBACK");
      return null;
    }

    await updateOrderTotal(client, String(orderItem.order_id));

    await client.query("COMMIT");

    return orderItem;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
