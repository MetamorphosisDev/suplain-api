
import { pool } from "../config/db.js";

// Get all stock movements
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

// Get stock movements by product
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
