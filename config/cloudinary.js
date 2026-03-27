import { v2 as cloudinary } from "cloudinary";
import multer from "multer";
import dotenv from "dotenv";

dotenv.config();

// ─── Configure Cloudinary ──────────────────────────────────────────────────────
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ─── Multer — store file in memory as buffer (no disk, no cloudinary storage) ──
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    allowed.includes(file.mimetype)
      ? cb(null, true)
      : cb(new Error("Only JPG, PNG and WEBP images are allowed"), false);
  },
});

// ─── Upload buffer to Cloudinary ───────────────────────────────────────────────
export const uploadToCloudinary = (buffer, name = "product") => {
  const publicId = `huria-collection/products/${name
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")}-${Date.now()}`;

  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      {
        public_id: publicId,
        resource_type: "image",
        transformation: [{ width: 800, height: 800, crop: "limit", quality: "auto:good" }],
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result.secure_url);
      }
    ).end(buffer);
  });
};

// ─── Delete image from Cloudinary by its URL ──────────────────────────────────
export const deleteFromCloudinary = async (imgUrl) => {
  if (!imgUrl || !imgUrl.includes("cloudinary")) return;
  try {
    // extract public_id:  "huria-collection/products/sneakers-123456"
    const match = imgUrl.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-z]+$/i);
    if (match) await cloudinary.uploader.destroy(match[1]);
  } catch (err) {
    console.error("Cloudinary delete error:", err.message);
  }
};

export default cloudinary;