
import { Router } from "express";
import {
  getOrderItems,
  createOrderItems,
  updateOrderItem,
  deleteOrderItem,
} from "../controllers/order-item.controller.js";
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

// Get all order items (Owner & Supplier)
router.get(
  "/:id/items",
  getOrderItems
);

// Create order items (Owner)
router.post(
  "/:id/items",
  authorize("owner"),
  createOrderItems
);

// Update order item quantity (Owner)
router.patch(
  "/items/:itemId",
  authorize("owner"),
  updateOrderItem
);

// Delete order item (Owner)
router.delete(
  "/items/:itemId",
  authorize("owner"),
  deleteOrderItem
);

export default router;
