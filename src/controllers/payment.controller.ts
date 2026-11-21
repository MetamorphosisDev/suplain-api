
import type { Request, Response, NextFunction } from "express";

import {
  createPaymentService,
  getPaymentByOrderService,
  handlePaymentNotificationService,
} from "../services/payment.service.js";

import { paymentOrderIdSchema } from "../validations/payment.validation.js";
import { sendSuccess, sendError } from "../utils/response.js";

// CREATE PAYMENT
export const createPayment = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = paymentOrderIdSchema.safeParse(req.params);

    if (!validation.success) {
      return sendError(res, 400, "ID pesanan tidak valid.");
    }

    const result = await createPaymentService(
      validation.data.orderId,
      req.user!.id
    );

    return sendSuccess(res, 201, "Pembayaran QRIS berhasil dibuat.", result);
  } catch (error) {
    next(error);
  }
};

// GET PAYMENT
export const getPaymentByOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = paymentOrderIdSchema.safeParse(req.params);

    if (!validation.success) {
      return sendError(res, 400, "ID pesanan tidak valid.");
    }

    const result = await getPaymentByOrderService(
      validation.data.orderId,
      req.user!.id
    );

    return sendSuccess(res, 200, "Data pembayaran berhasil diambil.", result);
  } catch (error) {
    next(error);
  }
};

// MIDTRANS NOTIFICATION
export const midtransNotification = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await handlePaymentNotificationService(req.body);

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
