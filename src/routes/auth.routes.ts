
import { Router } from "express";
import { register, login } from "../controllers/auth.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { sendSuccess } from "../utils/response.js";

const router = Router();

// register
router.post("/register",
  register);

// login
router.post("/login",
  login);

router.get("/me", authMiddleware, (req, res) => {
  sendSuccess(res, 200, "token valid", req.user)
});

export default router;
