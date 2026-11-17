
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { UserRole } from "../types/role.types.js";

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
}

export function generateAccessToken(payload: JwtPayload) {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: (env.JWT_ACCESS_TOKEN_TTL || "15m") as jwt.SignOptions['expiresIn'] & {},
  });
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, env.JWT_SECRET) as JwtPayload;
}
