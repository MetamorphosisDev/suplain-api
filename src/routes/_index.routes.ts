
import { Router } from "express";
import { databaseTest } from "../controllers/health.js";
import authRouter from "./auth.routes.js";

import accountRouter from "./profile.routes.js";
import businessRouter from "./business-profiles.routes.js"
import businessInformRouter from "./business-information.routes.js"
import categoryRouter from "./category.routes.js"
import productunitsRouter from "./product-unit.routes.js"
import productRouter from "./product.routes.js"

import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

// HEALTH
router.get("/test-db", databaseTest);
// AUTH
router.use("/auth", authRouter);

// Settings
router.use(authMiddleware);

// ACCOUNT / PROFILE
router.use("/profile", accountRouter);
// BUSINESS PROFILE
router.use("/business-profile", businessRouter)
router.use("/business-information", businessInformRouter)
// CATEGORY
router.use("/categories", categoryRouter)
// PRODUCT-UNITS
router.use("/product-units", productunitsRouter)
router.use("/product", productRouter)


export default router;
