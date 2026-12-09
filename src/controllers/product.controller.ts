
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

import { categoryExistsService } from "../services/category.service.js";
import { productUnitExistsService } from "../services/product-units.service.js";

import {
  createProductSchema,
  updateProductSchema,
  updateProductStockSchema,
} from "../validations/product.validation.js";

// Parse boolean from JSON or multipart/form-data
const parseBoolean = (value: unknown): boolean | undefined => {
  if (value === undefined) return undefined;
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;

  return undefined;
};

// Get all products
export const getAllProduct = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const products = await getAllProductService();

    return sendSuccess(res, 200, "Berhasil mengambil data produk.", products);
  } catch (error) {
    next(error);
  }
};

// Get product by ID
export const getProductById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const code = String(req.params.code);

    const product = await getProductByIdService(code);

    if (!product) {
      return sendError(res, 404, "Produk tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Berhasil mengambil detail produk.", product);
  } catch (error) {
    next(error);
  }
};

// Get products by category
export const getProductByCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const categoryId = String(req.params.categoryId);

    const products = await getProductByCategoryService(categoryId);

    return sendSuccess(
      res,
      200,
      "Berhasil mengambil produk berdasarkan kategori.",
      products
    );
  } catch (error) {
    next(error);
  }
};

// UUID validation for supplier_id (DB column is UUID type).
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Get products by supplier (owner)
export const getProductsBySupplier = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const supplierId = String(req.params.supplierId);

    // Reject non-UUID input early to avoid Postgres error 22P02.
    if (!UUID_REGEX.test(supplierId)) {
      return sendError(res, 400, "ID supplier tidak valid.");
    }

    const products =
      await getAllProductByBusinessProfilesOwnerService(supplierId);

    return sendSuccess(
      res,
      200,
      "Berhasil mengambil produk supplier.",
      products
    );
  } catch (error) {
    next(error);
  }
};

// Get my products (supplier)
export const getMyProducts = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const supplierId = req.user!.id;

    const products =
      await getAllProductByBusinessProfilesSupplierService(supplierId);

    return sendSuccess(res, 200, "Berhasil mengambil produk Anda.", products);
  } catch (error) {
    next(error);
  }
};

// Create product
export const createProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = {
      category_id: Number(req.body.category_id),
      unit_id: Number(req.body.unit_id),
      name: req.body.name,
      description: req.body.description,
      price: Number(req.body.price),
      stock: Number(req.body.stock ?? 0),
      minimum_order_quantity: Number(
        req.body.minimum_order_quantity ?? 1
      ),
      is_available: parseBoolean(req.body.is_available) ?? true,
    };

    const validation = createProductSchema.safeParse(data);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Data tidak valid"
      );
    }

    // Reject unknown FK ids early so a 400 is returned instead of 500.
    const { category_id, unit_id } = validation.data;

    const [categoryExists, unitExists] = await Promise.all([
      categoryExistsService(category_id),
      productUnitExistsService(unit_id),
    ]);

    if (!categoryExists) {
      return sendError(res, 400, "Kategori tidak valid.");
    }

    if (!unitExists) {
      return sendError(res, 400, "Satuan tidak valid.");
    }

    let imageUrl;

    if (req.file) {
      try {
        imageUrl = await uploadImage(req.file, "suplain/products");
      } catch (uploadError) {
        return sendError(
          res,
          400,
          (uploadError as Error).message ?? "Upload gambar gagal."
        );
      }
    }

    const productData = {
      ...validation.data,
      image_url: imageUrl,
    };

    const product = await createProductService(
      req.user!.id,
      req.user!.id,
      productData
    );

    return sendSuccess(res, 201, "Produk berhasil ditambahkan.", product);
  } catch (error) {
    const code = (error as { code?: string }).code;

    if (code === "23505") {
      return sendError(
        res,
        409,
        "Nama produk sudah ada untuk supplier ini."
      );
    }

    next(error);
  }
};

// Update product
export const updateProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = {
      category_id:
        req.body.category_id !== undefined
          ? Number(req.body.category_id)
          : undefined,

      unit_id:
        req.body.unit_id !== undefined
          ? Number(req.body.unit_id)
          : undefined,

      name: req.body.name,
      description: req.body.description,

      price:
        req.body.price !== undefined
          ? Number(req.body.price)
          : undefined,

      stock:
        req.body.stock !== undefined
          ? Number(req.body.stock)
          : undefined,

      minimum_order_quantity:
        req.body.minimum_order_quantity !== undefined
          ? Number(req.body.minimum_order_quantity)
          : undefined,

      is_available: parseBoolean(req.body.is_available),
    };

    // Reject invalid boolean values instead of silently ignoring them.
    if (
      req.body.is_available !== undefined &&
      data.is_available === undefined
    ) {
      return sendError(res, 400, "Status ketersediaan produk tidak valid.");
    }

    const validation = updateProductSchema.safeParse(data);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Data tidak valid"
      );
    }

    // Reject unknown FK ids early; undefined means the field is not being updated.
    const { category_id, unit_id } = validation.data;

    if (category_id !== undefined && !(await categoryExistsService(category_id))) {
      return sendError(res, 400, "Kategori tidak valid.");
    }

    if (unit_id !== undefined && !(await productUnitExistsService(unit_id))) {
      return sendError(res, 400, "Satuan tidak valid.");
    }

    let imageUrl;

    if (req.file) {
      try {
        imageUrl = await uploadImage(req.file, "suplain/products");
      } catch (uploadError) {
        return sendError(
          res,
          400,
          (uploadError as Error).message ?? "Upload gambar gagal."
        );
      }
    }

    const productData = {
      ...validation.data,
      image_url: imageUrl,
    };

    const code = String(req.params.code);
    const supplierId = req.user!.id;
    const userId = req.user!.id;

    const product = await updateProductService(
      code,
      supplierId,
      userId,
      productData
    );

    if (!product) {
      return sendError(res, 404, "Produk tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Produk berhasil diperbarui.", product);
  } catch (error) {
    next(error);
  }
};

// Update product stock
export const updateProductStock = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = {
      stock: req.body.stock,
    };

    const validation = updateProductStockSchema.safeParse(data);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Data tidak valid"
      );
    }

    const code = String(req.params.code);
    const supplierId = req.user!.id;
    const userId = req.user!.id;
    const stock = validation.data.stock;

    const product = await updateProductStockService(
      code,
      supplierId,
      userId,
      stock
    );

    if (!product) {
      return sendError(res, 404, "Produk tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Stok produk berhasil diperbarui.", product);
  } catch (error) {
    next(error);
  }
};

// Delete product (soft delete)
export const deleteProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const code = String(req.params.code);
    const supplierId = req.user!.id;

    const product = await deleteProductService(code, supplierId);

    if (!product) {
      return sendError(res, 404, "Produk tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Produk berhasil dinonaktifkan.", product);
  } catch (error) {
    next(error);
  }
};
