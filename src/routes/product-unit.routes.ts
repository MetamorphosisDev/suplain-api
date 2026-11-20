import { Router } from "express";
import { rateLimitAcces } from "../middleware/settings/rate-limit.middleware.js";
import { getAllProductUnits, getProductUnitsById } from "../controllers/product-unit.controller.js";

const router = Router()

router.get("/", rateLimitAcces(5, "Terlalu banyak percobaan"), getAllProductUnits)
router.get("/:id", rateLimitAcces(5, "Terlalu banyak percobaan"), getProductUnitsById)

export default router