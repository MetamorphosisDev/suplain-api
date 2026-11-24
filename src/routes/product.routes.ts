import { Router } from "express";

import {
  getAllProduct,
  getProductById,
  getProductByCategory,
  getProductsBySupplier,
  getMyProducts,
  createProduct,
  updateProduct,
  updateProductStock,
  deleteProduct,
} from "../controllers/product.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";
import { uploadImage } from "../middleware/upload.middleware.js";

const router = Router();

// --- public product catalog routes ---
router.get("/", getAllProduct);
router.get("/category/:categoryId", getProductByCategory);
router.get("/supplier/:supplierId", getProductsBySupplier);

// --- protected product management routes ---
// IMPORTANT: /products/my must be registered BEFORE /products/:code
router.get("/my", authMiddleware, authorize("supplier"), getMyProducts);
router.get("/:code", authMiddleware, getProductById);
router.post(
  "/",
  authMiddleware,
  authorize("supplier"),
  uploadImage.single("image"),
  createProduct
);
router.put(
  "/:code",
  authMiddleware,
  authorize("supplier"),
  uploadImage.single("image"),
  updateProduct
);
router.patch(
  "/:code/stock",
  authMiddleware,
  authorize("supplier"),
  updateProductStock
);
router.delete(
  "/:code",
  authMiddleware,
  authorize("supplier"),
  deleteProduct
);

export default router;
