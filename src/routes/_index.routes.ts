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
import refundRouter from "./refund.routes.js";
import notificationRouter from "./notification.routes.js";
import { midtransNotification } from "../controllers/payment.controller.js";

const router = Router();

router.get("/test-db", authMiddleware, databaseTest);

router.use("/auth", authRouter);

// Midtrans webhook (public, before auth)
router.post("/payments/notification", midtransNotification);

router.use(authMiddleware);

router.use("/profile", profileRouter);
router.use("/business-information", businessinformationRouter);
router.use("/product/stock-movements", productStockMovementRouter);
router.use("/orders", orderRouter);
router.use("/payments", paymentRouter);

// Backward-compatible alias for clients that still request /api/check/payments/...
router.use("/check/payments", paymentRouter);
router.use("/refunds", refundRouter);
router.use("/notifications", notificationRouter);
router.use("/categories", categoryRouter);
router.use("/product-units", productUnitRouter);
router.use("/products", productRouter);
router.use("/business-profile", businessRouter);

export default router;