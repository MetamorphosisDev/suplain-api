
import type { Request, Response } from "express";
import { registerUser, loginUser } from "../services/auth.service.js";
import { sendSuccess, sendError } from "../utils/response.js";
import { registerSchema, loginSchema } from "../validations/auth.validation.js";

export async function register(req: Request, res: Response) {
  try {
    const validation = registerSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(res, 400, validation.error.issues[0]?.message ?? 'Invalid data');
    }

    const result = await registerUser(validation.data);

    return sendSuccess(res, 201, "Registration completed successfully.", result);
  } catch (error) {
    if (error instanceof Error && error.message === "Email address is already in use.") {
      return sendError(res, 409, error.message);
    }
    return sendError(res, 400, "Registration failed.");
  }
}

export async function login(req: Request, res: Response) {
  try {
    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(res, 400, validation.error.issues[0]?.message ?? 'Invalid data');
    }

    const result = await loginUser(validation.data);

    return sendSuccess(res, 200, "Login successful.", result);
  } catch (error) {
    if (error instanceof Error && error.message === "Invalid email address or password.") {
      return sendError(res, 401, error.message);
    }
    return sendError(res, 401, "Login failed.");
  }
}
