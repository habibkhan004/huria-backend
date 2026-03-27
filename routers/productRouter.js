import express from "express";
import { upload } from "../config/cloudinary.js";
import {
  getProducts,
  getProductById,
  getShoes,
  getCosmetics,
  getSaleProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/ProductController.js";

const router = express.Router();

// ── Public routes ──────────────────────────────────────────────────────────────

// GET /api/products?collection=shoes&sale=true&search=lipstick&sortBy=price_asc&page=1&limit=20
router.get("/",          getProducts);
router.get("/shoes",     getShoes);
router.get("/cosmetics", getCosmetics);
router.get("/sale",      getSaleProducts);
router.get("/:id",       getProductById); // ← must stay last to avoid catching named routes

// ── Admin routes (plug in auth middleware here when ready) ─────────────────────

// upload.single("img") → multer picks up the "img" field from multipart/form-data
//                         and streams it directly to Cloudinary
router.post(  "/",    upload.single("img"), createProduct);
router.put(   "/:id", upload.single("img"), updateProduct); // img is optional on update
router.delete("/:id",                       deleteProduct);

export default router;