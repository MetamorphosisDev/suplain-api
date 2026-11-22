
import { Router } from "express";
import {
  getProfile,
  updateProfile,
  deleteProfile,
} from "../controllers/profile.controller.js";
import { rateLimitAcces } from "../middleware/settings/rate-limit.middleware.js";

const router = Router();

// settings

// get profile
router.get("/",
  rateLimitAcces(10, "Terlalu banyak percobaan. Coba lagi nanti"),
  getProfile);

// update profile
router.put("/",
  rateLimitAcces(5, "Terlalu banyak percobaan edit. Coba lagi nanti"),
  updateProfile);

// delete account
router.delete("/",
  rateLimitAcces(3, "Terlalu banyak percobaan hapus. Coba lagi nanti"),
  deleteProfile);

export default router;
