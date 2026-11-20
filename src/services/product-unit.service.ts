import { pool } from "../config/db.js";

export const getAllProductUnitsService = async () => {
  const result = await pool.query(`
    SELECT
      id,
      name,
      abbreviation,
      description
    FROM product_units
    ORDER BY id ASC
    `)
  return result.rows
}

export const getProductUnitsByIdService = async (id: string) => {
  const result = await pool.query(`
    SELECT
      id,
      name,
      abbreviation,
      description
    FROM product_units
    WHERE id = $1
    `, [id])

  return result.rows[0] ?? null;
}