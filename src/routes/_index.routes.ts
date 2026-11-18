
import { Router } from "express";
import { databaseTest } from "../controllers/health.js";
import authRouter from "./auth.routes.js";
import accountRouter from "./profile.route.js";
import businessRouter from "./business-profiles.routes.js"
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

router.use("/business-profile", businessRouter)

export default router;
