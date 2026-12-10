import type { Request, Response, NextFunction } from "express";

export const errorMiddleware = (
  error: Error & { type?: string; statusCode?: number; expose?: boolean },
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  // Express 5 strict mode rejects JSON primitives / malformed JSON with
  // entity.parse.failed — surface as 400 instead of a generic 500.
  if (error.type === "entity.parse.failed" || error.type === "entity.invalid") {
    return res.status(400).json({
      success: false,
      message:
        "Invalid request body. Send a JSON object, not a string or number. Example: {\"status\": \"confirmed\"}.",
      error: error.message ?? null,
    });
  }

  // Reject oversized request bodies and uploaded files consistently.
  if (
    error.type === "entity.too.large" ||
    (error as Error & { code?: string }).code === "LIMIT_FILE_SIZE"
  ) {
    return res.status(413).json({
      success: false,
      message: "Uploaded files cannot exceed 5 MB.",
      error: null,
    });
  }

  const uploadCode = (error as Error & { code?: string }).code;
  if (uploadCode === "LIMIT_FILE_COUNT" || uploadCode === "LIMIT_UNEXPECTED_FILE") {
    return res.status(400).json({
      success: false,
      message: "The number of uploaded files is invalid.",
      error: null,
    });
  }

  // Multer rejected an unsupported image type.
  if (error.message && error.message.startsWith("Image must be")) {
    return res.status(400).json({
      success: false,
      message: error.message,
      error: null,
    });
  }

  // Log and return a generic 500 without leaking stack traces.
  console.error(error);

  return res.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
};
