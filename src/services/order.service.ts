
import { pool } from "../config/db.js";

import {
  createNotificationService,
} from "./notification.service.js";
import { createOrderStatusHistoryService } from "./order-status-history.service.js";

import type {
  CreateOrderInput,
  UpdateOrderNotesInput,
  UpdateOrderStatusInput,
} from "../validations/order.validation.js";

// Get all orders by buyer
export const getOrdersByBuyerService = async (buyerId: string) => {
  const result = await pool.query(
    `
    SELECT
      id,
      order_number,
      buyer_id,
      supplier_id,
      status,
      total_price,
      notes,
      ordered_at,
      updated_at,
      completed_at
    FROM orders
    WHERE buyer_id = $1
    ORDER BY ordered_at DESC
    `,
    [buyerId]
  );

  return result.rows;
};

// Get all orders by supplier
export const getOrdersBySupplierService = async (supplierId: string) => {
  const result = await pool.query(
    `
    SELECT
      id,
      order_number,
      buyer_id,
      supplier_id,
      status,
      total_price,
      notes,
      ordered_at,
      updated_at,
      completed_at
    FROM orders
    WHERE supplier_id = $1
    ORDER BY ordered_at DESC
    `,
    [supplierId]
  );

  return result.rows;
};

// Get order by ID
export const getOrderByIdService = async (
  orderId: string,
  userId: string,
  role: "owner" | "supplier"
) => {
  const result = await pool.query(
    `
    SELECT
      id,
      order_number,
      buyer_id,
      supplier_id,
      status,
      total_price,
      notes,
      ordered_at,
      updated_at,
      completed_at
    FROM orders
    WHERE id = $1
      AND (
        ($2 = 'owner' AND buyer_id = $3)
        OR
        ($2 = 'supplier' AND supplier_id = $3)
      )
    `,
    [orderId, role, userId]
  );

  return result.rows[0] ?? null;
};

// Create order
export const createOrderService = async (
  buyerId: string,
  data: CreateOrderInput
) => {
  const result = await pool.query(
    `
    INSERT INTO orders (
      buyer_id,
      supplier_id,
      total_price,
      notes
    )
    VALUES ($1, $2, 0, $3)
    RETURNING *
    `,
    [buyerId, data.supplier_id, data.notes ?? null]
  );

  const order = result.rows[0];

  // Notify supplier
  await createNotificationService(
    order.supplier_id,
    "Pesanan Baru",
    "Kamu menerima pesanan baru dari pemilik UMKM.",
    "new_order",
    order.id
  );

  return order;
};

// Update order status by supplier
export const updateOrderStatusService = async (
  orderId: string,
  supplierId: string,
  status: UpdateOrderStatusInput
) => {
  const result = await pool.query(
    `
    UPDATE orders
    SET
      status = $1,
      completed_at = CASE
        WHEN $1 = 'completed' THEN NOW()
        ELSE NULL
      END
    WHERE id = $2
      AND supplier_id = $3
      AND (
        (status = 'pending' AND $1 IN ('confirmed', 'rejected'))
        OR
        (status = 'confirmed' AND $1 = 'completed')
      )
    RETURNING *
    `,
    [status, orderId, supplierId]
  );

  const order = result.rows[0];

  if (!order) return null;

  // Record status history
  await createOrderStatusHistoryService(
    supplierId,
    {
      order_id: Number(order.id),
      previous_status: "pending",
      new_status: status,
    }
  );

  // Notify buyer based on order status
  if (status === "confirmed") {
    await createNotificationService(
      order.buyer_id,
      "Pesanan Dikonfirmasi",
      "Supplier telah mengonfirmasi pesanan kamu.",
      "order_confirmed",
      order.id
    );
  }

  if (status === "rejected") {
    await createNotificationService(
      order.buyer_id,
      "Pesanan Ditolak",
      "Maaf, supplier menolak pesanan kamu.",
      "order_rejected",
      order.id
    );
  }

  if (status === "completed") {
    await createNotificationService(
      order.buyer_id,
      "Pesanan Selesai",
      "Pesanan kamu telah diselesaikan oleh supplier.",
      "order_completed",
      order.id
    );
  }

  return order;
};

// Update order notes by buyer
export const updateOrderNotesService = async (
  orderId: string,
  buyerId: string,
  data: UpdateOrderNotesInput
) => {
  const result = await pool.query(
    `
    UPDATE orders
    SET notes = $1
    WHERE id = $2
      AND buyer_id = $3
      AND status = 'pending'
    RETURNING *
    `,
    [data.notes ?? null, orderId, buyerId]
  );

  return result.rows[0] ?? null;
};

// Cancel order by buyer
export const cancelOrderService = async (
  orderId: string,
  buyerId: string
) => {
  const result = await pool.query(
    `
    UPDATE orders
    SET
      status = 'cancelled',
      updated_at = NOW()
    WHERE id = $1
      AND buyer_id = $2
      AND status = 'pending'
    RETURNING *
    `,
    [orderId, buyerId]
  );

  const order = result.rows[0];

  if (!order) return null;

  // Record status history
  await createOrderStatusHistoryService(
    buyerId,
    {
      order_id: Number(order.id),
      previous_status: "pending",
      new_status: "cancelled",
    }
  );

  // Notify supplier
  await createNotificationService(
    order.supplier_id,
    "Pesanan Dibatalkan",
    "Owner telah membatalkan pesanan.",
    "order_cancelled",
    order.id
  );

  return order;
};
