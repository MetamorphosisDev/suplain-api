
import type { Request, Response, NextFunction } from "express";

import { createBusinessInformationService } from "../services/business-information.service.js";
import { createBusinessInformationSchema } from "../validations/business-information.validation.js";
import { sendSuccess, sendError } from "../utils/response.js";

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
        "Validasi gagal.",
        validation.error.flatten().fieldErrors
      );
    }

    const business_information = await createBusinessInformationService(
      req.user!.id,
      validation.data
    );

    return sendSuccess(
      res,
      201,
      "Berhasil membuat informasi usaha.",
      business_information
    );
  } catch (error) {
    next(error);
  }
};
