import { Router } from "express";

import {
  getMyNotifications,
  getMyNotificationById,
} from "../controllers/notification.controller.js";

const router = Router();

// GET ALL MY NOTIFICATIONS
router.get("/", getMyNotifications);

// GET MY NOTIFICATION BY ID
router.get("/:id", getMyNotificationById);

export default router;