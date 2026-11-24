import { Router } from "express";

import {
  getHomeProfile,
  getAllBusinessProfiles,
  getBusinessProfileById,
  createBusinessProfile,
  updateBusinessProfile,
  deleteBusinessProfile,
} from "../controllers/business-profiles.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";
import { uploadImage } from "../middleware/upload.middleware.js";
import { rateLimitAcces } from "../middleware/settings/rate-limit.middleware.js";

const router = Router();

const businessImageFields = uploadImage.fields([
  { name: "business_logo", maxCount: 1 },
  { name: "business_image", maxCount: 1 },
]);

// --- public business profile catalog routes ---
router.get("/home", getHomeProfile);
router.get("/", getAllBusinessProfiles);
router.get("/:id", getBusinessProfileById);

// --- protected business profile write routes (supplier only) ---
router.post(
  "/",
  authMiddleware,
  authorize("supplier"),
  rateLimitAcces(15, "Terlalu banyak percobaan. Coba lagi nanti"),
  businessImageFields,
  createBusinessProfile
);

router.put(
  "/:id",
  authMiddleware,
  authorize("supplier"),
  rateLimitAcces(7, "Terlalu banyak percobaan. Coba lagi nanti"),
  businessImageFields,
  updateBusinessProfile
);

router.delete(
  "/:id",
  authMiddleware,
  authorize("supplier"),
  rateLimitAcces(8, "Terlalu banyak percobaan. Coba lagi nanti"),
  deleteBusinessProfile
);

export default router;
