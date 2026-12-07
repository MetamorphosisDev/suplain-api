import type { Request, Response, NextFunction } from "express";

import {
  createPaymentService,
  getPaymentByOrderService,
  handlePaymentNotificationService,
  getPaymentsHistoryService,
  getPaymentMethodsService,
  checkPaymentStatusService,
} from "../services/payment.service.js";

import { paymentOrderIdSchema } from "../validations/payment.validation.js";
import { sendSuccess, sendError } from "../utils/response.js";

// create payment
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

    return sendSuccess(res, 201, "Pembayaran berhasil dibuat.", result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("tidak ditemukan")) {
      return sendError(res, 404, msg);
    }
    if (
      msg.includes("belum dikonfirmasi") ||
      msg.includes("sudah dibayar") ||
      msg.includes("sudah diproses") ||
      msg.includes("Nominal")
    ) {
      return sendError(res, 400, msg);
    }
    next(error);
  }
};

// get payment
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
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("tidak ditemukan")) {
      return sendError(res, 404, msg);
    }
    next(error);
  }
};


// Force a fresh server-to-server status check with Midtrans.
export const checkPaymentStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = paymentOrderIdSchema.safeParse(req.params);
    if (!validation.success) {
      return sendError(res, 400, "ID pesanan tidak valid.");
    }
    const result = await checkPaymentStatusService(
      validation.data.orderId,
      req.user!.id
    );
    return sendSuccess(res, 200, "Status pembayaran berhasil diperiksa.", result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("tidak ditemukan")) {
      return sendError(res, 404, msg);
    }
    if (msg.includes("tidak cocok") || msg.includes("tidak valid") || msg.includes("tidak sesuai")) {
      return sendError(res, 502, msg);
    }
    next(error);
  }
};

// payment history (owner)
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

// available payment methods
export const getPaymentMethods = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const methods = getPaymentMethodsService();

    return sendSuccess(
      res,
      200,
      "Metode pembayaran tersedia berhasil diambil.",
      methods
    );
  } catch (error) {
    next(error);
  }
};

// midtrans notification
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
    // Signature validation and input errors are client-side 400
    if (
      error instanceof Error &&
      (error.message.includes("Signature") ||
        error.message.includes("Order ID Midtrans") ||
        error.message.includes("Pembayaran tidak ditemukan") ||
        error.message.includes("Mata uang"))
    ) {
      return sendError(res, 400, error.message);
    }
    next(error);
  }
};
