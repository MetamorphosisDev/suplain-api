import { Router } from "express";

import {
  createPayment,
  getPaymentByOrder,
  midtransNotification,
} from "../controllers/payment.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

// MIDTRANS WEBHOOK (PUBLIC)
router.post("/notification", midtransNotification);

// CREATE PAYMENT (OWNER)
router.post(
  "/:orderId",
  authMiddleware,
  authorize("owner"),
  createPayment
);

// GET PAYMENT (OWNER / SUPPLIER TERKAIT)
router.get(
  "/:orderId",
  authMiddleware,
  getPaymentByOrder
);

export default router;