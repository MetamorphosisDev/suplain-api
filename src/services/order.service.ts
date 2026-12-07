
import { pool } from "../config/db.js";
import { createNotificationService } from "./notification.service.js";
import { createOrderStatusHistoryService } from "./order-status-history.service.js";

import type {
  CreateOrderInput,
  UpdateOrderNotesInput,
  UpdateOrderStatusInput,
} from "../validations/order.validation.js";

// Interface for order items with product stock info
interface OrderItemForStockCheck {
  product_code: string;
  product_name: string;
  quantity: number;
  stock: number;
}

// get all orders by buyer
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

// get all orders by supplier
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

// get order by id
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

// create order with items
export const createOrderService = async (
  buyerId: string,
  data: CreateOrderInput
) => {
  // Prevent self-order
  if (buyerId === data.supplier_id) {
    throw new Error("Tidak dapat memesan dari akun Anda sendiri.");
  }

  // Verify supplier exists and has supplier role
  const supplierResult = await pool.query(
    `SELECT id, role FROM users WHERE id = $1`,
    [data.supplier_id]
  );
  const supplier = supplierResult.rows[0];
  if (!supplier) {
    throw new Error("Pemasok tidak ditemukan.");
  }
  if (supplier.role !== "supplier") {
    throw new Error("Pemasok tidak valid. Hanya akun supplier yang dapat menerima pesanan.");
  }

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // create order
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

    // insert order items (only active, available products)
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

    // validate inserted items
    if (itemsResult.rows.length !== data.items.length) {
      throw new Error(
        "Satu atau lebih produk tidak tersedia atau jumlah di bawah minimum."
      );
    }

    // calculate order total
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

    // notify supplier after successful transaction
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

// update order status by supplier
export const updateOrderStatusService = async (
  orderId: string,
  supplierId: string,
  status: UpdateOrderStatusInput
) => {
  const client = await pool.connect();

  if (!/^[1-9]\d*$/.test(orderId)) {
    throw new Error("Invalid order ID");
  }

  let updatedOrder: Record<string, unknown> | null = null;

  try {
    await client.query("BEGIN");

    // get current order with row lock
    const currentResult = await client.query(
      `
      SELECT id, buyer_id, status, order_number
      FROM orders
      WHERE id = $1
        AND supplier_id = $2
      FOR UPDATE
      `,
      [orderId, supplierId]
    );

    const currentOrder = currentResult.rows[0];

    if (!currentOrder) {
      await client.query("ROLLBACK");
      return null;
    }

    const previousStatus = currentOrder.status;

    // validate status transition
    const isValidTransition =
      (previousStatus === "pending" &&
        (status === "confirmed" || status === "rejected")) ||
      (previousStatus === "confirmed" && status === "completed");

    if (!isValidTransition) {
      await client.query("ROLLBACK");
      return null;
    }

    // A supplier cannot complete an order before the owner payment is verified.
    if (status === "completed") {
      const paymentResult = await client.query(
        "SELECT payment_status FROM payments WHERE order_id = $1 FOR UPDATE",
        [orderId]
      );
      if (paymentResult.rows[0]?.payment_status !== "paid") {
        await client.query("ROLLBACK");
        throw new Error("Pesanan hanya dapat diselesaikan setelah pembayaran terkonfirmasi.");
      }
    }

    // If confirming a pending order, deduct stock
    if (previousStatus === "pending" && status === "confirmed") {
      // fetch order items with current product stock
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
        [orderId, supplierId]
      );

      const items = itemsResult.rows;

      if (items.length === 0) {
        await client.query("ROLLBACK");
        throw new Error("Tidak ada item pesanan yang valid.");
      }

      // Verify all order items belong to the supplier
      if (items.length !== itemsResult.rowCount) {
        // This shouldn't happen with the JOIN, but double-check
        await client.query("ROLLBACK");
        throw new Error("Satu atau lebih produk tidak tersedia.");
      }

      // Deduct stock for each item and record stock movement
      for (const item of items) {
        const quantity = Number(item.quantity);

        // Conditional update: only deduct if sufficient stock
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
            `Stok tidak mencukupi untuk produk "${item.product_name}". ` +
            `Tersedia: ${Number(item.stock)}, Dibutuhkan: ${quantity}.`
          );
        }

        const { stock_before, stock_after } = stockUpdateResult.rows[0];

        // Record stock movement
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
            -quantity, // negative for OUT movement
            Number(stock_before),
            Number(stock_after),
            orderId,
            `Konfirmasi pesanan ${currentOrder.order_number}`,
            supplierId
          ]
        );
      }
    }

    // update order status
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
      [status, orderId]
    );

    updatedOrder = result.rows[0];

    // save status history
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
      [orderId, previousStatus, status, supplierId]
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  if (!updatedOrder) return null;

  // notification messages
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

  // notify buyer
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

// update order notes by buyer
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

// cancel order by buyer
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

  // record status history
  await createOrderStatusHistoryService(buyerId, {
    order_id: Number(order.id),
    previous_status: "pending",
    new_status: "cancelled",
  });

  // notify supplier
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
