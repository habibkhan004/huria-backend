import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

import connectDB from "./config/db.js";
import productRouter from "./routers/productRouter.js";
import orderRouter from "./routers/orderRouter.js";
import contactRouter from "./routers/contactRouter.js";

dotenv.config();

// ─── Connect to MongoDB ──────────────────────────────────────────────
connectDB();

// ─── Setup __dirname for ES Modules ────────────────────────────────
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ─── Middleware ───────────────────────────────────────────────────
app.use(
  cors({
    origin: process.env.CLIENT_URL || "https://huriacollection.com",
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── API Routes ───────────────────────────────────────────────────
app.use("/api/products", productRouter);
app.use("/api/orders", orderRouter);
app.use("/api/contacts", contactRouter);

// ─── Serve React frontend ─────────────────────────────────────────
app.use(express.static(path.join(__dirname, "public")));

// ─── Catch-all route for React SPA 🔥
app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ─── Global error handler ─────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error",
  });
});

// ─── Start server ────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});