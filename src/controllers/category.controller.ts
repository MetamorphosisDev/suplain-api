
import type { Request, Response, NextFunction } from "express";
import {
  getAllCategoriesService,
  getCategoryByIdService,
} from "../services/category.service.js";
import { sendSuccess, sendError } from "../utils/response.js";

export const getAllCategories = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getAllCategoriesService();

    return sendSuccess(res, 200, "Berhasil mengambil semua kategori", result);
  } catch (error) {
    next(error);
  }
};

export const getCategoryById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = req.params.id;

    const result = await getCategoryByIdService(String(id));

    if (!result) {
      return sendError(res, 404, "Kategori tidak ditemukan");
    }

    return sendSuccess(res, 200, "Berhasil mengambil detail kategori", result);
  } catch (error) {
    next(error);
  }
};
