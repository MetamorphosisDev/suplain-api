import { Router } from "express";

import { createBusinessInformation } from "../controllers/business-information.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";
import { rateLimitAcces } from "../middleware/settings/rate-limit.middleware.js";

const router = Router();

// create business information (supplier only)
router.post(
  "/",
  authMiddleware,
  authorize("supplier"),
  rateLimitAcces(5, "Terlalu banyak percobaan. Coba lagi nanti"),
  createBusinessInformation
);

export default router;
