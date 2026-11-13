import { Router } from "express";
import { databaseTest } from "../controllers/health.js";
import authRouter from "./auth.routes.js";

const router = Router();
// HEALTH
router.get("/test-db", databaseTest);

//API
// LOGIN & REGISTER
router.use("/auth", authRouter)

export default router;