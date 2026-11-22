
import type { Request, Response, NextFunction } from "express";
import {
  getProfileService,
  updateProfileService,
  deleteProfileService,
} from "../services/profile.service.js";
import { updateProfileSchema } from "../validations/profile.validation.js";
import { sendSuccess, sendError } from "../utils/response.js";

// get profile
export const getProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const profile = await getProfileService(req.user!.id);

    if (!profile) {
      return sendError(res, 404, "Profil tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Berhasil mengambil profil.", profile);
  } catch (error) {
    next(error);
  }
};

// update profile
export const updateProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = updateProfileSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(
        res,
        400,
        "Validasi gagal.",
        validation.error.flatten().fieldErrors
      );
    }

    const profile = await updateProfileService(
      req.user!.id,
      validation.data
    );

    if (!profile) {
      return sendError(res, 404, "Profil tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Berhasil memperbarui profil.", profile);
  } catch (error) {
    next(error);
  }
};

// delete profile
export const deleteProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const profile = await deleteProfileService(req.user!.id);

    if (!profile) {
      return sendError(res, 404, "Profil tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Berhasil menghapus akun.", profile);
  } catch (error) {
    next(error);
  }
};
