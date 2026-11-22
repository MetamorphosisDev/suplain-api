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

const router = Router();

// ---- Order CRUD ----
router.get("/", getOrders);
router.get("/:id", getOrderById);
router.post("/", authorize("owner"), createOrder);

// ---- Order Status ----
router.patch("/:id/status", authorize("supplier"), updateOrderStatus);
router.patch("/:id/notes", authorize("owner"), updateOrderNotes);
router.patch("/:id/cancel", authorize("owner"), cancelOrder);

// ---- Order Items ----
router.get("/:id/items", getOrderItems);
router.post("/:id/items", authorize("owner"), createOrderItems);
router.patch("/items/:itemId", authorize("owner"), updateOrderItem);
router.delete("/items/:itemId", authorize("owner"), deleteOrderItem);

// ---- Order Status History ----
router.get("/:id/status-history", getOrderStatusHistories);

export default router;
