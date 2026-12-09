import { Router } from "express";

import {
  getStockMovements,
  getStockMovementsByProduct,
} from "../controllers/product-stock-movement.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

// Stock movement history (supplier only)
router.get(
  "/",
  authMiddleware,
  authorize("supplier"),
  getStockMovements
);

router.get(
  "/:productCode",
  authMiddleware,
  authorize("supplier"),
  getStockMovementsByProduct
);

export default router;
