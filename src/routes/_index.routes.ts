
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
import { getStockMovements, getStockMovementsByProduct } from "../controllers/product-stock-movement.controller.js";
import { authorize } from "../middleware/role.middleware.js";
import { uploadImage } from "../middleware/upload.middleware.js";

import { databaseTest } from "../controllers/health.js";
import { midtransNotification } from "../controllers/payment.controller.js";
import {
  getAllCategories,
  getCategoryById,
} from "../controllers/category.controller.js";
import {
  getAllProductUnits,
  getProductUnitsById,
} from "../controllers/product-units.controller.js";
import {
  getHomeProfile,
  getAllBusinessProfiles,
  getBusinessProfileById,
} from "../controllers/business-profiles.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";

import authRouter from "./auth.routes.js";
import profileRouter from "./profile.routes.js";
import businessRouter from "./business.routes.js";
import businessinformationRouter from "./business-information.routes.js";
import orderRouter from "./order.routes.js";
import paymentRouter from "./payment.routes.js";
import notificationRouter from "./notification.routes.js";

const router = Router();

// health
router.get("/test-db", databaseTest);

// auth
router.use("/auth", authRouter);

// midtrans webhook (public, must be before authMiddleware)
router.post("/payments/notification", midtransNotification);

// --- public catalog & business GET routes ---
router.get("/categories", getAllCategories);
router.get("/categories/:id", getCategoryById);
router.get("/product-units", getAllProductUnits);
router.get("/product-units/:id", getProductUnitsById);
router.get("/products", getAllProduct);
router.get("/products/category/:categoryId", getProductByCategory);
router.get("/products/supplier/:supplierId", getProductsBySupplier);
router.get("/business-profile/home", getHomeProfile);
router.get("/business-profile", getAllBusinessProfiles);
router.get("/business-profile/:id", getBusinessProfileById);

// --- authentication required below ---
router.use(authMiddleware);

// profile
router.use("/profile", profileRouter);

// business (protected write routes)
router.use("/business-profile", businessRouter);
router.use("/business-information", businessinformationRouter);

// product management (protected routes)
// IMPORTANT: /products/my must be registered BEFORE /products/:code
router.get("/products/my", authorize("supplier"), getMyProducts);
router.get("/products/:code", getProductById);
router.post(
  "/products",
  authorize("supplier"),
  uploadImage.single("image"),
  createProduct
);
router.put(
  "/products/:code",
  authorize("supplier"),
  uploadImage.single("image"),
  updateProduct
);
router.patch("/products/:code/stock", authorize("supplier"), updateProductStock);
router.delete("/products/:code", authorize("supplier"), deleteProduct);
router.get("/product/stock-movements", authorize("supplier"), getStockMovements);
router.get("/product/stock-movements/:productCode", authorize("supplier"), getStockMovementsByProduct);

// order
router.use("/orders", orderRouter);

// payment (authentication already applied above; notification was registered above)
router.use("/payments", paymentRouter);

// notification
router.use("/notifications", notificationRouter);

export default router;
