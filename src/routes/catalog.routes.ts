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

// Category routes — mounted at /categories
const categoriesRouter = Router();

categoriesRouter.get("/", rateLimitAcces(5, "Terlalu banyak percobaan"), getAllCategories);
categoriesRouter.get("/:id", rateLimitAcces(5, "Terlalu banyak percobaan"), getCategoryById);

// Product unit routes — mounted at /product-units
const productUnitsRouter = Router();

productUnitsRouter.get("/", rateLimitAcces(5, "Terlalu banyak percobaan"), getAllProductUnits);
productUnitsRouter.get("/:id", rateLimitAcces(5, "Terlalu banyak percobaan"), getProductUnitsById);

// Product routes — mounted at /product
const productsRouter = Router();

productsRouter.get("/", getAllProduct);
productsRouter.get("/category/:categoryId", getProductByCategory);
productsRouter.get("/supplier/:supplierId", authorize("owner"), getProductsBySupplier);
productsRouter.get("/my", authorize("supplier"), getMyProducts);
productsRouter.get("/:code", getProductById);

productsRouter.post(
  "/",
  authorize("supplier"),
  rateLimitAcces(25, "Terlalu banyak percobaan. Coba lagi nanti."),
  uploadImage.single("image"),
  createProduct
);

productsRouter.put(
  "/:code",
  authorize("supplier"),
  rateLimitAcces(15, "Terlalu banyak percobaan. Coba lagi nanti."),
  uploadImage.single("image"),
  updateProduct
);

productsRouter.patch(
  "/:code/stock",
  authorize("supplier"),
  updateProductStock
);

productsRouter.delete(
  "/:code",
  authorize("supplier"),
  deleteProduct
);

// Stock movement routes — mounted at /stock-movements
const stockMovementsRouter = Router();

stockMovementsRouter.get(
  "/",
  authorize("supplier"),
  getStockMovements
);

stockMovementsRouter.get(
  "/:productCode",
  authorize("supplier"),
  getStockMovementsByProduct
);

stockMovementsRouter.post(
  "/",
  authorize("supplier"),
  createStockMovement
);

export { categoriesRouter, productUnitsRouter, productsRouter, stockMovementsRouter };
