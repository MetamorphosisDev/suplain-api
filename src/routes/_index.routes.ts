import { Router } from "express";

import { databaseTest } from "../controllers/health.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

import authRouter from "./auth.routes.js";
import categoryRouter from "./category.routes.js";
import productUnitRouter from "./product-units.routes.js";
import productRouter from "./product.routes.js";
import businessRouter from "./business.routes.js";
import profileRouter from "./profile.routes.js";
import businessinformationRouter from "./business-information.routes.js";
import productStockMovementRouter from "./product-stock-movement.routes.js";
import orderRouter from "./order.routes.js";
import paymentRouter from "./payment.routes.js";
import notificationRouter from "./notification.routes.js";

const router = Router();

// health
router.get("/test-db", databaseTest);

// auth (public: register/login; /me carries its own authMiddleware)
router.use("/auth", authRouter);

// --- public catalog & business GET routes ---
router.use("/categories", categoryRouter);
router.use("/product-units", productUnitRouter);
router.use("/products", productRouter);
router.use("/business-profile", businessRouter);
router.use("/payments", paymentRouter);

// --- authentication required below ---
router.use(authMiddleware);

// --- protected routes ---
router.use("/profile", profileRouter);
router.use("/business-information", businessinformationRouter);
router.use("/product/stock-movements", productStockMovementRouter);
router.use("/orders", orderRouter);
router.use("/notifications", notificationRouter);

export default router;