import { Router } from "express";

import {
  getAllProductUnits,
  getProductUnitsById,
} from "../controllers/product-units.controller.js";

const router = Router();

// get all product units (public)
router.get("/", getAllProductUnits);

// get product unit by id (public)
router.get("/:id", getProductUnitsById);

export default router;
