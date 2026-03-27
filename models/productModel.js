import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },

    category: {
      type: String,
      trim: true,
      default: "",
    },

    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },

    originalPrice: {
      type: Number,
      default: null,
    },

    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    sale: {
      type: Boolean,
      default: false,
    },

    saleLabel: {
      type: String,
      default: null,
    },

    isNew: {
      type: Boolean,
      default: false,
    },

    img: {
      type: String,
      default: "",
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    sizes: {
      type: [String],
      default: [],
    },

    colors: {
      type: [String],
      default: [],
    },

    colorNames: {
      type: [String],
      default: [],
    },

    collection: {
      type: String,
      enum: {
        values: ["shoes", "cosmetics"],
        message: "Collection must be 'shoes' or 'cosmetics'",
      },
      default: "shoes",
    },

    shippingFee: {
      type: Number,
      default: 0,
      min: [0, "Shipping fee cannot be negative"],
    },
  },
  {
    timestamps: true, // adds createdAt + updatedAt
  }
);

// ─── Virtual: discount percentage ─────────────────────────────────────────────
productSchema.virtual("discountPercent").get(function () {
  if (this.originalPrice && this.originalPrice > this.price) {
    return Math.round(((this.originalPrice - this.price) / this.originalPrice) * 100);
  }
  return 0;
});

// ─── Index for fast searches ───────────────────────────────────────────────────
productSchema.index({ collection: 1 });
productSchema.index({ sale: 1 });
productSchema.index({ name: "text", description: "text", category: "text" });

const Product = mongoose.model("Product", productSchema);

export default Product;