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
    return sendSuccess(res, 200, "Berhasil mengambil product units", result)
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
    if (!result) return sendError(res, 404, "Detail product units tidak ditemukan")

    sendSuccess(res, 200, "Berhasil mengambil detail product units", result)
  } catch (error) {
    next(error)
  }
}