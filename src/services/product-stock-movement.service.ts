
import { pool } from "../config/db.js";
import type { CreateStockMovementInput } from "../validations/product-stock-movement.validation.js";

// get all stock movements
export const getStockMovementsService = async (supplierId: string) => {
  const result = await pool.query(
    `
    SELECT 
      psm.*, p.name AS product_name
    FROM product_stock_movements psm
    JOIN products p 
      ON p.code = psm.product_code
    WHERE p.supplier_id = $1
    ORDER BY psm.created_at DESC
    `,
    [supplierId]
  );

  return result.rows;
};

// get stock movements by product
export const getStockMovementsByProductService = async (
  productCode: string,
  supplierId: string
) => {
  const result = await pool.query(
    `
    SELECT 
      psm.*, 
      p.name AS product_name
    FROM product_stock_movements psm
    JOIN products p 
        ON p.code = psm.product_code
    WHERE p.code = $1 AND p.supplier_id = $2
    ORDER BY psm.created_at DESC
    `,
    [productCode, supplierId]
  );

  return result.rows;
};

// create stock movement
export const createStockMovementService = async (
  supplierId: string,
  userId: string,
  data: CreateStockMovementInput
) => {
  // get product
  const productResult = await pool.query(
    `
    SELECT code, stock
    FROM products
    WHERE code = $1 AND supplier_id = $2
    `,
    [data.product_code, supplierId]
  );

  if (productResult.rows.length === 0) return null;

  const stockBefore = Number(productResult.rows[0].stock);
  const stockAfter = stockBefore + data.quantity_change;

  if (stockAfter < 0) return null;

  // update product stock
  await pool.query(
    `UPDATE products SET stock = $1 WHERE code = $2`,
    [stockAfter, data.product_code]
  );

  // insert stock movement
  const result = await pool.query(
    `
    INSERT INTO product_stock_movements (
      product_code,
      movement_type,
      quantity_change,
      stock_before,
      stock_after,
      order_id,
      note,
      created_by
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *
    `,
    [
      data.product_code,
      data.movement_type,
      data.quantity_change,
      stockBefore,
      stockAfter,
      data.order_id ?? null,
      data.note ?? null,
      userId,
    ]
  );

  return result.rows[0];
};
