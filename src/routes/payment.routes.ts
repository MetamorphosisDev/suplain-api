import { Router } from "express";

import {
  createPayment,
  getPaymentByOrder,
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

export default router;