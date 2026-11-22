import { pool } from "../config/db.js";
import type { CreateStockMovementInput } from "../validations/product-stock-movement.validation.js";

// get all stock movements
export const getStockMovementsService = async (supplierId: string) => {
  const { rows } = await pool.query(
    `
    SELECT
      psm.*,
      p.name AS product_name
    FROM product_stock_movements psm
    JOIN products p ON p.code = psm.product_code
    WHERE p.supplier_id = $1
    ORDER BY psm.created_at DESC
    `,
    [supplierId]
  );

  return rows;
};

// create stock movement
export const createStockMovementService = async (
  supplierId: string,
  userId: string,
  data: CreateStockMovementInput
) => {
  const { product_code, movement_type, quantity_change, order_id, note } = data;

  // get current product
  const productResult = await pool.query(
    `
    SELECT code, stock
    FROM products
    WHERE code = $1
      AND supplier_id = $2
      AND is_active = TRUE
    `,
    [product_code, supplierId]
  );

  if (productResult.rows.length === 0) {
    return null;
  }

  const product = productResult.rows[0];
  const stockBefore = Number(product.stock);
  const stockAfter = stockBefore + Number(quantity_change);

  if (stockAfter < 0) {
    return null;
  }

  // insert movement record
  const movementResult = await pool.query(
    `
    INSERT INTO product_stock_movements (
      product_code, movement_type, quantity_change,
      stock_before, stock_after, order_id, note, created_by
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *
    `,
    [product_code, movement_type, quantity_change, stockBefore, stockAfter, order_id ?? null, note ?? null, userId]
  );

  // update product stock
  await pool.query(
    `
    UPDATE products
    SET stock = $1, updated_at = NOW()
    WHERE code = $2 AND supplier_id = $3
    `,
    [stockAfter, product_code, supplierId]
  );

  return movementResult.rows[0];
};

// get stock movements by product
export const getStockMovementsByProductService = async (
  productCode: string,
  supplierId: string
) => {
  const { rows } = await pool.query(
    `
    SELECT
      psm.*,
      p.name AS product_name
    FROM product_stock_movements psm
    JOIN products p ON p.code = psm.product_code
    WHERE p.code = $1
      AND p.supplier_id = $2
    ORDER BY psm.created_at DESC
    `,
    [productCode, supplierId]
  );

  return rows;
};