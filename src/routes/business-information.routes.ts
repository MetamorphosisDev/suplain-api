import { createBusinessInformation } from "../controllers/business-information.controller.js";
import { Router } from "express";
import { rateLimitAcces } from "../middleware/settings/rate-limit.middleware.js";
import { authorize } from "../middleware/role.middleware.js";

const router = Router()

router.post("/",
  authorize("supplier"),
  rateLimitAcces(5, "Terlalu banyak percobaan. Coba lagi nanti"),
  createBusinessInformation)

export default router