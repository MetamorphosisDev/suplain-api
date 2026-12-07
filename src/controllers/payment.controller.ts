import type { Request, Response, NextFunction } from "express";

import {
  createPaymentService,
  getPaymentByOrderService,
  handlePaymentNotificationService,
  getPaymentsHistoryService,
} from "../services/payment.service.js";

import { paymentOrderIdSchema } from "../validations/payment.validation.js";
import { sendSuccess, sendError } from "../utils/response.js";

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

    return sendSuccess(res, 200, "Checkout pembayaran siap dibuka.", result);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("tidak ditemukan")) return sendError(res, 404, message);
    if (
      message.includes("belum dikonfirmasi") ||
      message.includes("sudah dibayar") ||
      message.includes("Nominal") ||
      message.includes("tidak valid")
    ) {
      return sendError(res, 400, message);
    }
    next(error);
  }
};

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
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("tidak ditemukan")) return sendError(res, 404, message);
    next(error);
  }
};

export const getPaymentsHistory = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getPaymentsHistoryService(req.user!.id);
    return sendSuccess(res, 200, "Riwayat pembayaran berhasil diambil.", result);
  } catch (error) {
    next(error);
  }
};

export const midtransNotification = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await handlePaymentNotificationService(req.body);
    return sendSuccess(res, 200, "Notifikasi pembayaran berhasil diproses.", result);
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes("Signature") ||
        error.message.includes("Order ID Midtrans") ||
        error.message.includes("Nominal notifikasi"))
    ) {
      return sendError(res, 400, error.message);
    }
    next(error);
  }
};
