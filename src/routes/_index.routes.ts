import { Router } from "express";

import { databaseTest } from "../controllers/health.js";
import { midtransNotification } from "../controllers/payment.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";

import authRouter from "./auth.routes.js";
import profileRouter from "./profile.routes.js";
import businessRouter from "./business.routes.js";
import catalogRouter from "./catalog.routes.js";
import orderRouter from "./order.routes.js";
import paymentRouter from "./payment.routes.js";
import notificationRouter from "./notification.routes.js";

const router = Router();

// HEALTH
router.get("/test-db", databaseTest);

// AUTH
router.use("/auth", authRouter);

// MIDTRANS WEBHOOK
router.post("/payments/notification", midtransNotification);

// AUTHENTICATION
router.use(authMiddleware);

// PROFILE
router.use("/profile", profileRouter);

// BUSINESS
router.use("/business-profile", businessRouter);
router.use("/business-information", businessRouter);

// CATALOG
router.use("/categories", catalogRouter);
router.use("/product-units", catalogRouter);
router.use("/product", catalogRouter);
router.use("/stock-movements", catalogRouter);

// ORDER
router.use("/orders", orderRouter);

// PAYMENT
router.use("/payments", paymentRouter);

// NOTIFICATION
router.use("/notifications", notificationRouter);

export default router;