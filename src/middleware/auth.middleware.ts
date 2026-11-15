
import type { NextFunction, Request, Response } from "express";
import { verifyToken } from "../services/auth.service.js";
import { sendError } from "../utils/response.js";

export function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return sendError(res, 401, "Authorization header must use Bearer token");
  }
  const token = authHeader.slice("Bearer ".length).trim();

  try {
    const payload = verifyToken(token);

    req.user = {
      id: payload.userId,
      role: payload.role,
    };

    return next();
  } catch {
    return sendError(res, 401, "Invalid or expired token");
  }
}
