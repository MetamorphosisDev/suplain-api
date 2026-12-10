
import type { Request, Response, NextFunction } from "express";

import {
  getHomeBusinessProfilesService,
  getAllBusinessProfilesService,
  getBusinessProfileByIdService,
  getBusinessProfileForOwnerService,
  createBusinessProfileService,
  updateBusinessProfileService,
  deleteBusinessProfileService,
  getMyBusinessProfileService,
  getBusinessProfileBySupplierService
} from "../services/business-profiles.service.js";
import type { BusinessProfileUpdateInput } from "../services/business-profiles.service.js";

import { createBusinessProfileSchema, updateBusinessProfileSchema } from "../validations/bussiness-profile.validation.js";

import { uploadImage } from "../utils/cloudinary-upload.js";
import { sendSuccess, sendError } from "../utils/response.js";

// Get homepage business profiles
export const getHomeProfile = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getHomeBusinessProfilesService();

    return sendSuccess(res, 200, "Business profile loaded successfully.", result);
  } catch (error) {
    next(error);
  }
};

// Get my business profile
export const getMyBusinessProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getMyBusinessProfileService(req.user!.id);

    if (!result) {
      return sendError(res, 404, "Business profile not found.");
    }

    return sendSuccess(
      res,
      200,
      "Business profile loaded successfully.",
      result
    );
  } catch (error) {
    next(error);
  }
};

// Get store profile by supplier user id (for store pages)
export const getBusinessProfileBySupplier = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const supplierId = String(req.params.supplierId);

    const result = await getBusinessProfileBySupplierService(supplierId);

    if (!result) {
      return sendError(res, 404, "Business profile not found.");
    }

    return sendSuccess(res, 200, "Business profile loaded successfully.", result);
  } catch (error) {
    next(error);
  }
};

// Get all business profiles
export const getAllBusinessProfiles = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getAllBusinessProfilesService();

    return sendSuccess(
      res,
      200,
      "Business profiles loaded successfully.",
      result
    );
  } catch (error) {
    next(error);
  }
};

// Get business profile by ID
export const getBusinessProfileById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string") {
      return sendError(res, 400, "Invalid business profile ID.");
    }

    const result = await getBusinessProfileByIdService(id);

    if (!result) {
      return sendError(res, 404, "Business profile not found.");
    }

    return sendSuccess(res, 200, "Business profile loaded successfully.", result);
  } catch (error) {
    next(error);
  }
};

// Create business profile
export const createBusinessProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = createBusinessProfileSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Invalid data."
      );
    }

    const files = req.files as {
      business_logo?: Express.Multer.File[];
      business_image?: Express.Multer.File[];
    };

    let business_logo_url: string | undefined;
    let business_image_url: string | undefined;

    if (files?.business_logo?.[0]) {
      try {
        business_logo_url = await uploadImage(files.business_logo[0], "suplain/logos");
      } catch (uploadError) {
        return sendError(
          res,
          400,
          (uploadError as Error).message ?? "Logo upload failed."
        );
      }
    }

    if (files?.business_image?.[0]) {
      try {
        business_image_url = await uploadImage(files.business_image[0], "suplain/images");
      } catch (uploadError) {
        return sendError(
          res,
          400,
          (uploadError as Error).message ?? "Business image upload failed."
        );
      }
    }

    const result = await createBusinessProfileService(req.user!.id, {
      ...validation.data,
      ...(business_logo_url && { business_logo_url }),
      ...(business_image_url && { business_image_url }),
    });

    return sendSuccess(res, 201, "Business profile created successfully.", result);
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "23505") {
      return sendError(res, 409, "A business profile already exists for this account.");
    }
    next(error);
  }
};


// Update business profile
export const updateBusinessProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string") {
      return sendError(res, 400, "Invalid business profile ID.");
    }

    const validation = updateBusinessProfileSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Invalid data."
      );
    }

    const existingProfile = await getBusinessProfileForOwnerService(id, req.user!.id);

    if (!existingProfile) {
      return sendError(res, 404, "Business profile not found.");
    }

    const files = req.files as {
      business_logo?: Express.Multer.File[];
      business_image?: Express.Multer.File[];
    };

    const business_logo_url = files?.business_logo?.[0]
      ? await uploadImage(files.business_logo[0], "suplain/logos")
      : req.body.remove_business_logo === "true"
        ? null
        : existingProfile.business_logo_url;

    const business_image_url = files?.business_image?.[0]
      ? await uploadImage(files.business_image[0], "suplain/images")
      : req.body.remove_business_image === "true"
        ? null
        : existingProfile.business_image_url;

    const next = <T>(value: T | undefined, current: T): T =>
      value === undefined ? current : value;

    const updateData: BusinessProfileUpdateInput = {
      business_name: next(validation.data.business_name, existingProfile.business_name),
      business_description: next(validation.data.business_description, existingProfile.business_description),
      business_category: next(validation.data.business_category, existingProfile.business_category),
      established_date: next(validation.data.established_date, existingProfile.established_date),
      business_email: next(validation.data.business_email, existingProfile.business_email),
      business_phone: next(validation.data.business_phone, existingProfile.business_phone),
      alternative_phone: next(validation.data.alternative_phone, existingProfile.alternative_phone),
      socialmedia_url: next(validation.data.socialmedia_url, existingProfile.socialmedia_url),
      website_url: next(validation.data.website_url, existingProfile.website_url),
      business_logo_url,
      business_image_url,
      business_address: next(validation.data.business_address, existingProfile.business_address),
      village: next(validation.data.village, existingProfile.village),
      district: next(validation.data.district, existingProfile.district),
      city: next(validation.data.city, existingProfile.city),
      province: next(validation.data.province, existingProfile.province),
      postal_code: next(validation.data.postal_code, existingProfile.postal_code),
      operating_days: next(validation.data.operating_days, existingProfile.operating_days),
      opening_time: next(validation.data.opening_time, existingProfile.opening_time),
      closing_time: next(validation.data.closing_time, existingProfile.closing_time),
      bank_name: next(validation.data.bank_name, existingProfile.bank_name),
      bank_account_number: next(validation.data.bank_account_number, existingProfile.bank_account_number),
      bank_account_holder: next(validation.data.bank_account_holder, existingProfile.bank_account_holder),
    };

    const result = await updateBusinessProfileService(
      id,
      req.user!.id,
      updateData
    );

    return sendSuccess(
      res,
      200,
      "Business profile updated successfully.",
      result
    );
  } catch (error) {
    next(error);
  }
};


// Delete business profile
export const deleteBusinessProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string") {
      return sendError(res, 400, "Invalid business profile ID.");
    }

    const result = await deleteBusinessProfileService(id, req.user!.id);

    if (!result) {
      return sendError(res, 404, "Business profile not found.");
    }

    return sendSuccess(res, 200, "Business profile deleted successfully.", result);
  } catch (error) {
    next(error);
  }
};
