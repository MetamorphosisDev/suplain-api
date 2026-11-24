import { Router } from "express";

import {
  getHomeProfile,
  getAllBusinessProfiles,
  getBusinessProfileById,
  createBusinessProfile,
  updateBusinessProfile,
  deleteBusinessProfile,
} from "../controllers/business-profiles.controller.js";

import { authorize } from "../middleware/role.middleware.js";
import { uploadImage } from "../middleware/upload.middleware.js";
import { rateLimitAcces } from "../middleware/settings/rate-limit.middleware.js";

const router = Router();

const businessImageFields = uploadImage.fields([
  { name: "business_logo", maxCount: 1 },
  { name: "business_image", maxCount: 1 },
]);

// get home business profiles
router.get("/home", getHomeProfile);

// get all business profiles
router.get("/", getAllBusinessProfiles);

// get business profile by id
router.get("/:id", getBusinessProfileById);

// create business profile (supplier)
router.post(
  "/",
  authorize("supplier"),
  rateLimitAcces(15, "Terlalu banyak percobaan. Coba lagi nanti"),
  businessImageFields,
  createBusinessProfile
);

// update business profile (supplier)
router.put(
  "/:id",
  authorize("supplier"),
  rateLimitAcces(7, "Terlalu banyak percobaan. Coba lagi nanti"),
  businessImageFields,
  updateBusinessProfile
);

// delete business profile (supplier)
router.delete(
  "/:id",
  authorize("supplier"),
  rateLimitAcces(8, "Terlalu banyak percobaan. Coba lagi nanti"),
  deleteBusinessProfile
);

export default router;