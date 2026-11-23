import { rateLimit } from "express-rate-limit";

export const rateLimitAcces = (limit: number, message: string) => {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message,
    },
  });
};