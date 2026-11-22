import { Router } from "express";

import {
  getHomeProfile,
  getAllBusinessProfiles,
  getBusinessProfileById,
  createBusinessProfile,
  updateBusinessProfile,
  deleteBusinessProfile,
} from "../controllers/business-profiles.controller.js";

import { createBusinessInformation } from "../controllers/business-information.controller.js";

import { uploadImage } from "../middleware/upload.middleware.js";
import { authorize } from "../middleware/role.middleware.js";
import { rateLimitAcces } from "../middleware/settings/rate-limit.middleware.js";

const router = Router();

const businessImageFields = uploadImage.fields([
  { name: "business_logo", maxCount: 1 },
  { name: "business_image", maxCount: 1 },
]);

// --- Public routes ---
router.get("/home", getHomeProfile);
router.get("/", getAllBusinessProfiles);
router.get("/:id", getBusinessProfileById);

// --- Supplier-only routes ---
router.post(
  "/",
  authorize("supplier"),
  rateLimitAcces(15, "Terlalu banyak percobaan. Coba lagi nanti"),
  businessImageFields,
  createBusinessProfile
);

router.put(
  "/:id",
  authorize("supplier"),
  rateLimitAcces(7, "Terlalu banyak percobaan. Coba lagi nanti"),
  businessImageFields,
  updateBusinessProfile
);

router.delete(
  "/:id",
  authorize("supplier"),
  rateLimitAcces(8, "Terlalu banyak percobaan. Coba lagi nanti"),
  deleteBusinessProfile
);

router.post(
  "/information",
  authorize("supplier"),
  rateLimitAcces(5, "Terlalu banyak percobaan. Coba lagi nanti"),
  createBusinessInformation
);

export default router;
