import type { Request, Response, NextFunction } from "express";
import { createStockMovementSchema } from "../validations/product-stock-movement.validation.js";
import {
  getStockMovementsService,
  getStockMovementsByProductService,
  createStockMovementService,
} from "../services/product-stock-movement.service.js";
import { sendSuccess, sendError } from "../utils/response.js";

// get all stock movements
export const getStockMovements = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const supplierId = req.user!.id;

    const movements = await getStockMovementsService(supplierId);

    return sendSuccess(res, 200, "Berhasil mengambil riwayat perubahan stok.", movements);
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
    const productCode = req.params.productCode;

    if (typeof productCode !== "string") {
      return sendError(res, 400, "Kode produk tidak valid.");
    }

    const supplierId = req.user!.id;

    const movements = await getStockMovementsByProductService(
      productCode,
      supplierId
    );

    return sendSuccess(res, 200, "Berhasil mengambil riwayat stok produk.", movements);
  } catch (error) {
    next(error);
  }
};

// create stock movement
export const createStockMovement = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = createStockMovementSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Data tidak valid."
      );
    }

    const supplierId = req.user!.id;
    const userId = req.user!.id;

    const movement = await createStockMovementService(
      supplierId,
      userId,
      validation.data
    );

    if (!movement) {
      return sendError(
        res,
        400,
        "Produk tidak ditemukan atau jumlah stok tidak mencukupi."
      );
    }

    return sendSuccess(
      res,
      201,
      "Riwayat perubahan stok berhasil ditambahkan.",
      movement
    );
  } catch (error) {
    next(error);
  }
};