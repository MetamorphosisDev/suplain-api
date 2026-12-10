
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

// Get all order items
export const getOrderItems = async (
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

    const items = await getOrderItemsService(orderId, id, role);

    return sendSuccess(
      res,
      200,
      "Order details retrieved successfully.",
      items
    );
  } catch (error) {
    next(error);
  }
};

// Create order items
export const createOrderItems = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const orderId = req.params.id;

    if (typeof orderId !== "string") {
      return sendError(res, 400, "Invalid order ID.");
    }

    const validation = createOrderItemsSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Invalid data."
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
      "Product added to the order successfully.",
      items
    );
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("not found")) {
      return sendError(res, 404, msg);
    }
    if (msg.includes("cannot be updated")) {
      return sendError(res, 400, msg);
    }
    next(error);
  }
};

// Update order item quantity
export const updateOrderItem = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const orderItemId = req.params.itemId;

    if (typeof orderItemId !== "string" || !/^\d+$/.test(orderItemId)) {
      return sendError(res, 400, "Invalid order item ID.");
    }

    const validation = updateOrderItemSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(
        res,
        400,
        validation.error.issues[0]?.message ?? "Invalid data."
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
        "Order item not found or cannot be updated."
      );
    }

    return sendSuccess(
      res,
      200,
      "Product quantity updated successfully.",
      item
    );
  } catch (error) {
    next(error);
  }
};

// Delete order item
export const deleteOrderItem = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const orderItemId = req.params.itemId;

    if (typeof orderItemId !== "string" || !/^\d+$/.test(orderItemId)) {
      return sendError(res, 400, "Invalid order item ID.");
    }

    const { id } = req.user!;

    const item = await deleteOrderItemService(orderItemId, id);

    if (!item) {
      return sendError(
        res,
        404,
        "Order item not found or cannot be deleted."
      );
    }

    return sendSuccess(
      res,
      200,
      "Product removed from the order successfully.",
      item
    );
  } catch (error) {
    next(error);
  }
};
