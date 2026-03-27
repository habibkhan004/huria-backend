import nodemailer from "nodemailer";

const emailUser = process.env.EMAIL_USER || process.env.GMAIL_USER;
const emailPass = process.env.EMAIL_PASS || process.env.GMAIL_APP_PASSWORD;
const adminEmail = process.env.ADMIN_EMAIL || emailUser;

let transporter = null;

function getTransporter() {
  if (!transporter) {
    if (!emailUser || !emailPass) {
      console.warn("Email not configured: set EMAIL_USER and EMAIL_PASS (or GMAIL_APP_PASSWORD) in .env");
      return null;
    }
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: emailUser,
        pass: emailPass,
      },
    });
  }
  return transporter;
}

/**
 * Send order notification to admin.
 * @param {Object} order - Order document (customer, items, total, etc.)
 * @returns {Promise<boolean>} - true if sent, false if skipped/failed
 */
export async function sendOrderNotification(order) {
  const transport = getTransporter();
  if (!transport || !adminEmail) return false;

  const customer = order.customer || {};
  const items = order.items || [];
  const itemsList = items
    .map((it) => `  • ${it.name}${it.size ? ` (${it.size})` : ""}${it.color ? ` - ${it.color}` : ""} × ${it.qty} — PKR ${(it.price * it.qty).toLocaleString()}`)
    .join("\n");

  const html = `
    <div style="font-family: sans-serif; max-width: 600px;">
      <h2 style="color: #b5355c;">New order received</h2>
      <p><strong>Order ID:</strong> ${order._id}</p>
      <p><strong>Date:</strong> ${order.createdAt ? new Date(order.createdAt).toLocaleString() : "—"}</p>
      <hr style="border: none; border-top: 1px solid #eee;" />
      <h3>Customer</h3>
      <p><strong>Name:</strong> ${customer.name || "—"}</p>
      <p><strong>Phone:</strong> <a href="tel:${(customer.phone || "").replace(/\s/g, "")}">${customer.phone || "—"}</a></p>
      <p><strong>Address:</strong> ${customer.address || "—"}, ${customer.city || ""}</p>
      <hr style="border: none; border-top: 1px solid #eee;" />
      <h3>Items</h3>
      <pre style="background: #f9f9f9; padding: 12px; border-radius: 8px; white-space: pre-wrap;">${itemsList || "—"}</pre>
      <p><strong>Subtotal:</strong> PKR ${(order.subtotal || 0).toLocaleString()}</p>
      <p><strong>Shipping:</strong> PKR ${(order.shipping || 0).toLocaleString()}</p>
      <p><strong>Total:</strong> PKR ${(order.total || 0).toLocaleString()}</p>
    </div>
  `;

  const text = `
New order received
Order ID: ${order._id}
Date: ${order.createdAt ? new Date(order.createdAt).toLocaleString() : "—"}

Customer
Name: ${customer.name || "—"}
Phone: ${customer.phone || "—"}
Address: ${customer.address || "—"}, ${customer.city || ""}

Items
${itemsList || "—"}

Subtotal: PKR ${(order.subtotal || 0).toLocaleString()}
Shipping: PKR ${(order.shipping || 0).toLocaleString()}
Total: PKR ${(order.total || 0).toLocaleString()}
  `.trim();

  try {
    await transport.sendMail({
      from: `"Huria Collections" <${emailUser}>`,
      to: adminEmail,
      subject: `New order: ${customer.name || "Customer"} — PKR ${(order.total || 0).toLocaleString()}`,
      text,
      html,
    });
    return true;
  } catch (err) {
    console.error("Order notification email failed:", err.message);
    return false;
  }
}

/**
 * Send contact form submission to admin.
 * @param {Object} contact - Contact document (name, email, phone, subject, message)
 * @returns {Promise<boolean>}
 */
export async function sendContactNotification(contact) {
  const transport = getTransporter();
  if (!transport || !adminEmail) return false;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px;">
      <h2 style="color: #b5355c;">New contact form submission</h2>
      <p><strong>Date:</strong> ${contact.createdAt ? new Date(contact.createdAt).toLocaleString() : "—"}</p>
      <hr style="border: none; border-top: 1px solid #eee;" />
      <p><strong>Name:</strong> ${(contact.name || "").replace(/</g, "&lt;")}</p>
      <p><strong>Email:</strong> <a href="mailto:${(contact.email || "").replace(/"/g, "&quot;")}">${(contact.email || "—").replace(/</g, "&lt;")}</a></p>
      <p><strong>Phone:</strong> ${(contact.phone || "—").replace(/</g, "&lt;")}</p>
      <p><strong>Subject:</strong> ${(contact.subject || "—").replace(/</g, "&lt;")}</p>
      <hr style="border: none; border-top: 1px solid #eee;" />
      <h3>Message</h3>
      <pre style="background: #f9f9f9; padding: 12px; border-radius: 8px; white-space: pre-wrap; font-family: inherit;">${(contact.message || "").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</pre>
    </div>
  `;

  const text = `
New contact form submission
Date: ${contact.createdAt ? new Date(contact.createdAt).toLocaleString() : "—"}

Name: ${contact.name || "—"}
Email: ${contact.email || "—"}
Phone: ${contact.phone || "—"}
Subject: ${contact.subject || "—"}

Message
${contact.message || "—"}
  `.trim();

  try {
    await transport.sendMail({
      from: `"Huria Collections" <${emailUser}>`,
      to: adminEmail,
      subject: `Contact: ${(contact.subject || contact.name || "New message").toString().slice(0, 50)}`,
      text,
      html,
    });
    return true;
  } catch (err) {
    console.error("Contact notification email failed:", err.message);
    return false;
  }
}
