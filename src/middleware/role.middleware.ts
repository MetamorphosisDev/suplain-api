import type { Request, Response, NextFunction } from "express";
import type { UserRole } from "../types/role.types.js";
import { sendError } from "../utils/response.js";

export function authorize(role: UserRole) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.user?.role !== role) {
      return sendError(
        res,
        403,
        "You do not have permission to access this resource."
      );
    }

    next();
  };
}