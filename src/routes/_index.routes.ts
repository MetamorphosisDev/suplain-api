
import { Router } from "express";
import { databaseTest } from "../controllers/health.js";
import { midtransNotification } from "../controllers/payment.controller.js";


import authRouter from "./auth.routes.js";
import accountRouter from "./profile.routes.js";
import businessRouter from "./business-profiles.routes.js";
import businessInformRouter from "./business-information.routes.js";
import categoryRouter from "./category.routes.js";
import productUnitsRouter from "./product-unit.routes.js";
import productRouter from "./product.routes.js";
import orderRouter from "./order.routes.js";
import orderItemRoutes from "./order-item.routes.js";
import orderStatusHistoryRoutes from "./order-status-history.routes.js";
import productStockMovementRoutes from "./product-stock-movement.routes.js";
import paymentRouter from "./payment.routes.js";
import notificationRouter from "./notification.routes.js";


import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

// HEALTH
router.get("/test-db", databaseTest);

// MIDTRANS WEBHOOK
router.post("/payments/notification", midtransNotification);

// AUTH
router.use("/auth", authRouter);

// AUTHENTICATION
router.use(authMiddleware);

// PROFILE
router.use("/profile", accountRouter);

// BUSINESS
router.use("/business-profile", businessRouter);
router.use("/business-information", businessInformRouter);

// CATEGORY
router.use("/categories", categoryRouter);

// PRODUCT
router.use("/product-units", productUnitsRouter);
router.use("/product", productRouter);
router.use("/stock-movements", productStockMovementRoutes);

// ORDER
router.use("/orders", orderRouter);
router.use("/orders", orderItemRoutes);
router.use("/orders", orderStatusHistoryRoutes);

// PAYMENT (PROTECTED)
router.use("/payments", paymentRouter);

// NOTIFICATIONS
router.use("/notifications", notificationRouter);


export default router;
