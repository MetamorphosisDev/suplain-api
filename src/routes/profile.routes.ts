
import { Router } from "express";
import {
  getProfile,
  updateProfile,
  deleteProfile,
} from "../controllers/profile.controller.js";

const router = Router();

// Settings

// Get profile
router.get("/",
  getProfile);

// Update profile
router.put("/",
  updateProfile);

// Delete account
router.delete("/",
  deleteProfile);

export default router;
