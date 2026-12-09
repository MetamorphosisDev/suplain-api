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
  // product_units.id is smallint (max 32767) — guard against overflow
  if (!/^\d+$/.test(id) || Number(id) > 32767) {
    return null;
  }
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

// Check a unit exists (mirrors the products.unit_id FK) so callers can return
// a 400 instead of letting a foreign-key violation surface as a 500.
export const productUnitExistsService = async (
  id: number
): Promise<boolean> => {
  // product_units.id is smallint (max 32767) — an out-of-range id would make
  // Postgres throw instead of returning no rows.
  if (!Number.isInteger(id) || id < 1 || id > 32767) {
    return false;
  }

  const result = await pool.query(
    `
    SELECT 1
    FROM product_units
    WHERE id = $1
    LIMIT 1
    `,
    [id]
  );

  return result.rows.length > 0;
}