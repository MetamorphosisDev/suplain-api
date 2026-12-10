
import { pool } from "../config/db.js";
import type { CreateBusinessProfileInput } from "../validations/bussiness-profile.validation.js";

// All optional fields default to null so UPDATE never leaks undefined into pg.
export type BusinessProfileUpdateInput = {
  business_name: string;
  business_description: string | null;
  business_category: string | null;
  established_date: string | null;
  business_email: string | null;
  business_phone: string | null;
  alternative_phone: string | null;
  socialmedia_url: string | null;
  website_url: string | null;
  business_logo_url: string | null;
  business_image_url: string | null;
  business_address: string;
  village: string | null;
  district: string | null;
  city: string;
  province: string;
  postal_code: string | null;
  operating_days: string | null;
  opening_time: string | null;
  closing_time: string | null;
  bank_name?: string | null;
  bank_account_number?: string | null;
  bank_account_holder?: string | null;
};

// Get homepage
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

// Store-safe profile for a supplier user id (bank fields are never selected).
export const getBusinessProfileBySupplierService = async (
  supplierId: string
) => {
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
      is_verified
    FROM business_profiles
    WHERE user_id = $1
      AND is_active = TRUE
    LIMIT 1
    `,
    [supplierId]
  );

  return result.rows[0] || null;
};

// Get all
export const getAllBusinessProfilesService = async () => {
  const result = await pool.query(
    `
    SELECT
      id,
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

// Public business details never include private payout information.
export const getBusinessProfileByIdService = async (businessId: string) => {
  const result = await pool.query(
    `SELECT
      id, business_name, business_description, business_category,
      established_date, business_email, business_phone, alternative_phone,
      socialmedia_url, website_url, business_logo_url, business_image_url,
      business_address, village, district, city, province, postal_code,
      operating_days, opening_time, closing_time, is_verified
    FROM business_profiles
    WHERE id = $1 AND is_active = TRUE`,
    [businessId]
  );

  return result.rows[0] || null;
};

// Full profile lookup is restricted to the authenticated supplier's own record.
export const getBusinessProfileForOwnerService = async (
  businessId: string,
  userId: string
) => {
  const result = await pool.query(
    `SELECT *
     FROM business_profiles
     WHERE id = $1 AND user_id = $2 AND is_active = TRUE
     LIMIT 1`,
    [businessId, userId]
  );

  return result.rows[0] || null;
};

// Create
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
      closing_time,
      bank_name,
      bank_account_number,
      bank_account_holder
    )
    VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11,
      $12, $13, $14, $15, $16, $17, $18, $19, $20, $21,
      $22, $23, $24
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
      data.bank_name ?? null,
      data.bank_account_number ?? null,
      data.bank_account_holder ?? null,
    ]
  );

  return result.rows[0] || null;
};

// Update
export const updateBusinessProfileService = async (
  businessId: string,
  userId: string,
  data: BusinessProfileUpdateInput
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
      closing_time = $20,
      bank_name = $21,
      bank_account_number = $22,
      bank_account_holder = $23
    WHERE id = $24
      AND user_id = $25
      AND is_active = TRUE
    RETURNING *
    `,
    [
      data.business_name,
      data.business_description,
      data.business_category,
      data.established_date,
      data.business_email,
      data.business_phone,
      data.alternative_phone,
      data.socialmedia_url,
      data.website_url,
      data.business_logo_url,
      data.business_image_url,
      data.business_address,
      data.village,
      data.district,
      data.city,
      data.province,
      data.postal_code,
      data.operating_days,
      data.opening_time,
      data.closing_time,
      data.bank_name ?? null,
      data.bank_account_number ?? null,
      data.bank_account_holder ?? null,
      businessId,
      userId,
    ]
  );

  return result.rows[0] || null;
};

// Delete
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
