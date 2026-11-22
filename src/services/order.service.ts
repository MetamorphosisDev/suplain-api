
import { pool } from "../config/db.js";
import { createNotificationService } from "./notification.service.js";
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
        OR ($2 = 'supplier' AND supplier_id = $3)
      )
    `,
    [orderId, role, userId]
  );

  return result.rows[0] ?? null;
};

// Create order with items
export const createOrderService = async (
  buyerId: string,
  data: CreateOrderInput
) => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // Create order
    const orderResult = await client.query(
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

    const order = orderResult.rows[0];

    // Insert order items
    const itemsResult = await client.query(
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
      [order.id, JSON.stringify(data.items)]
    );

    // Validate inserted items
    if (itemsResult.rows.length !== data.items.length) {
      throw new Error("Satu atau lebih produk tidak ditemukan.");
    }

    // Calculate order total
    const totalResult = await client.query(
      `
      UPDATE orders
      SET total_price = (
        SELECT COALESCE(SUM(subtotal), 0)
        FROM order_items
        WHERE order_id = $1
      )
      WHERE id = $1
      RETURNING *
      `,
      [order.id]
    );

    const updatedOrder = totalResult.rows[0];

    await client.query("COMMIT");
    transactionStarted = false;

    // Notify supplier after successful transaction
    try {
      await createNotificationService(
        String(order.supplier_id),
        "Pesanan Baru",
        "Kamu menerima pesanan baru dari pemilik UMKM.",
        "new_order",
        Number(order.id)
      );
    } catch (error) {
      console.error("Gagal mengirim notifikasi pesanan baru:", error);
    }

    return {
      ...updatedOrder,
      order_items: itemsResult.rows,
    };
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }

    throw error;
  } finally {
    client.release();
  }
};

// Update order status by supplier
export const updateOrderStatusService = async (
  orderId: string,
  supplierId: string,
  status: UpdateOrderStatusInput
) => {
  const client = await pool.connect();

  // Cast orderId to number since orders.id is BIGINT
  const orderIdNum = parseInt(orderId, 10);
  if (isNaN(orderIdNum)) {
    throw new Error("Invalid order ID");
  }

  let updatedOrder: Record<string, unknown> | null = null;

  try {
    await client.query("BEGIN");

    // Get current order
    const currentResult = await client.query(
      `
      SELECT id, buyer_id, status
      FROM orders
      WHERE id = $1
        AND supplier_id = $2
      FOR UPDATE
      `,
      [orderIdNum, supplierId]
    );

    const currentOrder = currentResult.rows[0];

    if (!currentOrder) {
      await client.query("ROLLBACK");
      return null;
    }

    const previousStatus = currentOrder.status;

    // Validate status transition
    const isValidTransition =
      (previousStatus === "pending" &&
        (status === "confirmed" || status === "rejected")) ||
      (previousStatus === "confirmed" && status === "completed");

    if (!isValidTransition) {
      await client.query("ROLLBACK");
      return null;
    }

    // Update order status
    const result = await client.query(
      `
      UPDATE orders
      SET
        status = $1::varchar,
        completed_at = CASE
          WHEN $1::varchar = 'completed' THEN NOW()
          ELSE NULL
        END
      WHERE id = $2
      RETURNING *
      `,
      [status, orderIdNum]
    );

    updatedOrder = result.rows[0];

    // Save status history
    await client.query(
      `
      INSERT INTO order_status_histories (
        order_id,
        previous_status,
        new_status,
        changed_by
      )
      VALUES ($1, $2, $3, $4)
      `,
      [orderIdNum, previousStatus, status, supplierId]
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  if (!updatedOrder) return null;

  // Notification messages
  const notifications: Record<
    UpdateOrderStatusInput,
    {
      title: string;
      message: string;
      type: "order_confirmed" | "order_rejected" | "order_completed";
    }
  > = {
    confirmed: {
      title: "Pesanan Dikonfirmasi",
      message: "Supplier telah mengonfirmasi pesanan kamu.",
      type: "order_confirmed",
    },
    rejected: {
      title: "Pesanan Ditolak",
      message: "Maaf, supplier menolak pesanan kamu.",
      type: "order_rejected",
    },
    completed: {
      title: "Pesanan Selesai",
      message: "Pesanan kamu telah diselesaikan oleh supplier.",
      type: "order_completed",
    },
  };

  const notification = notifications[status];

  // Notify buyer
  try {
    await createNotificationService(
      String(updatedOrder.buyer_id),
      notification.title,
      notification.message,
      notification.type,
      Number(updatedOrder.id)
    );
  } catch (error) {
    console.error("Gagal mengirim notifikasi perubahan status:", error);
  }

  return updatedOrder;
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
  await createOrderStatusHistoryService(buyerId, {
    order_id: Number(order.id),
    previous_status: "pending",
    new_status: "cancelled",
  });

  // Notify supplier
  try {
    await createNotificationService(
      String(order.supplier_id),
      "Pesanan Dibatalkan",
      "Owner telah membatalkan pesanan.",
      "order_cancelled",
      Number(order.id)
    );
  } catch (error) {
    console.error("Gagal mengirim notifikasi pembatalan:", error);
  }

  return order;
};
