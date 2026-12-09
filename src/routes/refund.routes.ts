import { Router } from "express";

import {
  createRefund,
  getRefundByPayment,
  getMyRefunds,
} from "../controllers/refund.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

// Initiate refund for a payment (owner)
router.post(
  "/:paymentId",
  authMiddleware,
  authorize("owner"),
  createRefund
);

// Get refund for a payment (owner / supplier terkait)
router.get(
  "/:paymentId",
  authMiddleware,
  getRefundByPayment
);

// Refund history (owner)
router.get(
  "/",
  authMiddleware,
  authorize("owner"),
  getMyRefunds
);

export default router;
