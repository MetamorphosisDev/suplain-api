
import { Router } from "express";
import {
  getStockMovements,
  getStockMovementsByProduct,
  createStockMovement,
} from "../controllers/product-stock-movement.js"
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

// Get all stock movements
router.get(
  "/",
  authorize("supplier"),
  getStockMovements
);

// Get stock movements by product
router.get(
  "/:productCode",
  authorize("supplier"),
  getStockMovementsByProduct
);

// Create stock movement
router.post(
  "/",
  authorize("supplier"),
  createStockMovement
);

export default router;
