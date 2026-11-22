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

// Business profile routes — mounted at /business-profile
const businessProfilesRouter = Router();

const businessImageFields = uploadImage.fields([
  { name: "business_logo", maxCount: 1 },
  { name: "business_image", maxCount: 1 },
]);

// Public routes
businessProfilesRouter.get("/home", getHomeProfile);
businessProfilesRouter.get("/", getAllBusinessProfiles);
businessProfilesRouter.get("/:id", getBusinessProfileById);

// Supplier routes
businessProfilesRouter.post(
  "/",
  authorize("supplier"),
  rateLimitAcces(15, "Terlalu banyak percobaan. Coba lagi nanti"),
  businessImageFields,
  createBusinessProfile
);

businessProfilesRouter.put(
  "/:id",
  authorize("supplier"),
  rateLimitAcces(7, "Terlalu banyak percobaan. Coba lagi nanti"),
  businessImageFields,
  updateBusinessProfile
);

businessProfilesRouter.delete(
  "/:id",
  authorize("supplier"),
  rateLimitAcces(8, "Terlalu banyak percobaan. Coba lagi nanti"),
  deleteBusinessProfile
);

// Business information routes — mounted at /business-information
const businessInformationRouter = Router();

businessInformationRouter.post(
  "/",
  authorize("supplier"),
  rateLimitAcces(5, "Terlalu banyak percobaan. Coba lagi nanti"),
  createBusinessInformation
);

export { businessProfilesRouter, businessInformationRouter };
