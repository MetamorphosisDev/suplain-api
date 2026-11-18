import type { Request, Response, NextFunction } from "express";
import type { UserRole } from "../types/role.types.js";
import { sendError } from "../utils/response.js";

export function authorize(role: UserRole) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.user?.role !== role) {
      return sendError(
        res,
        403,
        "Anda tidak memiliki akses untuk melakukan tindakan ini."
      );
    }

    next();
  };
}