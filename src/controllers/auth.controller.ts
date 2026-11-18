
import type { Request, Response } from "express";
import { registerUser, loginUser } from "../services/auth.service.js";
import { sendSuccess, sendError } from "../utils/response.js";
import { registerSchema, loginSchema } from "../validations/auth.validation.js";

export async function register(req: Request, res: Response) {
  try {
    const validation = registerSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(res, 400, validation.error.issues[0]?.message ?? 'Data tidak valid');
    }

    const result = await registerUser(validation.data);

    return sendSuccess(res, 201, "Register berhasil", result);
  } catch (error) {
    return sendError(res, 400, "Register gagal", error);
  }
}

export async function login(req: Request, res: Response) {
  try {
    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(res, 400, validation.error.issues[0]?.message ?? 'Data tidak valid');
    }

    const result = await loginUser(validation.data);

    return sendSuccess(res, 200, "Login berhasil", result);
  } catch (error) {
    return sendError(res, 401, "Login gagal", error);
  }
}
