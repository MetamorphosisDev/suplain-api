import type { Response } from "express"

export const sendSuccess = (
  res: Response,
  statusCode: number,
  message: string,
  data: unknown = {}
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  })
}
 
export const sendError = (
  res: Response,
  statusCode: number,
  message: string,
  error?: unknown
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    error: error instanceof Error ? error.message : error ?? null,
  });
};