import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export interface JwtPayload {
  userId: string;
  role: "customer" | "operator";
}

export const generateAccessToken = (
  payload: JwtPayload
): string => {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: (env.JWT_ACCESS_TOKEN_TTL || "7d") as jwt.SignOptions["expiresIn"] & {},
  });
};

export const verifyAccessToken = (
  token: string
): JwtPayload => {
  return jwt.verify(token, env.JWT_SECRET) as JwtPayload
}