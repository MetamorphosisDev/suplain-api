
import { pool } from "../config/db.js";

export const getAllCategoriesService = async () => {
  const result = await pool.query(
    `
    SELECT
      id,
      name,
      description,
      image_url
    FROM categories
    WHERE is_active = TRUE
    ORDER BY id ASC
    `
  );

  return result.rows;
};

export const getCategoryByIdService = async (id: string) => {
  if (!/^\d+$/.test(id)) {
    return null;
  }
  const result = await pool.query(
    `
    SELECT
      id,
      name,
      description,
      image_url
    FROM categories
    WHERE id = $1
      AND is_active = TRUE
    `,
    [id]
  );

  return result.rows[0] ?? null;
};

// Check a category exists (mirrors the products.category_id FK) so callers can
// return a 400 instead of letting a foreign-key violation surface as a 500.
export const categoryExistsService = async (id: number): Promise<boolean> => {
  // categories.id is BIGINT — guard against values Postgres can't represent.
  if (!Number.isInteger(id) || id < 1 || !Number.isSafeInteger(id)) {
    return false;
  }

  const result = await pool.query(
    `
    SELECT 1
    FROM categories
    WHERE id = $1
    LIMIT 1
    `,
    [id]
  );

  return result.rows.length > 0;
};
