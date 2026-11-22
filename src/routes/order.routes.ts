import { Router } from "express";

import {
  getOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
  updateOrderNotes,
  cancelOrder,
} from "../controllers/order.controller.js";

import {
  getOrderItems,
  createOrderItems,
  updateOrderItem,
  deleteOrderItem,
} from "../controllers/order-item.controller.js";

import { getOrderStatusHistories } from "../controllers/order-status-history.controller.js";

import { authorize } from "../middleware/role.middleware.js";

// Order routes — mounted at /orders
const ordersRouter = Router();

// Get all orders (Owner & Supplier)
ordersRouter.get("/", getOrders);

// Get order by ID (Owner & Supplier)
ordersRouter.get("/:id", getOrderById);

// Create order (Owner)
ordersRouter.post("/", authorize("owner"), createOrder);

// Update order status (Supplier)
ordersRouter.patch("/:id/status", authorize("supplier"), updateOrderStatus);

// Update order notes (Owner)
ordersRouter.patch("/:id/notes", authorize("owner"), updateOrderNotes);

// Cancel order (Owner)
ordersRouter.patch("/:id/cancel", authorize("owner"), cancelOrder);

// Get all order items (Owner & Supplier)
ordersRouter.get("/:id/items", getOrderItems);

// Create order items (Owner)
ordersRouter.post("/:id/items", authorize("owner"), createOrderItems);

// Update order item quantity (Owner)
ordersRouter.patch("/items/:itemId", authorize("owner"), updateOrderItem);

// Delete order item (Owner)
ordersRouter.delete("/items/:itemId", authorize("owner"), deleteOrderItem);

// Get order status histories
ordersRouter.get("/:id/status-history", getOrderStatusHistories);

export default ordersRouter;
