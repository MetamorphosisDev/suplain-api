
import { pool } from "../config/db.js";
import type { CreateBusinessProfileInput } from "../validations/bussiness-profile.validation.js";

// get homepage
export const getHomeBusinessProfilesService = async () => {
  const result = await pool.query(
    `
    SELECT
      id,
      business_name,
      business_description,
      business_category,
      business_logo_url,
      business_image_url,
      district,
      city
    FROM business_profiles
    WHERE is_active = TRUE
    ORDER BY created_at DESC
    `
  );

  return result.rows;
};

export const getMyBusinessProfileService = async (userId: string) => {
  const result = await pool.query(
    `
    SELECT *
    FROM business_profiles
    WHERE user_id = $1
      AND is_active = TRUE
    LIMIT 1
    `,
    [userId]
  );

  return result.rows[0] || null;
};

// get all
export const getAllBusinessProfilesService = async () => {
  const result = await pool.query(
    `
    SELECT
      id,
      business_name,
      business_description,
      business_category,
      established_date,
      business_email,
      business_phone,
      alternative_phone,
      socialmedia_url,
      website_url,
      business_logo_url,
      business_image_url,
      business_address,
      village,
      district,
      city,
      province,
      postal_code,
      operating_days,
      opening_time,
      closing_time,
      created_at,
      updated_at
    FROM business_profiles
    WHERE is_active = TRUE
    ORDER BY created_at DESC
    `
  );

  return result.rows;
};

// get by id
export const getBusinessProfileByIdService = async (
  businessId: string
) => {
  const result = await pool.query(
    `
    SELECT *
    FROM business_profiles
    WHERE id = $1
      AND is_active = TRUE
    `,
    [businessId]
  );

  return result.rows[0] || null;
};

// create
export const createBusinessProfileService = async (
  userId: string,
  data: CreateBusinessProfileInput
) => {
  const result = await pool.query(
    `
    INSERT INTO business_profiles (
      user_id,
      business_name,
      business_description,
      business_category,
      established_date,
      business_email,
      business_phone,
      alternative_phone,
      socialmedia_url,
      website_url,
      business_logo_url,
      business_image_url,
      business_address,
      village,
      district,
      city,
      province,
      postal_code,
      operating_days,
      opening_time,
      closing_time
    )
    VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11,
      $12, $13, $14, $15, $16, $17, $18, $19, $20, $21
    )
    RETURNING *
    `,
    [
      userId,
      data.business_name,
      data.business_description ?? null,
      data.business_category ?? null,
      data.established_date ?? null,
      data.business_email ?? null,
      data.business_phone ?? null,
      data.alternative_phone ?? null,
      data.socialmedia_url ?? null,
      data.website_url ?? null,
      data.business_logo_url ?? null,
      data.business_image_url ?? null,
      data.business_address,
      data.village ?? null,
      data.district ?? null,
      data.city ?? "Depok",
      data.province ?? "Jawa Barat",
      data.postal_code ?? null,
      data.operating_days ?? null,
      data.opening_time ?? null,
      data.closing_time ?? null,
    ]
  );

  return result.rows[0] || null;
};

// update
export const updateBusinessProfileService = async (
  businessId: string,
  userId: string,
  data: CreateBusinessProfileInput
) => {
  const result = await pool.query(
    `
    UPDATE business_profiles SET
      business_name = $1,
      business_description = $2,
      business_category = $3,
      established_date = $4,
      business_email = $5,
      business_phone = $6,
      alternative_phone = $7,
      socialmedia_url = $8,
      website_url = $9,
      business_logo_url = $10,
      business_image_url = $11,
      business_address = $12,
      village = $13,
      district = $14,
      city = $15,
      province = $16,
      postal_code = $17,
      operating_days = $18,
      opening_time = $19,
      closing_time = $20
    WHERE id = $21
      AND user_id = $22
      AND is_active = TRUE
    RETURNING *
    `,
    [
      data.business_name,
      data.business_description ?? null,
      data.business_category ?? null,
      data.established_date ?? null,
      data.business_email ?? null,
      data.business_phone ?? null,
      data.alternative_phone ?? null,
      data.socialmedia_url ?? null,
      data.website_url ?? null,
      data.business_logo_url ?? null,
      data.business_image_url ?? null,
      data.business_address,
      data.village ?? null,
      data.district ?? null,
      data.city ?? "Depok",
      data.province ?? "Jawa Barat",
      data.postal_code ?? null,
      data.operating_days ?? null,
      data.opening_time ?? null,
      data.closing_time ?? null,
      businessId,
      userId,
    ]
  );

  return result.rows[0] || null;
};

// delete
export const deleteBusinessProfileService = async (
  businessId: string,
  userId: string
) => {
  const result = await pool.query(
    `
    UPDATE business_profiles
    SET is_active = FALSE
    WHERE id = $1
      AND user_id = $2
      AND is_active = TRUE
    RETURNING id, business_name
    `,
    [businessId, userId]
  );

  return result.rows[0] || null;
};
