
import type { Request, Response, NextFunction } from "express";
import {
  createOrderSchema,
  updateOrderStatusSchema,
  updateOrderNotesSchema,
} from "../validations/order.validation.js";
import {
  getOrdersByBuyerService,
  getOrdersBySupplierService,
  getOrderByIdService,
  createOrderService,
  updateOrderStatusService,
  updateOrderNotesService,
  cancelOrderService,
} from "../services/order.service.js";
import { sendSuccess, sendError } from "../utils/response.js";


// get all orders
export const getOrders = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id, role } = req.user!;

    const orders =
      role === "owner"
        ? await getOrdersByBuyerService(id)
        : await getOrdersBySupplierService(id);

    return sendSuccess(res, 200, "Berhasil mengambil data pesanan.", orders);
  } catch (error) {
    next(error);
  }
};

// get order by id
export const getOrderById = async (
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

    const order = await getOrderByIdService(orderId, id, role);

    if (!order) {
      return sendError(res, 404, "Pesanan tidak ditemukan.");
    }

    return sendSuccess(res, 200, "Berhasil mengambil detail pesanan.", order);
  } catch (error) {
    next(error);
  }
};

// create order by owner
export const createOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = createOrderSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Data tidak valid."
      );
    }

    const { id } = req.user!;

    const order = await createOrderService(id, validation.data);

    return sendSuccess(
      res,
      201,
      "Pesanan berhasil dibuat.",
      order
    );
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    const lowerMsg = msg.toLowerCase();
    if (lowerMsg.includes("tidak ditemukan") || lowerMsg.includes("tidak tersedia") || lowerMsg.includes("di bawah minimum") || lowerMsg.includes("tidak dapat memesan") || lowerMsg.includes("tidak valid")) {
      return sendError(res, 400, msg);
    }
    next(error);
  }
};

// update order status by supplier
export const updateOrderStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const orderId = req.params.id;

    if (typeof orderId !== "string" || !/^\d+$/.test(orderId)) {
      return sendError(res, 400, "ID pesanan tidak valid.");
    }

    const validation = updateOrderStatusSchema.safeParse(req.body.status);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Status pesanan tidak valid."
      );
    }

    const { id } = req.user!;

    const order = await updateOrderStatusService(
      orderId,
      id,
      validation.data
    );

    if (!order) {
      return sendError(
        res,
        404,
        "Pesanan tidak ditemukan atau status tidak dapat diubah."
      );
    }

    return sendSuccess(res, 200, "Status pesanan berhasil diperbarui.", order);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("pembayaran terkonfirmasi")) {
      return sendError(res, 400, message);
    }
    next(error);
  }
};

// update order notes by owner
export const updateOrderNotes = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const orderId = req.params.id;

    if (typeof orderId !== "string" || !/^\d+$/.test(orderId)) {
      return sendError(res, 400, "ID pesanan tidak valid.");
    }

    const validation = updateOrderNotesSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Data tidak valid."
      );
    }

    const { id } = req.user!;

    const order = await updateOrderNotesService(
      orderId,
      id,
      validation.data
    );

    if (!order) {
      return sendError(
        res,
        404,
        "Pesanan tidak ditemukan atau catatan tidak dapat diubah."
      );
    }

    return sendSuccess(res, 200, "Catatan pesanan berhasil diperbarui.", order);
  } catch (error) {
    next(error);
  }
};

// cancel order by owner
export const cancelOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const orderId = req.params.id;

    if (typeof orderId !== "string" || !/^\d+$/.test(orderId)) {
      return sendError(res, 400, "ID pesanan tidak valid.");
    }

    const { id } = req.user!;

    const order = await cancelOrderService(orderId, id);

    if (!order) {
      return sendError(
        res,
        404,
        "Pesanan tidak ditemukan atau tidak dapat dibatalkan."
      );
    }

    return sendSuccess(res, 200, "Pesanan berhasil dibatalkan.", order);
  } catch (error) {
    next(error);
  }
};
