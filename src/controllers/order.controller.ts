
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


// Get all orders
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

    return sendSuccess(res, 200, "Orders retrieved successfully.", orders);
  } catch (error) {
    next(error);
  }
};

// Get order by ID
export const getOrderById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const orderId = req.params.id;

    if (typeof orderId !== "string" || !/^\d+$/.test(orderId)) {
      return sendError(res, 400, "Invalid order ID.");
    }

    const { id, role } = req.user!;

    const order = await getOrderByIdService(orderId, id, role);

    if (!order) {
      return sendError(res, 404, "Order not found.");
    }

    return sendSuccess(res, 200, "Order details retrieved successfully.", order);
  } catch (error) {
    next(error);
  }
};

// Create order by owner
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
        validation.error.issues[0]?.message ?? "Invalid data."
      );
    }

    const { id } = req.user!;

    const order = await createOrderService(id, validation.data);

    return sendSuccess(
      res,
      201,
      "Order created successfully.",
      order
    );
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    const lowerMsg = msg.toLowerCase();
    if (lowerMsg.includes("not found") || lowerMsg.includes("unavailable") || lowerMsg.includes("below the minimum") || lowerMsg.includes("cannot be ordered") || lowerMsg.includes("invalid")) {
      return sendError(res, 400, msg);
    }
    next(error);
  }
};

// Update order status by supplier
export const updateOrderStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const orderId = req.params.id;

    if (typeof orderId !== "string" || !/^\d+$/.test(orderId)) {
      return sendError(res, 400, "Invalid order ID.");
    }

    // Body must be an object { status: string }; Express 5 strict mode sets req.body to undefined for JSON primitives.
    if (req.body === undefined || req.body === null || typeof req.body !== "object") {
      return sendError(
        res,
        400,
        "Request body must be a JSON object containing the 'status' field. Example: {\"status\": \"confirmed\"}"
      );
    }
    if (req.body.status === undefined) {
      return sendError(
        res,
        400,
        "The 'status' field is required and must be one of: confirmed, rejected, or completed."
      );
    }

    const validation = updateOrderStatusSchema.safeParse(req.body.status);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Invalid order status."
      );
    }

    const { id } = req.user!;

    const order = await updateOrderStatusService(
      orderId,
      id,
      validation.data
    );

    // 409 for illegal transitions (order exists, but status cannot change).
    if (order === "invalid-transition") {
      return sendError(
        res,
        409,
        "The order status cannot be changed to this value."
      );
    }

    if (!order) {
      return sendError(
        res,
        404,
        "Order not found or its status cannot be updated."
      );
    }

    return sendSuccess(res, 200, "Order status updated successfully.", order);
  } catch (error) {
    next(error);
  }
};

// Update order notes by owner
export const updateOrderNotes = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const orderId = req.params.id;

    if (typeof orderId !== "string" || !/^\d+$/.test(orderId)) {
      return sendError(res, 400, "Invalid order ID.");
    }

    const validation = updateOrderNotesSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Invalid data."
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
        "Order not found or its notes cannot be updated."
      );
    }

    return sendSuccess(res, 200, "Order notes updated successfully.", order);
  } catch (error) {
    next(error);
  }
};

// Cancel order by owner
export const cancelOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const orderId = req.params.id;

    if (typeof orderId !== "string" || !/^\d+$/.test(orderId)) {
      return sendError(res, 400, "Invalid order ID.");
    }

    const { id } = req.user!;

    const order = await cancelOrderService(orderId, id);

    if (!order) {
      return sendError(
        res,
        404,
        "Order not found or cannot be cancelled."
      );
    }

    return sendSuccess(res, 200, "Order cancelled successfully.", order);
  } catch (error) {
    next(error);
  }
};
