
import type { Request, Response, NextFunction } from "express";

import {
  getStockMovementsService,
  getStockMovementsByProductService,
} from "../services/product-stock-movement.service.js";

import { sendSuccess } from "../utils/response.js";

// get all stock movements
export const getStockMovements = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const supplierId = req.user!.id;

    const movements = await getStockMovementsService(supplierId);

    return sendSuccess(
      res,
      200,
      "Berhasil mengambil riwayat perubahan stok.",
      movements
    );
  } catch (error) {
    next(error);
  }
};

// get stock movements by product
export const getStockMovementsByProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const productCode = String(req.params.productCode);
    const supplierId = req.user!.id;

    const movements = await getStockMovementsByProductService(
      productCode,
      supplierId
    );

    return sendSuccess(
      res,
      200,
      "Berhasil mengambil riwayat stok produk.",
      movements
    );
  } catch (error) {
    next(error);
  }
};
