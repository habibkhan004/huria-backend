import Product from "../models/productModel.js";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary.js";

// ─── Helpers ───────────────────────────────────────────────────────────────────
const buildQuery = (query) => {
  const filter = {};
  if (query.collection && ["shoes", "cosmetics"].includes(query.collection))
    filter.collection = query.collection;
  if (query.sale === "true")         filter.sale = true;
  if (query.freeShipping === "true") filter.shippingFee = 0;
  if (query.isNew === "true")        filter.isNew = true;
  if (query.search?.trim())          filter.$text = { $search: query.search.trim() };
  return filter;
};

const buildSort = (sortBy) => {
  switch (sortBy) {
    case "price_asc":  return { price: 1 };
    case "price_desc": return { price: -1 };
    case "rating":     return { rating: -1 };
    case "newest":     return { isNew: -1, createdAt: -1 };
    default:           return { createdAt: -1 };
  }
};

const parseArray = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try { return JSON.parse(val); } catch { return []; }
};

// ══════════════════════════════════════════════════════════════════════
// GET /api/products
// ══════════════════════════════════════════════════════════════════════
export const getProducts = async (req, res) => {
  try {
    const { sortBy = "default", page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const [products, total] = await Promise.all([
      Product.find(buildQuery(req.query)).sort(buildSort(sortBy)).skip(skip).limit(Number(limit)),
      Product.countDocuments(buildQuery(req.query)),
    ]);

    res.status(200).json({
      success: true, total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      products,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ══════════════════════════════════════════════════════════════════════
// GET /api/products/:id
// ══════════════════════════════════════════════════════════════════════
export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product)
      return res.status(404).json({ success: false, message: "Product not found" });
    res.status(200).json({ success: true, product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ══════════════════════════════════════════════════════════════════════
// GET /api/products/shoes
// ══════════════════════════════════════════════════════════════════════
export const getShoes = async (req, res) => {
  try {
    const products = await Product.find({ collection: "shoes" }).sort(buildSort(req.query.sortBy));
    res.status(200).json({ success: true, total: products.length, products });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ══════════════════════════════════════════════════════════════════════
// GET /api/products/cosmetics
// ══════════════════════════════════════════════════════════════════════
export const getCosmetics = async (req, res) => {
  try {
    const products = await Product.find({ collection: "cosmetics" }).sort(buildSort(req.query.sortBy));
    res.status(200).json({ success: true, total: products.length, products });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ══════════════════════════════════════════════════════════════════════
// GET /api/products/sale
// ══════════════════════════════════════════════════════════════════════
export const getSaleProducts = async (req, res) => {
  try {
    const products = await Product.find({ sale: true }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, total: products.length, products });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ══════════════════════════════════════════════════════════════════════
// POST /api/products
// ══════════════════════════════════════════════════════════════════════
export const createProduct = async (req, res) => {
  let imgUrl = "";
  try {
    const {
      name, category, price, originalPrice, rating,
      sale, saleLabel, isNew, description,
      sizes, colors, colorNames, collection, shippingFee,
    } = req.body;

    // Upload image buffer → Cloudinary if a file was sent
    if (req.file) {
      try {
        imgUrl = await uploadToCloudinary(req.file.buffer, name);
      } catch (err) {
        console.error("Cloudinary upload error:", err.message);
        imgUrl = "";
      }
    }

    const isSale = sale === "true" || sale === true;
    const origPrice = originalPrice ? Number(originalPrice) : null;
    const numPrice  = Number(price);

    // Auto-generate saleLabel
    let resolvedLabel = saleLabel;
    if (isSale && origPrice && !saleLabel) {
      resolvedLabel = `${Math.round(((origPrice - numPrice) / origPrice) * 100)}% OFF`;
    }

    const product = await Product.create({
      name,
      category,
      price:         numPrice,
      originalPrice: origPrice,
      rating:        rating ? Number(rating) : 0,
      sale:          isSale,
      saleLabel:     resolvedLabel || null,
      isNew:         isNew === "true" || isNew === true,
      img:           imgUrl,
      description:   description || "",
      sizes:         parseArray(sizes),
      colors:        parseArray(colors),
      colorNames:    parseArray(colorNames),
      collection,
      shippingFee:   shippingFee !== undefined ? Number(shippingFee) : 0,
    });

    res.status(201).json({ success: true, product });
  } catch (error) {
    // Rollback: delete uploaded image if DB save failed
    if (imgUrl) await deleteFromCloudinary(imgUrl);

    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(", ") });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// ══════════════════════════════════════════════════════════════════════
// PUT /api/products/:id
// ══════════════════════════════════════════════════════════════════════
export const updateProduct = async (req, res) => {
  let newImgUrl = "";
  try {
    const product = await Product.findById(req.params.id);
    if (!product)
      return res.status(404).json({ success: false, message: "Product not found" });

    const updateData = { ...req.body };

    // Parse array fields
    ["sizes", "colors", "colorNames"].forEach((f) => {
      if (updateData[f]) updateData[f] = parseArray(updateData[f]);
    });

    // Cast numeric fields
    if (updateData.price)                      updateData.price         = Number(updateData.price);
    if (updateData.originalPrice)              updateData.originalPrice = Number(updateData.originalPrice);
    if (updateData.shippingFee !== undefined)  updateData.shippingFee   = Number(updateData.shippingFee);

    // New image uploaded → delete old one, upload new buffer
    if (req.file) {
      await deleteFromCloudinary(product.img);
      newImgUrl = await uploadToCloudinary(req.file.buffer, updateData.name || product.name);
      updateData.img = newImgUrl;
    }

    // Recalculate saleLabel
    const sale          = updateData.sale ?? product.sale;
    const price         = updateData.price ?? product.price;
    const originalPrice = updateData.originalPrice ?? product.originalPrice;
    if (sale && originalPrice && price && !updateData.saleLabel) {
      updateData.saleLabel = `${Math.round(((originalPrice - price) / originalPrice) * 100)}% OFF`;
    }
    if (!sale) updateData.saleLabel = null;

    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    res.status(200).json({ success: true, product: updated });
  } catch (error) {
    if (newImgUrl) await deleteFromCloudinary(newImgUrl);

    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(", ") });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// ══════════════════════════════════════════════════════════════════════
// DELETE /api/products/:id
// ══════════════════════════════════════════════════════════════════════
export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product)
      return res.status(404).json({ success: false, message: "Product not found" });

    await deleteFromCloudinary(product.img);

    res.status(200).json({ success: true, message: "Product deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};