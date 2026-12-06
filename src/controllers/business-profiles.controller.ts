
import type { Request, Response, NextFunction } from "express";

import {
  getHomeBusinessProfilesService,
  getAllBusinessProfilesService,
  getBusinessProfileByIdService,
  createBusinessProfileService,
  updateBusinessProfileService,
  deleteBusinessProfileService,
  getMyBusinessProfileService
} from "../services/business-profiles.service.js";

import { createBusinessProfileSchema, updateBusinessProfileSchema } from "../validations/bussiness-profile.validation.js";

import { uploadImage } from "../utils/cloudinary-upload.js";
import { sendSuccess, sendError } from "../utils/response.js";

// get homepage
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

// get my business profile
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

// get all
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

// get by id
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

// create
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

    const business_logo_url = files?.business_logo?.[0]
      ? await uploadImage(files.business_logo[0], "suplain/logos")
      : undefined;

    const business_image_url = files?.business_image?.[0]
      ? await uploadImage(files.business_image[0], "suplain/images")
      : undefined;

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


// update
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

    // Gabungkan data lama dengan data baru.
    // Field yang tidak dikirim akan tetap menggunakan data lama.
    const updateData = {
      ...existingProfile,
      ...validation.data,
      business_logo_url,
      business_image_url,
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


// delete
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
