
import { Router } from "express";
import { databaseTest } from "../controllers/health.js";
import authRouter from "./auth.routes.js";
import accountRouter from "./profile.route.js";

const router = Router();

// HEALTH
router.get("/test-db", databaseTest);

// AUTH
router.use("/auth", authRouter);

// ACCOUNT / PROFILE
router.use("/profile", accountRouter);

export default router;
