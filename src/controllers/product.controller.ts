
import type { Request, Response, NextFunction } from "express";

import { uploadImage } from "../utils/cloudinary-upload.js";
import { sendSuccess, sendError } from "../utils/response.js";

import {
  getAllProductService,
  getProductByIdService,
  getProductByCategoryService,
  createProductService,
  updateProductService,
  updateProductStockService,
  deleteProductService,
} from "../services/product.service.js";

import {
  createProductSchema,
  updateProductSchema,
  updateProductStockSchema,
} from "../validations/product.validation.js";

// GET ALL
export const getAllProduct = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getAllProductService();

    return sendSuccess(res, 200, "Berhasil mengambil data produk.", result);
  } catch (error) {
    next(error);
  }
};

// GET BY ID
export const getProductById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const code = String(req.params.code);

    if (!code) {
      return sendError(res, 400, "Kode produk tidak valid.");
    }

    const result = await getProductByIdService(code);

    if (!result) {
      return sendError(res, 404, "Produk tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Berhasil mengambil detail produk.", result);
  } catch (error) {
    next(error);
  }
};

// GET BY CATEGORY
export const getProductByCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const categoryId = String(req.params.categoryId);

    const result = await getProductByCategoryService(categoryId);

    return sendSuccess(
      res,
      200,
      "Berhasil mengambil produk berdasarkan kategori.",
      result
    );
  } catch (error) {
    next(error);
  }
};
// CREATE
export const createProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.file) {
      return sendError(res, 400, "Gambar produk wajib diupload.");
    }

    const image_url = await uploadImage(req.file, "suplain/products");

    const validation = createProductSchema.safeParse({
      ...req.body,
      category_id: Number(req.body.category_id),
      unit_id: Number(req.body.unit_id),
      price: Number(req.body.price),
      stock: Number(req.body.stock),
      minimum_order_quantity: Number(req.body.minimum_order_quantity),
      is_available: req.body.is_available === "true",
      image_url,
    });

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Data tidak valid."
      );
    }

    const result = await createProductService(req.user!.id, validation.data);

    return sendSuccess(res, 201, "Produk berhasil ditambahkan.", result);
  } catch (error) {
    next(error);
  }
};

// UPDATE
export const updateProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const code = String(req.params.code);

    if (!code) {
      return sendError(res, 400, "Kode produk tidak valid.");
    }

    const validation = updateProductSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Data tidak valid."
      );
    }

    const existingProduct = await getProductByIdService(code);

    if (!existingProduct || existingProduct.supplier_id !== req.user!.id) {
      return sendError(res, 404, "Produk tidak ditemukan.");
    }

    const image_url = req.file
      ? await uploadImage(req.file, "suplain/products")
      : existingProduct.image_url;

    const result = await updateProductService(code, req.user!.id, {
      ...validation.data,
      image_url,
    });

    return sendSuccess(res, 200, "Produk berhasil diperbarui.", result);
  } catch (error) {
    next(error);
  }
};

// UPDATE STOCK
export const updateProductStock = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const code = String(req.params.code);

    if (!code) {
      return sendError(res, 400, "Kode produk tidak valid.");
    }

    const validation = updateProductStockSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Data tidak valid."
      );
    }

    const result = await updateProductStockService(
      code,
      req.user!.id,
      validation.data.stock
    );

    if (!result) {
      return sendError(res, 404, "Produk tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Stok produk berhasil diperbarui.", result);
  } catch (error) {
    next(error);
  }
};

// DELETE
export const deleteProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const code = String(req.params.code);

    if (!code) {
      return sendError(res, 400, "Kode produk tidak valid.");
    }

    const result = await deleteProductService(code, req.user!.id);

    if (!result) {
      return sendError(res, 404, "Produk tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Produk berhasil dinonaktifkan.", result);
  } catch (error) {
    next(error);
  }
};
