import { Router } from "express";

import {
  createPayment,
  getPaymentByOrder,
  getPaymentsHistory,
  getPaymentMethods,
} from "../controllers/payment.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

// create payment (owner)
router.post(
  "/:orderId",
  authMiddleware,
  authorize("owner"),
  createPayment
);

// get payment (owner / supplier terkait)
router.get(
  "/:orderId",
  authMiddleware,
  getPaymentByOrder
);

// payment history (owner)
router.get(
  "/",
  authMiddleware,
  authorize("owner"),
  getPaymentsHistory
);

// available payment methods
router.get(
  "/methods",
  getPaymentMethods
);

export default router;
