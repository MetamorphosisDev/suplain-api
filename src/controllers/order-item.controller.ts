
import type { Request, Response, NextFunction } from "express";

import {
  createOrderItemsSchema,
  updateOrderItemSchema,
} from "../validations/order-item.validation.js";

import {
  getOrderItemsService,
  createOrderItemsService,
  updateOrderItemService,
  deleteOrderItemService,
} from "../services/order-item.service.js";

import { sendSuccess, sendError } from "../utils/response.js";

// get all order items
export const getOrderItems = async (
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

    const items = await getOrderItemsService(orderId, id, role);

    return sendSuccess(
      res,
      200,
      "Berhasil mengambil detail pesanan.",
      items
    );
  } catch (error) {
    next(error);
  }
};

// create order items
export const createOrderItems = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const orderId = req.params.id;

    if (typeof orderId !== "string") {
      return sendError(res, 400, "ID pesanan tidak valid.");
    }

    const validation = createOrderItemsSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Data tidak valid."
      );
    }

    const { id } = req.user!;

    const items = await createOrderItemsService(
      orderId,
      id,
      validation.data
    );

    return sendSuccess(
      res,
      201,
      "Produk berhasil ditambahkan ke pesanan.",
      items
    );
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("tidak ditemukan")) {
      return sendError(res, 404, msg);
    }
    if (msg.includes("tidak dapat diubah")) {
      return sendError(res, 400, msg);
    }
    next(error);
  }
};

// update order item quantity
export const updateOrderItem = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const orderItemId = req.params.itemId;

    if (typeof orderItemId !== "string" || !/^\d+$/.test(orderItemId)) {
      return sendError(res, 400, "ID detail pesanan tidak valid.");
    }

    const validation = updateOrderItemSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Data tidak valid."
      );
    }

    const { id } = req.user!;

    const item = await updateOrderItemService(
      orderItemId,
      id,
      validation.data
    );

    if (!item) {
      return sendError(
        res,
        404,
        "Detail pesanan tidak ditemukan atau tidak dapat diubah."
      );
    }

    return sendSuccess(
      res,
      200,
      "Jumlah produk berhasil diperbarui.",
      item
    );
  } catch (error) {
    next(error);
  }
};

// delete order item
export const deleteOrderItem = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const orderItemId = req.params.itemId;

    if (typeof orderItemId !== "string" || !/^\d+$/.test(orderItemId)) {
      return sendError(res, 400, "ID detail pesanan tidak valid.");
    }

    const { id } = req.user!;

    const item = await deleteOrderItemService(orderItemId, id);

    if (!item) {
      return sendError(
        res,
        404,
        "Detail pesanan tidak ditemukan atau tidak dapat dihapus."
      );
    }

    return sendSuccess(
      res,
      200,
      "Produk berhasil dihapus dari pesanan.",
      item
    );
  } catch (error) {
    next(error);
  }
};
