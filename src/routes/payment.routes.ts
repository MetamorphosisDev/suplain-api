
import { Router } from "express";

import {
  createPayment,
  getPaymentByOrder,
} from "../controllers/payment.controller.js";

import { authorize } from "../middleware/role.middleware.js";

const router = Router();

// Create payment
router.post("/:orderId", authorize("owner"), createPayment);

// Get payment by order ID
router.get("/:orderId", authorize("owner"), getPaymentByOrder);

export default router;
