import { Router } from "express";

import {
  getAllCategories,
  getCategoryById,
} from "../controllers/category.controller.js";

const router = Router();

// Get all categories (public)
router.get("/", getAllCategories);

// Get category by id (public)
router.get("/:id", getCategoryById);

export default router;
