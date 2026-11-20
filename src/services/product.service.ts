
import { pool } from "../config/db.js";
import type { CreateProductInput } from "../validations/product.validation.js";
import type { UpdateProductInput } from "../validations/product.validation.js";

export const getAllProductService = async () => {
  const result = await pool.query(
    `
    SELECT
      code,
      supplier_id,
      category_id,
      unit_id,
      name,
      description,
      price,
      stock,
      minimum_order_quantity,
      image_url,
      created_at,
      updated_at
    FROM products
    WHERE is_active = TRUE
      AND is_available = TRUE
    ORDER BY created_at DESC
    `
  );

  return result.rows;
};

export const getProductByIdService = async (code: string) => {
  const result = await pool.query(
    `
    SELECT
      code,
      supplier_id,
      category_id,
      unit_id,
      name,
      description,
      price,
      stock,
      minimum_order_quantity,
      image_url,
      created_at,
      updated_at
    FROM products
    WHERE code = $1
      AND is_active = TRUE
      AND is_available = TRUE
    `,
    [code]
  );

  return result.rows[0] ?? null;
};

export const getProductByCategoryService = async (categoryId: string) => {
  const result = await pool.query(
    `
    SELECT
      code,
      supplier_id,
      category_id,
      unit_id,
      name,
      description,
      price,
      stock,
      minimum_order_quantity,
      image_url,
      created_at,
      updated_at
    FROM products
    WHERE category_id = $1
      AND is_active = TRUE
      AND is_available = TRUE
    ORDER BY created_at DESC
    `,
    [categoryId]
  );

  return result.rows;
};

//Suplier
export const createProductService = async (
  supplierId: string,
  data: CreateProductInput
) => {
  const result = await pool.query(
    `
    INSERT INTO products (
      supplier_id,
      category_id,
      unit_id,
      name,
      description,
      price,
      stock,
      minimum_order_quantity,
      image_url,
      is_available
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING *
    `,
    [
      supplierId,
      data.category_id,
      data.unit_id,
      data.name,
      data.description ?? null,
      data.price,
      data.stock,
      data.minimum_order_quantity,
      data.image_url ?? null,
      data.is_available,
    ]
  );

  return result.rows[0] ?? null;
};

export const updateProductService = async (
  code: string,
  supplierId: string,
  data: UpdateProductInput
) => {
  const result = await pool.query(
    `
    UPDATE products
    SET
      category_id = COALESCE($1, category_id),
      unit_id = COALESCE($2, unit_id),
      name = COALESCE($3, name),
      description = COALESCE($4, description),
      price = COALESCE($5, price),
      stock = COALESCE($6, stock),
      minimum_order_quantity = COALESCE($7, minimum_order_quantity),
      image_url = COALESCE($8, image_url),
      is_available = COALESCE($9, is_available)
    WHERE code = $10
      AND supplier_id = $11
      AND is_active = TRUE
    RETURNING *
    `,
    [
      data.category_id ?? null,
      data.unit_id ?? null,
      data.name ?? null,
      data.description ?? null,
      data.price ?? null,
      data.stock ?? null,
      data.minimum_order_quantity ?? null,
      data.image_url ?? null,
      data.is_available ?? null,
      code,
      supplierId,
    ]
  );

  return result.rows[0] ?? null;
};

export const updateProductStockService = async (
  code: string,
  supplierId: string,
  stock: number
) => {
  const result = await pool.query(
    `
    UPDATE products
    SET stock = $1
    WHERE code = $2
      AND supplier_id = $3
      AND is_active = TRUE
    RETURNING *
    `,
    [stock, code, supplierId]
  );

  return result.rows[0] ?? null;
};

export const deleteProductService = async (
  code: string,
  supplierId: string
) => {
  const result = await pool.query(
    `
    UPDATE products
    SET is_active = FALSE
    WHERE code = $1
      AND supplier_id = $2
      AND is_active = TRUE
    RETURNING *
    `,
    [code, supplierId]
  );

  return result.rows[0] ?? null;
};