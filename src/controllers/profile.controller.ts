
import type { Request, Response, NextFunction } from "express";
import {
  getProfileService,
  updateProfileService,
  deleteProfileService,
} from "../services/profile.service.js";
import { updateProfileSchema } from "../validations/profile.validation.js";
import { sendSuccess } from "../utils/response.js";

// GET PROFILE
export const getProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const profile = await getProfileService(req.user!.id);

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Profil tidak ditemukan.",
      });
    }

    return sendSuccess(res, 200, "Berhasil mengambil profil.", profile);
  } catch (error) {
    next(error);
  }
};

// UPDATE PROFILE
export const updateProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = updateProfileSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validasi gagal.",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const profile = await updateProfileService(
      req.user!.id,
      validation.data
    );

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Profil tidak ditemukan.",
      });
    }

    return sendSuccess(res, 200, "Berhasil memperbarui profil.", profile);
  } catch (error) {
    next(error);
  }
};

// DELETE PROFILE
export const deleteProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const profile = await deleteProfileService(req.user!.id);

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Profil tidak ditemukan.",
      });
    }

    return sendSuccess(res, 200, "Berhasil menghapus akun.", profile);
  } catch (error) {
    next(error);
  }
};
