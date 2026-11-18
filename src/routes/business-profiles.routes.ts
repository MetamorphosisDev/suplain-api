
import { Router } from "express";

import {
  getHomeProfile,
  getAllBusinessProfiles,
  getBusinessProfileById,
  createBusinessProfile,
  updateBusinessProfile,
  deleteBusinessProfile,
} from "../controllers/business-profiles.controller.js";

import { uploadImage } from "../middleware/upload.middleware.js";
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

const businessImageFields = uploadImage.fields([
  { name: "business_logo", maxCount: 1 },
  { name: "business_image", maxCount: 1 },
]);

// Public routes
router.get("/home", getHomeProfile);
router.get("/", getAllBusinessProfiles);
router.get("/:id", getBusinessProfileById);

// Supplier routes
router.post(
  "/",
  authorize("supplier"),
  businessImageFields,
  createBusinessProfile
);

router.put(
  "/:id",
  authorize("supplier"),
  businessImageFields,
  updateBusinessProfile
);

router.delete(
  "/:id",
  authorize("supplier"),
  deleteBusinessProfile
);

export default router;
