
import type { Request, Response } from "express";
import { pool } from "../config/db.js";
import { sendSuccess, sendError } from "../utils/response.js";

export async function databaseTest(
  _req: Request,
  res: Response
) {
  try {
    const result = await pool.query(
      "SELECT NOW() AS current_time"
    );

    return sendSuccess(
      res,
      200,
      "PostgreSQL connected successfully",
      result.rows[0]
    );
  } catch (error) {
    console.error("Database error:", error);

    return sendError(
      res,
      500,
      "Failed to connect to PostgreSQL",
      error
    );
  }
}
