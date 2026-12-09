import { Router } from "express";

import {
  getHomeProfile,
  getMyBusinessProfile,
  getAllBusinessProfiles,
  getBusinessProfileById,
  getBusinessProfileBySupplier,
  createBusinessProfile,
  updateBusinessProfile,
  deleteBusinessProfile,
} from "../controllers/business-profiles.controller.js";

import { authorize } from "../middleware/role.middleware.js";
import { uploadImage } from "../middleware/upload.middleware.js";

const router = Router();

const businessImageFields = uploadImage.fields([
  { name: "business_logo", maxCount: 1 },
  { name: "business_image", maxCount: 1 },
]);

// Get home business profiles
router.get("/home", getHomeProfile);

// Get my business profile (supplier)
router.get("/me", authorize("supplier"), getMyBusinessProfile);

// Get all business profiles
router.get("/", getAllBusinessProfiles);

// Get store profile by supplier user id (must precede /:id)
router.get("/supplier/:supplierId", getBusinessProfileBySupplier);

// Get business profile by id
router.get("/:id", getBusinessProfileById);

// Create business profile (supplier)
router.post(
  "/",
  authorize("supplier"),
  businessImageFields,
  createBusinessProfile
);

// Update business profile (supplier)
router.put(
  "/:id",
  authorize("supplier"),
  businessImageFields,
  updateBusinessProfile
);

// Delete business profile (supplier)
router.delete(
  "/:id",
  authorize("supplier"),
  deleteBusinessProfile
);

export default router;