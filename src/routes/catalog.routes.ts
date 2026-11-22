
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
} from "../controllers/product-stock-movement.controller.js";

import { authorize } from "../middleware/role.middleware.js";
import { uploadImage } from "../middleware/upload.middleware.js";
import { rateLimitAcces } from "../middleware/settings/rate-limit.middleware.js";

const router = Router();

// categories
router.get("/categories", rateLimitAcces(5, "Terlalu banyak percobaan"), getAllCategories);
router.get("/categories/:id", rateLimitAcces(5, "Terlalu banyak percobaan"), getCategoryById);

// product units
router.get("/product-units", rateLimitAcces(10, "Terlalu banyak percobaan"), getAllProductUnits);
router.get("/product-units/:id", rateLimitAcces(10, "Terlalu banyak percobaan"), getProductUnitsById);

// products
router.get("/product", getAllProduct);
router.get("/product/category/:categoryId", getProductByCategory);
router.get("/product/supplier/:supplierId", authorize("owner"), getProductsBySupplier);
router.get("/product/my", authorize("supplier"), getMyProducts);
router.get("/product/:code", getProductById);

router.post(
  "/product",
  authorize("supplier"),
  rateLimitAcces(25, "Terlalu banyak percobaan. Coba lagi nanti."),
  uploadImage.single("image"),
  createProduct
);

router.put(
  "/product/:code",
  authorize("supplier"),
  rateLimitAcces(15, "Terlalu banyak percobaan. Coba lagi nanti."),
  uploadImage.single("image"),
  updateProduct
);

router.patch(
  "/product/:code/stock",
  authorize("supplier"),
  updateProductStock
);

router.delete(
  "/product/:code",
  authorize("supplier"),
  deleteProduct
);

// stock movements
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
