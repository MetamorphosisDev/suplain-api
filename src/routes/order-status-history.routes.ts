
import { Router } from "express";
import { getOrderStatusHistories } from "../controllers/order-status-history.controller.js";

const router = Router();

// Get order status histories
router.get(
  "/:id/status-history",
  getOrderStatusHistories
);

export default router;
