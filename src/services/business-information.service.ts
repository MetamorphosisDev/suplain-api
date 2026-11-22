
import { pool } from "../config/db.js";
import type { CreateBusinessInformationInput } from "../validations/business-information.validation.js";

// create business information
export const createBusinessInformationService = async (
  businessId: string,
  data: CreateBusinessInformationInput
) => {
  const result = await pool.query(
    `
    INSERT INTO business_information (
      business_id,
      business_story,
      business_field,
      main_products,
      established_year,
      average_monthly_revenue,
      employee_count,
      business_goals
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *
    `,
    [
      businessId,
      data.business_story,
      data.business_field,
      data.main_products,
      data.established_year,
      data.average_monthly_revenue,
      data.employee_count,
      data.business_goals,
    ]
  );

  return result.rows[0];
};
