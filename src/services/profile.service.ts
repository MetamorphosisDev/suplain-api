import { pool } from "../config/db.js";
import type { UpdateProfileInput } from "../validations/profile.validation.js";

export const getProfileService = async (userId: string) => {
  const result = await pool.query(
    `SELECT
      id, name, email, phone, role,
      address, village, district, city, province
    FROM users
    WHERE id = $1`,
    [userId]
  );

  return result.rows[0] || null;
};

export const updateProfileService = async (
  userId: string,
  data: UpdateProfileInput
) => {
  const allowedColumns = [
    "name",
    "email",
    "phone",
    "address",
    "village",
    "district",
    "city",
    "province",
  ] as const;

  const entries = allowedColumns
    .filter((column) => Object.prototype.hasOwnProperty.call(data, column))
    .map((column) => [column, data[column]] as const);

  if (entries.length === 0) {
    return getProfileService(userId);
  }

  const assignments = entries.map(([column], index) => `${column} = $${index + 1}`);
  const values = entries.map(([, value]) => value);
  values.push(userId);

  const result = await pool.query(
    `UPDATE users SET ${assignments.join(", ")}
     WHERE id = $${values.length}
     RETURNING
       id, name, email, phone, role,
       address, village, district, city, province`,
    values
  );

  return result.rows[0] || null;
};

export const deleteProfileService = async (userId: string) => {
  const result = await pool.query(
    `DELETE FROM users
     WHERE id = $1
     RETURNING id, name, email, role`,
    [userId]
  );

  return result.rows[0] || null;
};
