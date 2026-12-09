import { Router } from "express";

import {
  getMyNotifications,
  getMyNotificationById,
} from "../controllers/notification.controller.js";

const router = Router();

// Get all my notifications
router.get("/", getMyNotifications);

// Get my notification by id
router.get("/:id", getMyNotificationById);

export default router;