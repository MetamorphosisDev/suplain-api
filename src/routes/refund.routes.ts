import { Router } from "express";

import {
  createRefund,
  getRefundByPayment,
  getMyRefunds,
} from "../controllers/refund.controller.js";

import { authorize } from "../middleware/role.middleware.js";

const router = Router();

// initiate refund for a payment (owner)
router.post(
  "/:paymentId",
  authorize("owner"),
  createRefund
);

// get refund for a payment (owner / supplier terkait)
router.get(
  "/:paymentId",
  getRefundByPayment
);

// refund history (owner)
router.get(
  "/",
  authorize("owner"),
  getMyRefunds
);

export default router;
