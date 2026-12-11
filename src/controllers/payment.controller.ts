import type { Request, Response, NextFunction } from "express";

import {
  createPaymentService,
  getPaymentByOrderService,
  handlePaymentNotificationService,
  getPaymentsHistoryService,
  getSupplierEarningsService,
  getPaymentMethodsService,
  checkPaymentStatusService,
} from "../services/payment.service.js";

import { paymentOrderIdSchema } from "../validations/payment.validation.js";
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
      return sendError(res, 400, "Invalid order ID.");
    }

    const result = await createPaymentService(
      validation.data.orderId,
      req.user!.id
    );

    return sendSuccess(res, 201, "Payment created successfully.", result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("not found")) {
      return sendError(res, 404, msg);
    }
    if (
      msg.includes("has not been confirmed") ||
      msg.includes("already been paid") ||
      msg.includes("already been processed") ||
      msg.includes("amount") ||
      msg.includes("order is already") ||
      msg.includes("cannot be paid")
    ) {
      return sendError(res, 400, msg);
    }
    next(error);
  }
};

// Get payment by order
export const getPaymentByOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = paymentOrderIdSchema.safeParse(req.params);

    if (!validation.success) {
      return sendError(res, 400, "Invalid order ID.");
    }

    const result = await getPaymentByOrderService(
      validation.data.orderId,
      req.user!.id
    );

    return sendSuccess(res, 200, "Payment details retrieved successfully.", result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("not found")) {
      return sendError(res, 404, msg);
    }
    next(error);
  }
};


// Check payment status with Midtrans (server-to-server).
export const checkPaymentStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = paymentOrderIdSchema.safeParse(req.params);
    if (!validation.success) {
      return sendError(res, 400, "Invalid order ID.");
    }
    const result = await checkPaymentStatusService(
      validation.data.orderId,
      req.user!.id
    );
    return sendSuccess(res, 200, "Payment status checked successfully.", result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("not found")) {
      return sendError(res, 404, msg);
    }
    if (msg.includes("does not match") || msg.includes("invalid") || msg.includes("does not match")) {
      return sendError(res, 502, msg);
    }
    next(error);
  }
};

// Supplier earnings (paid transactions only).
export const getSupplierEarnings = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getSupplierEarningsService(req.user!.id);
    return sendSuccess(
      res,
      200,
      "Supplier earnings retrieved successfully.",
      result
    );
  } catch (error) {
    next(error);
  }
};

// Payment history (owner)
export const getPaymentsHistory = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getPaymentsHistoryService(req.user!.id);

    return sendSuccess(res, 200, "Payment history retrieved successfully.", result);
  } catch (error) {
    next(error);
  }
};

// Available payment methods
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
      "Available payment methods retrieved successfully.",
      methods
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
    const result = await handlePaymentNotificationService(req.body);

    return sendSuccess(
      res,
      200,
      "Payment notification processed successfully.",
      result
    );
  } catch (error) {
    // Signature validation and input errors are client-side 400
    if (
      error instanceof Error &&
      (error.message.includes("Signature") ||
        error.message.includes("Midtrans order ID") ||
        error.message.includes("Payment not found") ||
        error.message.includes("currency"))
    ) {
      return sendError(res, 400, error.message);
    }
    next(error);
  }
};
