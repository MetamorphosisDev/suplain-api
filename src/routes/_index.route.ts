import { Router } from "express";
import { databaseTest } from "../controllers/health.js";

const router = Router();
// HEALTH
router.get("/test-db", databaseTest);

//API

export default router;