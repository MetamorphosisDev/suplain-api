
import type { Request, Response, NextFunction } from "express";

import {
  getHomeBusinessProfilesService,
  getAllBusinessProfilesService,
  getBusinessProfileByIdService,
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

    return sendSuccess(res, 200, "Berhasil mengambil profil usaha.", result);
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
      return sendError(res, 404, "Profil usaha tidak ditemukan.");
    }

    return sendSuccess(
      res,
      200,
      "Berhasil mengambil profil usaha.",
      result
    );
  } catch (error) {
    next(error);
  }
};

// UUID validation for supplier id (users.id is UUID type).
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Get store profile by supplier user id (for store pages)
export const getBusinessProfileBySupplier = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const supplierId = String(req.params.supplierId);

    // Reject non-UUID input early to avoid Postgres error 22P02.
    if (!UUID_REGEX.test(supplierId)) {
      return sendError(res, 400, "ID supplier tidak valid.");
    }

    const result = await getBusinessProfileBySupplierService(supplierId);

    if (!result) {
      return sendError(res, 404, "Profil usaha tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Berhasil mengambil profil usaha.", result);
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
      "Berhasil mengambil semua profil usaha.",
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
      return sendError(res, 400, "ID profil usaha tidak valid.");
    }

    const result = await getBusinessProfileByIdService(id);

    if (!result) {
      return sendError(res, 404, "Profil usaha tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Berhasil mengambil profil usaha.", result);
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
        validation.error.issues[0]?.message ?? "Data tidak valid."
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
          (uploadError as Error).message ?? "Upload logo gagal."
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
          (uploadError as Error).message ?? "Upload gambar usaha gagal."
        );
      }
    }

    const result = await createBusinessProfileService(req.user!.id, {
      ...validation.data,
      ...(business_logo_url && { business_logo_url }),
      ...(business_image_url && { business_image_url }),
    });

    return sendSuccess(res, 201, "Profil usaha berhasil dibuat.", result);
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "23505") {
      return sendError(res, 409, "Profil usaha sudah ada untuk akun ini.");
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
      return sendError(res, 400, "ID profil usaha tidak valid.");
    }

    const validation = updateBusinessProfileSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Data tidak valid."
      );
    }

    const existingProfile = await getBusinessProfileByIdService(id);

    if (!existingProfile || existingProfile.user_id !== req.user!.id) {
      return sendError(res, 404, "Profil usaha tidak ditemukan.");
    }

    const files = req.files as {
      business_logo?: Express.Multer.File[];
      business_image?: Express.Multer.File[];
    };

    const business_logo_url = files?.business_logo?.[0]
      ? await uploadImage(files.business_logo[0], "suplain/logos")
      : existingProfile.business_logo_url;

    const business_image_url = files?.business_image?.[0]
      ? await uploadImage(files.business_image[0], "suplain/images")
      : existingProfile.business_image_url;

    // Merge old and new data; fields not in the request keep their existing values.
    const updateData: BusinessProfileUpdateInput = {
      business_name: validation.data.business_name ?? existingProfile.business_name,
      business_description:
        validation.data.business_description ??
        existingProfile.business_description,
      business_category:
        validation.data.business_category ?? existingProfile.business_category,
      established_date:
        validation.data.established_date ?? existingProfile.established_date,
      business_email:
        validation.data.business_email ?? existingProfile.business_email,
      business_phone:
        validation.data.business_phone ?? existingProfile.business_phone,
      alternative_phone:
        validation.data.alternative_phone ??
        existingProfile.alternative_phone,
      socialmedia_url:
        validation.data.socialmedia_url ?? existingProfile.socialmedia_url,
      website_url:
        validation.data.website_url ?? existingProfile.website_url,
      business_logo_url,
      business_image_url,
      business_address:
        validation.data.business_address ?? existingProfile.business_address,
      village: validation.data.village ?? existingProfile.village,
      district: validation.data.district ?? existingProfile.district,
      city: validation.data.city ?? existingProfile.city,
      province: validation.data.province ?? existingProfile.province,
      postal_code: validation.data.postal_code ?? existingProfile.postal_code,
      operating_days:
        validation.data.operating_days ?? existingProfile.operating_days,
      opening_time: validation.data.opening_time ?? existingProfile.opening_time,
      closing_time:
        validation.data.closing_time ?? existingProfile.closing_time,
      bank_name:
        validation.data.bank_name ??
        existingProfile.bank_name ??
        null,
      bank_account_number:
        validation.data.bank_account_number ??
        existingProfile.bank_account_number ??
        null,
      bank_account_holder:
        validation.data.bank_account_holder ??
        existingProfile.bank_account_holder ??
        null,
    };

    const result = await updateBusinessProfileService(
      id,
      req.user!.id,
      updateData
    );

    return sendSuccess(
      res,
      200,
      "Profil usaha berhasil diperbarui.",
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
      return sendError(res, 400, "ID profil usaha tidak valid.");
    }

    const result = await deleteBusinessProfileService(id, req.user!.id);

    if (!result) {
      return sendError(res, 404, "Profil usaha tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Profil usaha berhasil dihapus.", result);
  } catch (error) {
    next(error);
  }
};
