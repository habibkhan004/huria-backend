import Contact from "../models/contactModel.js";
import { sendContactNotification } from "../config/email.js";

// POST /api/contacts — submit contact form (public)
export const createContact = async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;

    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name, email and message are required",
      });
    }

    const contact = await Contact.create({
      name: name.trim(),
      email: email.trim(),
      phone: (phone || "").trim(),
      subject: (subject || "").trim(),
      message: message.trim(),
    });

    sendContactNotification(contact).catch((err) =>
      console.error("Contact notification email error:", err.message)
    );

    res.status(201).json({ success: true, contact });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(", ") });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/contacts — list all (admin)
export const getContacts = async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const [contacts, total] = await Promise.all([
      Contact.find().sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Contact.countDocuments(),
    ]);

    res.status(200).json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      contacts,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
