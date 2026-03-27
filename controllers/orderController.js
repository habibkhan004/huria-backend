import Order from "../models/orderModel.js";
import { sendOrderNotification } from "../config/email.js";

// ══════════════════════════════════════════════════════════════════════
// POST /api/orders — create order (checkout)
// ══════════════════════════════════════════════════════════════════════
export const createOrder = async (req, res) => {
  try {
    const { customer, items, subtotal, shipping, total } = req.body;

    if (!customer?.name || !customer?.phone || !customer?.address || !customer?.city) {
      return res.status(400).json({
        success: false,
        message: "Customer name, phone, address and city are required",
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Order must contain at least one item",
      });
    }

    const numSubtotal = Number(subtotal) || 0;
    const numShipping = Number(shipping) || 0;
    const numTotal = Number(total) || 0;

    const orderItems = items.map((it) => ({
      productId: it.productId || it._id || null,
      name: it.name,
      category: it.category || "",
      price: Number(it.price),
      qty: Number(it.qty) || 1,
      img: it.img || "",
      size: it.selectedSize || it.size || null,
      color: it.selectedColor || it.color || null,
    }));

    const order = await Order.create({
      customer: {
        name: customer.name.trim(),
        phone: customer.phone.trim(),
        address: customer.address.trim(),
        city: customer.city.trim(),
      },
      items: orderItems,
      subtotal: numSubtotal,
      shipping: numShipping,
      total: numTotal,
      status: "pending",
    });

    // Notify admin by email (non-blocking; log on failure)
    sendOrderNotification(order).catch((err) =>
      console.error("Order notification email error:", err.message)
    );

    res.status(201).json({ success: true, order });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(", ") });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// ══════════════════════════════════════════════════════════════════════
// GET /api/orders — list all orders (admin)
// ══════════════════════════════════════════════════════════════════════
export const getOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 50, dateFrom, dateTo } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const filter = {};
    if (status && ["pending", "confirmed", "shipped", "delivered", "cancelled"].includes(status)) {
      filter.status = status;
    }
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom + "T00:00:00.000Z");
      if (dateTo) filter.createdAt.$lte = new Date(dateTo + "T23:59:59.999Z");
    }

    const [orders, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Order.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      orders,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ══════════════════════════════════════════════════════════════════════
// GET /api/orders/stats — order counts by status (dashboard)
// ══════════════════════════════════════════════════════════════════════
export const getOrderStats = async (req, res) => {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart);
    todayEnd.setHours(23, 59, 59, 999);
    const todayFilter = { createdAt: { $gte: todayStart, $lte: todayEnd } };

    const [pending, confirmed, shipped, delivered, cancelled, today] = await Promise.all([
      Order.countDocuments({ status: "pending" }),
      Order.countDocuments({ status: "confirmed" }),
      Order.countDocuments({ status: "shipped" }),
      Order.countDocuments({ status: "delivered" }),
      Order.countDocuments({ status: "cancelled" }),
      Order.countDocuments(todayFilter),
    ]);
    const total = pending + confirmed + shipped + delivered + cancelled;
    res.status(200).json({
      success: true,
      stats: { total, today, pending, confirmed, shipped, delivered, cancelled },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ══════════════════════════════════════════════════════════════════════
// GET /api/orders/:id — single order (admin)
// ══════════════════════════════════════════════════════════════════════
export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    res.status(200).json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ══════════════════════════════════════════════════════════════════════
// PATCH /api/orders/:id — update status (admin)
// ══════════════════════════════════════════════════════════════════════
export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["pending", "confirmed", "shipped", "delivered", "cancelled"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    res.status(200).json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
