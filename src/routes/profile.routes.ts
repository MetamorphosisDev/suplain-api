
import { Router } from "express";
import {
  getProfile,
  updateProfile,
  deleteProfile,
} from "../controllers/profile.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { rateLimitAcces } from "../middleware/settings/rate-limit.middleware.js";

const router = Router();

// Settings
router.use(authMiddleware);

// Get profile
router.get("/",
  rateLimitAcces(10, "Terlalu banyak percobaan. Coba lagi nanti"),
  getProfile);

// Update profile
router.put("/",
  rateLimitAcces(5, "Terlalu banyak percobaan edit. Coba lagi nanti"),
  updateProfile);

// Delete Account
router.delete("/",
  rateLimitAcces(3, "Terlalu banyak percobaan hapus. Coba lagi nanti"),
  deleteProfile);

export default router;
