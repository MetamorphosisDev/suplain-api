
import type { Request, Response, NextFunction } from "express";

import { pool } from "../config/db.js";

import { createBusinessInformationService } from "../services/business-information.service.js";
import { createBusinessInformationSchema } from "../validations/business-information.validation.js";
import { sendSuccess, sendError } from "../utils/response.js";

// Create business information
export const createBusinessInformation = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = createBusinessInformationSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Invalid data."
      );
    }

    // Resolve the business profile from the authenticated user.
    const businessResult = await pool.query(
      `
      SELECT id
      FROM business_profiles
      WHERE user_id = $1
      `,
      [req.user!.id]
    );

    const business = businessResult.rows[0];

    if (!business) {
      return sendError(
        res,
        404,
        "Business profile not found."
      );
    }

    const business_information = await createBusinessInformationService(
      business.id,
      validation.data
    );

    return sendSuccess(
      res,
      201,
      "Business information created successfully.",
      business_information
    );
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "23505") {
      return sendError(res, 409, "Business information already exists for this profile.");
    }
    next(error);
  }
};
