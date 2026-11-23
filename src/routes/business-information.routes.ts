import { Router } from "express";

import { createBusinessInformation } from "../controllers/business-information.controller.js";
import { authorize } from "../middleware/role.middleware.js";
import { rateLimitAcces } from "../middleware/settings/rate-limit.middleware.js";

const router = Router();

// business information
router.post(
  "/",
  authorize("supplier"),
  rateLimitAcces(5, "Terlalu banyak percobaan. Coba lagi nanti"),
  createBusinessInformation
);

export default router;