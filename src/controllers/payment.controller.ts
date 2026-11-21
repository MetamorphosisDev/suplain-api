
import type { Request, Response, NextFunction } from "express";

import {
  createPaymentService,
  getPaymentByOrderService,
  handlePaymentNotificationService,
} from "../services/payment.service.js";

import {
  paymentOrderIdSchema,
  midtransNotificationSchema,
} from "../validations/payment.validation.js";

import { sendSuccess, sendError } from "../utils/response.js";

// Create payment
export const createPayment = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = paymentOrderIdSchema.safeParse(req.params);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "ID pesanan tidak valid."
      );
    }

    const result = await createPaymentService(
      validation.data.orderId,
      req.user!.id
    );

    return sendSuccess(
      res,
      201,
      "Pembayaran berhasil dibuat.",
      result
    );
  } catch (error) {
    next(error);
  }
};

// Get payment by order ID
export const getPaymentByOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = paymentOrderIdSchema.safeParse(req.params);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "ID pesanan tidak valid."
      );
    }

    const result = await getPaymentByOrderService(
      validation.data.orderId,
      req.user!.id
    );

    return sendSuccess(
      res,
      200,
      "Data pembayaran berhasil diambil.",
      result
    );
  } catch (error) {
    next(error);
  }
};

// Midtrans notification
export const midtransNotification = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = midtransNotificationSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Notifikasi tidak valid."
      );
    }

    const result = await handlePaymentNotificationService(
      validation.data
    );

    return sendSuccess(
      res,
      200,
      "Notifikasi pembayaran berhasil diproses.",
      result
    );
  } catch (error) {
    next(error);
  }
};
