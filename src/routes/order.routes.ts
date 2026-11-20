
import { Router } from "express";
import {
  getOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
  updateOrderNotes,
  cancelOrder,
} from "../controllers/order.controller.js";;
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

// Get all orders (Owner & Supplier)
router.get("/", getOrders);

// Get order by ID (Owner & Supplier)
router.get("/:id", getOrderById);

// Create order (Owner)
router.post(
  "/",
  authorize("owner"),
  createOrder
);

// Update order status (Supplier)
router.patch(
  "/:id/status",
  authorize("supplier"),
  updateOrderStatus
);

// Update order notes (Owner)
router.patch(
  "/:id/notes",
  authorize("owner"),
  updateOrderNotes
);

// Cancel order (Owner)
router.patch(
  "/:id/cancel",
  authorize("owner"),
  cancelOrder
);

export default router;
