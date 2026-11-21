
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

import { authorize } from "../middleware/role.middleware.js";
import { uploadImage } from "../middleware/upload.middleware.js";
import { rateLimitAcces } from "../middleware/settings/rate-limit.middleware.js";
import { JSONSchemaGenerator } from "zod/v4/core";

const router = Router();

// GET PRODUCTS
router.get("/", getAllProduct);
router.get("/category/:categoryId", getProductByCategory);
router.get("/supplier/:supplierId", authorize("owner"), getProductsBySupplier);
router.get("/my", authorize("supplier"), getMyProducts);
router.get("/:code", getProductById);

// CREATE PRODUCT
router.post(
  "/",
  authorize("supplier"),
  rateLimitAcces(25, "Terlalu banyak percobaan. Coba lagi nanti."),
  uploadImage.single("image"),
  createProduct
);

// UPDATE PRODUCT
router.put(
  "/:code",
  authorize("supplier"),
  rateLimitAcces(15, "Terlalu banyak percobaan. Coba lagi nanti."),
  uploadImage.single("image"),
  updateProduct
);

// UPDATE STOCK
router.patch(
  "/:code/stock",
  authorize("supplier"),
  updateProductStock
);

// DELETE PRODUCT
router.delete(
  "/:code",
  authorize("supplier"),
  deleteProduct
);

export default router;
