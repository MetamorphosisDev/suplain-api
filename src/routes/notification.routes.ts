import { Router } from "express";

import {
  getMyNotifications,
  getMyNotificationById,
} from "../controllers/notification.controller.js";

const router = Router();

// get all my notifications
router.get("/", getMyNotifications);

// get my notification by id
router.get("/:id", getMyNotificationById);

export default router;