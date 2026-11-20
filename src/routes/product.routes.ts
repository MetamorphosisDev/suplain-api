
import { Router } from "express";

import {
  getAllProduct,
  getProductById,
  getProductByCategory,
  createProduct,
  updateProduct,
  updateProductStock,
  deleteProduct
} from "../controllers/product.controller.js";

import { authorize } from "../middleware/role.middleware.js";
import { uploadImage } from "../middleware/upload.middleware.js";
import { rateLimitAcces } from "../middleware/settings/rate-limit.middleware.js";

const router = Router();

router.get("/", getAllProduct);
router.get("/:code", getProductById);
router.get("/category/:categoryId", getProductByCategory);

router.post(
  "/",
  authorize("supplier"),
  rateLimitAcces(25, "Terlalu banyak perocbaan. Coba lagi nanti"),
  uploadImage.single("image"),
  createProduct
);

router.put(
  "/:code",
  authorize("supplier"),
  rateLimitAcces(15, "Terlalu banyak perocbaan. Coba lagi nanti"),
  uploadImage.single("image"),
  updateProduct
);

router.patch(
  "/:code/stock",
  authorize("supplier"),
  updateProductStock
);

router.delete(
  "/:code",
  authorize("supplier"),
  deleteProduct
);

export default router;
