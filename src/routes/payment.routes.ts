import { Router } from "express";
import {
  createPayment,
  getPaymentByOrder,
  getPaymentsHistory,
} from "../controllers/payment.controller.js";
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

router.get("/", authorize("owner"), getPaymentsHistory);
router.post("/:orderId", authorize("owner"), createPayment);
router.get("/:orderId", getPaymentByOrder);

export default router;
