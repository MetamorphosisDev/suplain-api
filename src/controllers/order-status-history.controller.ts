
import type { Request, Response, NextFunction } from "express";
import { sendSuccess, sendError } from "../utils/response.js";
import { getOrderStatusHistoriesService } from "../services/order-status-history.service.js";

// get order status histories
export const getOrderStatusHistories = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const orderId = req.params.id;

    if (typeof orderId !== "string" || !/^\d+$/.test(orderId)) {
      return sendError(res, 400, "ID pesanan tidak valid.");
    }

    const { id, role } = req.user!;

    const histories = await getOrderStatusHistoriesService(
      orderId,
      id,
      role
    );

    return sendSuccess(
      res,
      200,
      "Berhasil mengambil riwayat status pesanan.",
      histories
    );
  } catch (error) {
    next(error);
  }
};
