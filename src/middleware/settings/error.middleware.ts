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
        "Body tidak valid. Kirim objek JSON, bukan string/number. Contoh: {\"status\": \"confirmed\"}.",
      error: error.message ?? null,
    });
  }

  // Body exceeds the 5 MB multer limit.
  if (error.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Ukuran body terlalu besar (maksimal 5 MB per file).",
      error: null,
    });
  }

  // Multer rejected the upload (e.g. disallowed file type).
  if (error.message && error.message.includes("Format gambar harus")) {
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
    message: "Terjadi kesalahan pada server.",
  });
};
