import type { Request, Response, NextFunction } from "express";

import { getAllProductUnitsService, getProductUnitsByIdService } from "../services/product-units.service.js";

import { sendSuccess, sendError } from "../utils/response.js";

export const getAllProductUnits = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getAllProductUnitsService();
    return sendSuccess(res, 200, "Product units retrieved successfully", result)
  } catch (error) {
    next(error)
  }
}

export const getProductUnitsById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = req.params.id;

    const result = await getProductUnitsByIdService(String(id));
    if (!result) return sendError(res, 404, "Product unit details not found.")

    sendSuccess(res, 200, "Product unit details retrieved successfully", result)
  } catch (error) {
    next(error)
  }
}