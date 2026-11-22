
import type { Request, Response, NextFunction } from "express";

import { uploadImage } from "../utils/cloudinary-upload.js";
import { sendSuccess, sendError } from "../utils/response.js";

import {
  getAllProductService,
  getProductByIdService,
  getProductByCategoryService,
  getAllProductByBusinessProfilesOwnerService,
  getAllProductByBusinessProfilesSupplierService,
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

// get all products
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

// get product by id
export const getProductById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getProductByIdService(String(req.params.code));

    if (!result) {
      return sendError(res, 404, "Produk tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Berhasil mengambil detail produk.", result);
  } catch (error) {
    next(error);
  }
};

// get products by category
export const getProductByCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getProductByCategoryService(
      String(req.params.categoryId)
    );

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

// get products by supplier (owner)
export const getProductsBySupplier = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getAllProductByBusinessProfilesOwnerService(
      String(req.params.supplierId)
    );

    return sendSuccess(
      res,
      200,
      "Berhasil mengambil produk supplier.",
      result
    );
  } catch (error) {
    next(error);
  }
};

// get my products (supplier)
export const getMyProducts = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getAllProductByBusinessProfilesSupplierService(req.user!.id);

    return sendSuccess(res, 200, "Berhasil mengambil produk Anda.", result);
  } catch (error) {
    next(error);
  }
};

// create product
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
      stock: Number(req.body.stock ?? 0),
      minimum_order_quantity: Number(
        req.body.minimum_order_quantity ?? 1
      ),
      is_available: req.body.is_available !== "false",
      image_url,
    });

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Data tidak valid."
      );
    }

    const result = await createProductService(
      req.user!.id,
      req.user!.id,
      validation.data
    );

    return sendSuccess(res, 201, "Produk berhasil ditambahkan.", result);
  } catch (error) {
    next(error);
  }
};

// update product
export const updateProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = updateProductSchema.safeParse({
      ...req.body,
      ...(req.body.category_id !== undefined && {
        category_id: Number(req.body.category_id),
      }),
      ...(req.body.unit_id !== undefined && {
        unit_id: Number(req.body.unit_id),
      }),
      ...(req.body.price !== undefined && {
        price: Number(req.body.price),
      }),
      ...(req.body.stock !== undefined && {
        stock: Number(req.body.stock),
      }),
      ...(req.body.minimum_order_quantity !== undefined && {
        minimum_order_quantity: Number(req.body.minimum_order_quantity),
      }),
      ...(req.body.is_available !== undefined && {
        is_available: req.body.is_available === "true",
      }),
    });

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Data tidak valid."
      );
    }

    const image_url = req.file
      ? await uploadImage(req.file, "suplain/products")
      : undefined;

    const result = await updateProductService(
      String(req.params.code),
      req.user!.id,
      req.user!.id,
      {
        ...validation.data,
        ...(image_url && { image_url }),
      }
    );

    if (!result) {
      return sendError(res, 404, "Produk tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Produk berhasil diperbarui.", result);
  } catch (error) {
    next(error);
  }
};

// update product stock
export const updateProductStock = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Pass the raw value to Zod instead of pre-converting with Number().
    // Number(null) would silently coerce to 0 and bypass type validation.
    const validation = updateProductStockSchema.safeParse({
      stock: req.body.stock,
    });

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Data tidak valid."
      );
    }

    const result = await updateProductStockService(
      String(req.params.code),
      req.user!.id,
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

// delete product
export const deleteProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await deleteProductService(
      String(req.params.code),
      req.user!.id
    );

    if (!result) {
      return sendError(res, 404, "Produk tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Produk berhasil dinonaktifkan.", result);
  } catch (error) {
    next(error);
  }
};
