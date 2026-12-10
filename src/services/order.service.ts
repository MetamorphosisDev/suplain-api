
import { pool } from "../config/db.js";
import { createNotificationService } from "./notification.service.js";
import { createOrderStatusHistoryService } from "./order-status-history.service.js";

import type {
  CreateOrderInput,
  UpdateOrderNotesInput,
  UpdateOrderStatusInput,
} from "../validations/order.validation.js";

interface OrderItemForStockCheck {
  product_code: string;
  product_name: string;
  quantity: number;
  stock: number;
}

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
  // Prevent self-order.
  if (buyerId === data.supplier_id) {
    throw new Error("You cannot place an order with your own supplier account.");
  }

  // Verify the supplier exists and has the supplier role.
  const supplierResult = await pool.query(
    `SELECT id, role FROM users WHERE id = $1`,
    [data.supplier_id]
  );
  const supplier = supplierResult.rows[0];
  if (!supplier) {
    throw new Error("Supplier not found.");
  }
  if (supplier.role !== "supplier") {
    throw new Error("Invalid supplier. Only supplier accounts can receive orders.");
  }

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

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

    // Insert order items; only active, available products with quantity above minimum.
    const itemsResult = await client.query(
      `
      INSERT INTO order_items (
        order_id,
        product_code,
        product_name,
        unit_name,
        unit_price,
        quantity,
        subtotal,
        product_image_url
      )
      SELECT
        $1,
        p.code,
        p.name,
        u.name,
        p.price,
        item.quantity,
        ROUND(p.price * item.quantity),
        p.image_url
      FROM jsonb_to_recordset($2::jsonb)
        AS item(product_code VARCHAR(20), quantity NUMERIC(12,3))
      JOIN products p ON p.code = item.product_code
        AND p.is_active = TRUE
        AND p.is_available = TRUE
      JOIN product_units u ON u.id = p.unit_id
      WHERE item.quantity >= p.minimum_order_quantity
      RETURNING *
      `,
      [order.id, JSON.stringify(data.items)]
    );

    // Item count mismatch means a product was unavailable or below minimum order.
    if (itemsResult.rows.length !== data.items.length) {
      throw new Error(
        "One or more products are unavailable or below the minimum order quantity."
      );
    }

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

    // Notify the supplier outside the transaction (best-effort).
    try {
      await createNotificationService(
        String(order.supplier_id),
        "New Order",
        "You have received a new order from a business owner.",
        "new_order",
        Number(order.id)
      );
    } catch (error) {
      console.error("Failed to send new order notification:", error);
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

// Update order status by supplier.
// Returns the updated order, null (not found / wrong supplier), or
// "invalid-transition" (illegal status transition → 409).
export const updateOrderStatusService = async (
  orderId: string,
  supplierId: string,
  status: UpdateOrderStatusInput
): Promise<Record<string, unknown> | null | "invalid-transition"> => {
  const client = await pool.connect();

  // orders.id is bigint; cast to number for the query.
  const orderIdNum = parseInt(orderId, 10);
  if (isNaN(orderIdNum)) {
    throw new Error("Invalid order ID");
  }

  let updatedOrder: Record<string, unknown> | null = null;

  try {
    await client.query("BEGIN");

    // Row-lock the order to serialize concurrent status updates.
    const currentResult = await client.query(
      `
      SELECT id, buyer_id, status, order_number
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

    const isValidTransition =
      (previousStatus === "pending" &&
        (status === "confirmed" || status === "rejected")) ||
      (previousStatus === "confirmed" && status === "completed");

    if (!isValidTransition) {
      await client.query("ROLLBACK");
      return "invalid-transition";
    }

    // Confirming a pending order deducts stock and records the movement.
    if (previousStatus === "pending" && status === "confirmed") {
      const itemsResult = await client.query<OrderItemForStockCheck>(
        `
        SELECT
          oi.product_code,
          oi.product_name,
          oi.quantity,
          p.stock
        FROM order_items oi
        JOIN products p ON p.code = oi.product_code
        WHERE oi.order_id = $1
          AND p.is_active = TRUE
          AND p.is_available = TRUE
          AND p.supplier_id = $2
        `,
        [orderIdNum, supplierId]
      );

      const items = itemsResult.rows;

      if (items.length === 0) {
        await client.query("ROLLBACK");
        throw new Error("The order does not contain any valid items.");
      }

      // The JOIN should filter to this supplier's products; guard against the mismatch.
      if (items.length !== itemsResult.rowCount) {
        await client.query("ROLLBACK");
        throw new Error("One or more products are unavailable.");
      }

      for (const item of items) {
        const quantity = Number(item.quantity);

        // Only deduct when sufficient stock remains.
        const stockUpdateResult = await client.query(
          `
          UPDATE products
          SET stock = stock - $1,
              updated_at = NOW()
          WHERE code = $2
            AND supplier_id = $3
            AND is_active = TRUE
            AND is_available = TRUE
            AND stock >= $1
          RETURNING (stock + $1) AS stock_before, stock AS stock_after
          `,
          [quantity, item.product_code, supplierId]
        );

        if (stockUpdateResult.rows.length === 0) {
          await client.query("ROLLBACK");
          throw new Error(
            `Insufficient stock for product "${item.product_name}". ` +
            `Available: ${Number(item.stock)}, Required: ${quantity}.`
          );
        }

        const { stock_before, stock_after } = stockUpdateResult.rows[0];

        await client.query(
          `
          INSERT INTO product_stock_movements (
            product_code,
            movement_type,
            quantity_change,
            stock_before,
            stock_after,
            order_id,
            note,
            created_by
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          `,
          [
            item.product_code,
            "order",
            -quantity, // OUT movement is negative
            Number(stock_before),
            Number(stock_after),
            orderIdNum,
            `Konfirmasi pesanan ${currentOrder.order_number}`,
            supplierId
          ]
        );
      }
    }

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

  const notifications: Record<
    UpdateOrderStatusInput,
    {
      title: string;
      message: string;
      type: "order_confirmed" | "order_rejected" | "order_completed";
    }
  > = {
    confirmed: {
      title: "Order Confirmed",
      message: "The supplier has confirmed your order.",
      type: "order_confirmed",
    },
    rejected: {
      title: "Order Rejected",
      message: "The supplier has rejected your order.",
      type: "order_rejected",
    },
    completed: {
      title: "Order Completed",
      message: "Your order has been completed by the supplier.",
      type: "order_completed",
    },
  };

  const notification = notifications[status];

  if (notification) {
    try {
      await createNotificationService(
        String(updatedOrder.buyer_id),
        notification.title,
        notification.message,
        notification.type,
        Number(updatedOrder.id)
      );
    } catch (error) {
      console.error("Failed to send order status notification:", error);
    }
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
      "Order Cancelled",
      "The owner has cancelled the order.",
      "order_cancelled",
      Number(order.id)
    );
  } catch (error) {
    console.error("Failed to send cancellation notification:", error);
  }

  return order;
};
