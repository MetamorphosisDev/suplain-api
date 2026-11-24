import { Router } from "express";

import {
  getAllCategories,
  getCategoryById,
} from "../controllers/category.controller.js";

const router = Router();

// get all categories (public)
router.get("/", getAllCategories);

// get category by id (public)
router.get("/:id", getCategoryById);

export default router;
