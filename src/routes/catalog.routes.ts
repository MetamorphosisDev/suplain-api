import { Router } from "express";

import {
  getAllCategories,
  getCategoryById,
} from "../controllers/category.controller.js";

import {
  getAllProductUnits,
  getProductUnitsById,
} from "../controllers/product-unit.controller.js";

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

import {
  getStockMovements,
  getStockMovementsByProduct,
  createStockMovement,
} from "../controllers/product-stock-movement.js";

import { authorize } from "../middleware/role.middleware.js";
import { uploadImage } from "../middleware/upload.middleware.js";
import { rateLimitAcces } from "../middleware/settings/rate-limit.middleware.js";

const router = Router();

// ---- Categories ----
router.get("/categories", rateLimitAcces(5, "Terlalu banyak percobaan"), getAllCategories);
router.get("/categories/:id", rateLimitAcces(5, "Terlalu banyak percobaan"), getCategoryById);

// ---- Product Units ----
router.get("/units", rateLimitAcces(5, "Terlalu banyak percobaan"), getAllProductUnits);
router.get("/units/:id", rateLimitAcces(5, "Terlalu banyak percobaan"), getProductUnitsById);

// ---- Products ----
router.get("/products", getAllProduct);
router.get("/products/category/:categoryId", getProductByCategory);
router.get("/products/my-supplier", authorize("owner"), getProductsBySupplier);
router.get("/products/my", authorize("supplier"), getMyProducts);
router.get("/products/:code", getProductById);

router.post(
  "/products",
  authorize("supplier"),
  rateLimitAcces(25, "Terlalu banyak percobaan. Coba lagi nanti."),
  uploadImage.single("image"),
  createProduct
);

router.put(
  "/products/:code",
  authorize("supplier"),
  rateLimitAcces(15, "Terlalu banyak percobaan. Coba lagi nanti."),
  uploadImage.single("image"),
  updateProduct
);

router.patch(
  "/products/:code/stock",
  authorize("supplier"),
  updateProductStock
);

router.delete(
  "/products/:code",
  authorize("supplier"),
  deleteProduct
);

// ---- Stock Movements ----
router.get(
  "/stock-movements",
  authorize("supplier"),
  getStockMovements
);

router.get(
  "/stock-movements/:productCode",
  authorize("supplier"),
  getStockMovementsByProduct
);

router.post(
  "/stock-movements",
  authorize("supplier"),
  createStockMovement
);

export default router;
