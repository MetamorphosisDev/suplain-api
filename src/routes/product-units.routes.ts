
import { Router } from "express";

import {
  getAllProductUnits,
  getProductUnitsById,
} from "../controllers/product-units.controller.js";

import { rateLimitAcces } from "../middleware/settings/rate-limit.middleware.js";

const router = Router();

router.get(
  "/",
  rateLimitAcces(10, "Terlalu banyak percobaan"),
  getAllProductUnits
);

router.get(
  "/:id",
  rateLimitAcces(10, "Terlalu banyak percobaan"),
  getProductUnitsById
);

export default router;
