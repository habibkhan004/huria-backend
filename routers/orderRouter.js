import express from "express";
import {
  createOrder,
  getOrders,
  getOrderStats,
  getOrderById,
  updateOrderStatus,
} from "../controllers/orderController.js";

const router = express.Router();

// Public: create order on checkout
router.post("/", createOrder);

// Admin: list and manage orders (add auth middleware later if needed)
router.get("/", getOrders);
router.get("/stats", getOrderStats);
router.get("/:id", getOrderById);
router.patch("/:id", updateOrderStatus);

export default router;
