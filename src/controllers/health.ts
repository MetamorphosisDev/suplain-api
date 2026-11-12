
import type { Request, Response } from "express";
import { pool } from "../config/db.js";

export async function databaseTest(
  _req: Request,
  res: Response
) {
  try {
    const result = await pool.query(
      "SELECT NOW() AS current_time"
    );

    res.status(200).json({
      success: true,
      message: "PostgreSQL connected successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Database error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to connect to PostgreSQL",
      error: error instanceof Error
        ? error.message
        : "Unknown error",
    });
  }
}
