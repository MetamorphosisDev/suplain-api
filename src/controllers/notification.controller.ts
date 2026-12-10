import type { Request, Response, NextFunction } from "express";

import {
  getMyNotificationsService,
  getMyNotificationByIdService,
} from "../services/notification.service.js";

import { sendSuccess, sendError } from "../utils/response.js";

// Get all my notifications
export const getMyNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getMyNotificationsService(req.user!.id);

    return sendSuccess(
      res,
      200,
      "Notifications retrieved successfully.",
      result
    );
  } catch (error) {
    next(error);
  }
};

// Get my notification by id
export const getMyNotificationById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getMyNotificationByIdService(
      String(req.params.id),
      req.user!.id
    );

    if (!result) {
      return sendError(res, 404, "Notification not found.");
    }

    return sendSuccess(
      res,
      200,
      "Notification details retrieved successfully.",
      result
    );
  } catch (error) {
    next(error);
  }
};