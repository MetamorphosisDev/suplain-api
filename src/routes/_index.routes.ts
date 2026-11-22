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
router.use("/business-information", businessRouter);

// catalog
router.use("/categories", catalogRouter);
router.use("/product-units", catalogRouter);
router.use("/product", catalogRouter);
router.use("/stock-movements", catalogRouter);

// order
router.use("/orders", orderRouter);

// payment
router.use("/payments", paymentRouter);

// notification
router.use("/notifications", notificationRouter);

export default router;