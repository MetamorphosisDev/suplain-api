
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
