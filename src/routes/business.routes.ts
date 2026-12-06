import { Router } from "express";

import {
  getHomeProfile,
  getMyBusinessProfile,
  getAllBusinessProfiles,
  getBusinessProfileById,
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

// get home business profiles
router.get("/home", getHomeProfile);

// get my business profile (supplier)
router.get("/me", authorize("supplier"), getMyBusinessProfile);

// get all business profiles
router.get("/", getAllBusinessProfiles);

// get business profile by id
router.get("/:id", getBusinessProfileById);

// create business profile (supplier)
router.post(
  "/",
  authorize("supplier"),
  businessImageFields,
  createBusinessProfile
);

// update business profile (supplier)
router.put(
  "/:id",
  authorize("supplier"),
  businessImageFields,
  updateBusinessProfile
);

// delete business profile (supplier)
router.delete(
  "/:id",
  authorize("supplier"),
  deleteBusinessProfile
);

export default router;