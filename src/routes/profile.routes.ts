
import { Router } from "express";
import {
  getProfile,
  updateProfile,
  deleteProfile,
} from "../controllers/profile.controller.js";

const router = Router();

// settings

// get profile
router.get("/",
  getProfile);

// update profile
router.put("/",
  updateProfile);

// delete account
router.delete("/",
  deleteProfile);

export default router;
