import { Router } from "express";

import {
  createPayment,
  getPaymentByOrder,
  getPaymentsHistory,
  getSupplierEarnings,
  getPaymentMethods,
  checkPaymentStatus,
} from "../controllers/payment.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

// Static routes must be registered before dynamic routes such as /:orderId.
// Otherwise GET /methods is interpreted as GET /:orderId with orderId="methods".
router.get("/methods", getPaymentMethods);

// Supplier earnings must be registered before the dynamic /:orderId route.
router.get(
  "/supplier/earnings",
  authMiddleware,
  authorize("supplier"),
  getSupplierEarnings
);

// Payment history (owner)
router.get(
  "/",
  authMiddleware,
  authorize("owner"),
  getPaymentsHistory
);

// Explicit fresh status check (POST avoids stale GET cache in clients).
router.post(
  "/:orderId/check-status",
  authMiddleware,
  authorize("owner"),
  checkPaymentStatus
);

// Create payment (owner)
router.post(
  "/:orderId",
  authMiddleware,
  authorize("owner"),
  createPayment
);

// Get payment (owner / related supplier)
router.get(
  "/:orderId",
  authMiddleware,
  getPaymentByOrder
);

export default router;
