
import { Router } from "express";

import {
  getStockMovements,
  getStockMovementsByProduct,
} from "../controllers/product-stock-movement.controller.js";

import { authorize } from "../middleware/role.middleware.js";

const router = Router();

router.get("/", authorize("supplier"), getStockMovements);

router.get("/:productCode", authorize("supplier"), getStockMovementsByProduct);

export default router;
