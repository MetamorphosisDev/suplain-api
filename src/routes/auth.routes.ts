
import { Router } from "express";
import { register, login } from "../controllers/auth.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { sendSuccess } from "../utils/response.js";
import { rateLimitAcces } from "../middleware/settings/rate-limit.middleware.js";

const router = Router();

// Register
router.post("/register",
  rateLimitAcces(12, "Terlalu banyak percobaan register. Coba lagi nanti"),
  register);

// Login
router.post("/login",
  rateLimitAcces(10, "Terlalu banyak percobaan login. Coba lagi nanti"),
  login);

router.get("/me", authMiddleware, (req, res) => {
  sendSuccess(res, 200, "token valid", req.user)
});

export default router;
