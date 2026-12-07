import type { Request, Response, NextFunction } from "express";

import {
  createRefundService,
  getRefundByPaymentService,
  getRefundsByBuyerService,
} from "../services/refund.service.js";

import { sendSuccess, sendError } from "../utils/response.js";

// initiate refund (owner)
export const createRefund = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const paymentId = req.params.paymentId;
    if (typeof paymentId !== "string" || !/^[1-9]\d*$/.test(paymentId)) {
      return sendError(res, 400, "ID pembayaran tidak valid.");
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

    return sendSuccess(res, 201, "Permintaan pengembalian dana dibuat.", result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("tidak ditemukan")) {
      return sendError(res, 404, msg);
    }
    if (
      msg.includes("tidak berhak") ||
      msg.includes("Hanya pembayaran") ||
      msg.includes("sudah dikembalikan") ||
      msg.includes("masih diproses") ||
      msg.includes("tidak valid") ||
      msg.includes("melebihi")
    ) {
      return sendError(res, 400, msg);
    }
    next(error);
  }
};

// get refund for a payment (owner / supplier terkait)
export const getRefundByPayment = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const paymentId = req.params.paymentId;
    if (typeof paymentId !== "string" || !/^[1-9]\d*$/.test(paymentId)) {
      return sendError(res, 400, "ID pembayaran tidak valid.");
    }

    const result = await getRefundByPaymentService(paymentId, req.user!.id);

    return sendSuccess(res, 200, "Data pengembalian dana berhasil diambil.", result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("tidak ditemukan")) {
      return sendError(res, 404, msg);
    }
    next(error);
  }
};

// refund history (owner)
export const getMyRefunds = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getRefundsByBuyerService(req.user!.id);

    return sendSuccess(res, 200, "Riwayat pengembalian dana berhasil diambil.", result);
  } catch (error) {
    next(error);
  }
};
