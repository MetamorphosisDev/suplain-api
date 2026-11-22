import { Router } from "express";

import { databaseTest } from "../controllers/health.js";
import { midtransNotification } from "../controllers/payment.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";

import authRouter from "./auth.routes.js";
import profileRouter from "./profile.routes.js";
import { businessProfilesRouter, businessInformationRouter } from "./business.routes.js";
import { categoriesRouter, productUnitsRouter, productsRouter, stockMovementsRouter } from "./catalog.routes.js";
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
router.use("/business-profile", businessProfilesRouter);
router.use("/business-information", businessInformationRouter);

// CATALOG
router.use("/categories", categoriesRouter);
router.use("/product-units", productUnitsRouter);
router.use("/product", productsRouter);
router.use("/stock-movements", stockMovementsRouter);

// ORDER
router.use("/orders", orderRouter);

// PAYMENT
router.use("/payments", paymentRouter);

// NOTIFICATION
router.use("/notifications", notificationRouter);

export default router;
