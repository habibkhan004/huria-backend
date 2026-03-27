import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", default: null },
  name: { type: String, required: true },
  category: { type: String, default: "" },
  price: { type: Number, required: true },
  qty: { type: Number, required: true, min: 1 },
  img: { type: String, default: "" },
  size: { type: String, default: null },
  color: { type: String, default: null },
}, { _id: false });

const orderSchema = new mongoose.Schema(
  {
    customer: {
      name: { type: String, required: [true, "Customer name is required"], trim: true },
      phone: { type: String, required: [true, "Phone is required"], trim: true },
      address: { type: String, required: [true, "Address is required"], trim: true },
      city: { type: String, required: [true, "City is required"], trim: true },
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: "Order must have at least one item",
      },
    },
    subtotal: { type: Number, required: true, min: 0 },
    shipping: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: { values: ["pending", "confirmed", "shipped", "delivered", "cancelled"], message: "Invalid status" },
      default: "pending",
    },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ "customer.phone": 1 });
orderSchema.index({ status: 1 });

const Order = mongoose.model("Order", orderSchema);
export default Order;
