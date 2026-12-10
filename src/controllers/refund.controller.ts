import type { Request, Response, NextFunction } from "express";

import {
  createRefundService,
  getRefundByPaymentService,
  getRefundsByBuyerService,
} from "../services/refund.service.js";

import { sendSuccess, sendError } from "../utils/response.js";

// Initiate refund (owner)
export const createRefund = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const paymentId = Number(req.params.paymentId);
    if (!Number.isFinite(paymentId)) {
      return sendError(res, 400, "Invalid payment ID.");
    }

    const { amount, reason } = req.body as {
      amount?: number;
      reason?: string;
    };

    const result = await createRefundService(
      paymentId,
      req.user!.id,
      amount,
      reason
    );

    return sendSuccess(res, 201, "Refund request created successfully.", result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("not found")) {
      return sendError(res, 404, msg);
    }
    if (
      msg.includes("not authorized") ||
      msg.includes("Only paid transactions") ||
      msg.includes("already been refunded") ||
      msg.includes("still being processed") ||
      msg.includes("invalid") ||
      msg.includes("exceeds")
    ) {
      return sendError(res, 400, msg);
    }
    next(error);
  }
};

// Get refund for a payment (owner or related supplier)
export const getRefundByPayment = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const paymentId = Number(req.params.paymentId);
    if (!Number.isFinite(paymentId)) {
      return sendError(res, 400, "Invalid payment ID.");
    }

    const result = await getRefundByPaymentService(paymentId, req.user!.id);

    return sendSuccess(res, 200, "Refund details retrieved successfully.", result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("not found")) {
      return sendError(res, 404, msg);
    }
    next(error);
  }
};

// Refund history (owner)
export const getMyRefunds = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getRefundsByBuyerService(req.user!.id);

    return sendSuccess(res, 200, "Refund history retrieved successfully.", result);
  } catch (error) {
    next(error);
  }
};
