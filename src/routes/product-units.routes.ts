import { Router } from "express";

import {
  getAllProductUnits,
  getProductUnitsById,
} from "../controllers/product-units.controller.js";

const router = Router();

// Get all product units (public)
router.get("/", getAllProductUnits);

// Get product unit by id (public)
router.get("/:id", getProductUnitsById);

export default router;
