
import { pool } from "../config/db.js";
import type { UpdateProfileInput } from "../validations/profile.validation.js";

// Profile is private to its owner.
// Get profile by id
export const getProfileService = async (userId: string) => {
  const result = await pool.query(
    `SELECT
      id, name, email, phone, birth_date, role,
      address, village, district, city, province, postal_code,
      is_active, created_at, updated_at
    FROM users
    WHERE id = $1`,
    [userId]
  );

  return result.rows[0] || null;
};

// Update profile
export const updateProfileService = async (
  userId: string,
  data: UpdateProfileInput
) => {
  const result = await pool.query(
    `UPDATE users SET
      name = $1,
      email = $2,
      phone = $3,
      birth_date = COALESCE($4, birth_date),
      address = COALESCE($5, address),
      village = COALESCE($6, village),
      district = COALESCE($7, district),
      city = COALESCE($8, city),
      province = COALESCE($9, province),
      postal_code = COALESCE($10, postal_code)
      WHERE id = $11
      
      RETURNING
      id, name, email, phone, birth_date, role,
      address, village, district, city, province,
      postal_code, is_active, created_at, updated_at`,
    [
      data.name,
      data.email,
      data.phone,
      data.birth_date ?? null,
      data.address ?? null,
      data.village ?? null,
      data.district ?? null,
      data.city ?? null,
      data.province ?? null,
      data.postal_code ?? null,
      userId,
    ]
  );

  return result.rows[0] || null;
};

// Delete profile
export const deleteProfileService = async (userId: string) => {
  const result = await pool.query(
    `DELETE FROM users
     WHERE id = $1
     RETURNING id, name, email, role`,
    [userId]
  );

  return result.rows[0] || null;
};
