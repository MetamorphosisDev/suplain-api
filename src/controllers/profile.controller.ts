
import type { Request, Response, NextFunction } from "express";
import {
  getProfileService,
  updateProfileService,
  deleteProfileService,
} from "../services/profile.service.js";
import { updateProfileSchema } from "../validations/profile.validation.js";
import { sendSuccess, sendError } from "../utils/response.js";

// Get profile
export const getProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const profile = await getProfileService(req.user!.id);

    if (!profile) {
      return sendError(res, 404, "Profile not found.");
    }

    return sendSuccess(res, 200, "Profile loaded successfully.", profile);
  } catch (error) {
    next(error);
  }
};

// Update profile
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
        "Validation failed.",
        validation.error.flatten().fieldErrors
      );
    }

    const profile = await updateProfileService(
      req.user!.id,
      validation.data
    );

    if (!profile) {
      return sendError(res, 404, "Profile not found.");
    }

    return sendSuccess(res, 200, "Profile updated successfully.", profile);
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return sendError(res, 409, "This email address is already in use.");
    }
    next(error);
  }
};

// Delete profile
export const deleteProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const profile = await deleteProfileService(req.user!.id);

    if (!profile) {
      return sendError(res, 404, "Profile not found.");
    }

    return sendSuccess(res, 200, "Account deleted successfully.", profile);
  } catch (error) {
    next(error);
  }
};
