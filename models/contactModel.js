import mongoose from "mongoose";

const contactSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true },
    email: { type: String, required: [true, "Email is required"], trim: true },
    phone: { type: String, trim: true, default: "" },
    subject: { type: String, trim: true, default: "" },
    message: { type: String, required: [true, "Message is required"], trim: true },
  },
  { timestamps: true }
);

contactSchema.index({ createdAt: -1 });

const Contact = mongoose.model("Contact", contactSchema);
export default Contact;
