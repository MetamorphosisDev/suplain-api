import { Router } from "express";

import { createBusinessInformation } from "../controllers/business-information.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

// create business information (supplier only)
router.post(
  "/",
  authMiddleware,
  authorize("supplier"),
  createBusinessInformation
);

export default router;
