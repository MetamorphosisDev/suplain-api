
import { pool } from "../config/db.js";
import type {
  CreateProductInput,
  UpdateProductInput,
} from "../validations/product.validation.js";

// get all available products (owner)
export const getAllProductService = async () => {
  const { rows } = await pool.query(`
    SELECT *
    FROM products
    WHERE is_active = TRUE
      AND is_available = TRUE
    ORDER BY created_at DESC
  `);

  return rows;
};

// get products by supplier (owner)
export const getAllProductByBusinessProfilesOwnerService = async (
  businessId: string
) => {
  const { rows } = await pool.query(
    `
    SELECT *
    FROM products
    WHERE supplier_id = $1
      AND is_active = TRUE
      AND is_available = TRUE
    ORDER BY created_at DESC
    `,
    [businessId]
  );

  return rows;
};

// get product by id
export const getProductByIdService = async (code: string) => {
  const { rows } = await pool.query(
    `
    SELECT *
    FROM products
    WHERE code = $1
      AND is_active = TRUE
      AND is_available = TRUE
    `,
    [code]
  );

  return rows[0] ?? null;
};

// get products by category
export const getProductByCategoryService = async (categoryId: string) => {
  const { rows } = await pool.query(
    `
    SELECT *
    FROM products
    WHERE category_id = $1
      AND is_active = TRUE
      AND is_available = TRUE
    ORDER BY created_at DESC
    `,
    [categoryId]
  );

  return rows;
};

// get all supplier products
export const getAllProductByBusinessProfilesSupplierService = async (
  businessId: string
) => {
  const { rows } = await pool.query(
    `
    SELECT *
    FROM products
    WHERE supplier_id = $1
      AND is_active = TRUE
    ORDER BY created_at DESC
    `,
    [businessId]
  );

  return rows;
};

// create product
export const createProductService = async (
  supplierId: string,
  userId: string,
  data: CreateProductInput
) => {
  const { rows } = await pool.query(
    `
    INSERT INTO products (
      supplier_id, category_id, unit_id, name,
      description, price, stock, minimum_order_quantity,
      image_url, is_available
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
      data.image_url,
      data.is_available,
    ]
  );

  const product = rows[0];

  // save initial stock history
  if (Number(product.stock) > 0) {
    await pool.query(
      `
      INSERT INTO product_stock_movements (
        product_code, movement_type, quantity_change,
        stock_before, stock_after, created_by
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      `,
      [
        product.code,
        "initial",
        product.stock,
        0,
        product.stock,
        userId,
      ]
    );
  }

  return product;
};

// update product -- count stock product
export const updateProductService = async (
  code: string,
  supplierId: string,
  userId: string,
  data: UpdateProductInput
) => {
  // get current product
  const productResult = await pool.query(
    `
    SELECT stock
    FROM products
    WHERE code = $1
      AND supplier_id = $2
      AND is_active = TRUE
    `,
    [code, supplierId]
  );

  if (productResult.rows.length === 0) {
    return null;
  }

  const stockBefore = Number(productResult.rows[0].stock);
  const stockAfter = data.stock ?? stockBefore;

  // update product data
  const { rows } = await pool.query(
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
      is_available = COALESCE($9, is_available),
      updated_at = NOW()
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

  // save stock history only when stock changes
  if (stockBefore !== stockAfter) {
    await pool.query(
      `
      INSERT INTO product_stock_movements (
        product_code, movement_type, quantity_change,
        stock_before, stock_after, created_by
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      `,
      [
        code,
        "adjustment",
        stockAfter - stockBefore,
        stockBefore,
        stockAfter,
        userId,
      ]
    );
  }

  return rows[0] ?? null;
};

// update product stock
export const updateProductStockService = async (
  code: string,
  supplierId: string,
  userId: string,
  stock: number
) => {
  return updateProductService(code, supplierId, userId, { stock });
};

// delete product
export const deleteProductService = async (
  code: string,
  supplierId: string
) => {
  const { rows } = await pool.query(
    `
    UPDATE products
    SET
      is_active = FALSE,
      updated_at = NOW()
    WHERE code = $1
      AND supplier_id = $2
      AND is_active = TRUE
    RETURNING *
    `,
    [code, supplierId]
  );

  return rows[0] ?? null;
};
