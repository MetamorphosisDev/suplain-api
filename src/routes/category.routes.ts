
import { Router } from "express";

import {
  getAllCategories,
  getCategoryById,
} from "../controllers/category.controller.js";

import { rateLimitAcces } from "../middleware/settings/rate-limit.middleware.js";

const router = Router();

router.get(
  "/",
  rateLimitAcces(5, "Terlalu banyak percobaan"),
  getAllCategories
);

router.get(
  "/:id",
  rateLimitAcces(5, "Terlalu banyak percobaan"),
  getCategoryById
);

export default router;
