
import { Router } from "express";

import { databaseTest } from "../controllers/health.js";
import { midtransNotification } from "../controllers/payment.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";

import authRouter from "./auth.routes.js";
import profileRouter from "./profile.routes.js";
import businessRouter from "./business.routes.js";
import businessinformationRouter from "./business-information.routes.js"
import categoryRouter from "./category.routes.js";
import productUnitRouter from "./product-unit.routes.js";
import productRouter from "./product.routes.js";
import productStockMovementRouter from "./product-stock-movement.routes.js";
import orderRouter from "./order.routes.js";
import paymentRouter from "./payment.routes.js";
import notificationRouter from "./notification.routes.js";

const router = Router();

// health
router.get("/test-db", databaseTest);

// auth
router.use("/auth", authRouter);

// midtrans webhook
router.post("/payments/notification", midtransNotification);

// authentication
router.use(authMiddleware);

// profile
router.use("/profile", profileRouter);

// business
router.use("/business-profile", businessRouter);
router.use("/business-information", businessinformationRouter);

// catalog
router.use("/catalog/categories", categoryRouter);
router.use("/catalog/product-units", productUnitRouter);
router.use("/catalog/product", productRouter);
router.use("/catalog/stock-movements", productStockMovementRouter);

// order
router.use("/orders", orderRouter);

// payment
router.use("/payments", paymentRouter);

// notification
router.use("/notifications", notificationRouter);

export default router;
