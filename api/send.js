// Sends website enquiries and job applications to the admin mailbox via Zoho SMTP.
// Credentials come from Vercel environment variables (never from the code):
//   SMTP_USER, SMTP_PASS, optional SMTP_HOST (default smtp.zoho.in), MAIL_TO (default SMTP_USER)
import nodemailer from "nodemailer";
import Busboy from "busboy";

export const config = { api: { bodyParser: false } };

const MAX_FILE = 4 * 1024 * 1024;
const ALLOWED = /\.(pdf|doc|docx)$/i;

function parse(req) {
  return new Promise((resolve, reject) => {
    const fields = {}, files = [];
    const bb = Busboy({ headers: req.headers, limits: { fileSize: MAX_FILE, files: 1, fields: 20, fieldSize: 20000 } });
    bb.on("field", (name, val) => { fields[name] = String(val).trim(); });
    bb.on("file", (name, stream, info) => {
      const chunks = []; let tooBig = false;
      stream.on("data", (c) => chunks.push(c));
      stream.on("limit", () => { tooBig = true; });
      stream.on("end", () => { if (info.filename) files.push({ filename: info.filename, content: Buffer.concat(chunks), contentType: info.mimeType, tooBig }); });
    });
    bb.on("error", reject);
    bb.on("close", () => resolve({ fields, files }));
    req.pipe(bb);
  });
}

const esc = (s) => String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || "");

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "method" });
  try {
    const { fields, files } = await parse(req);
    if (fields.website) return res.status(200).json({ ok: true }); // spam trap
    const kind = fields.form === "careers" ? "careers" : "enquiry";
    const need = kind === "careers" ? ["name", "phone", "email", "area", "message"] : ["name", "email", "message"];
    if (need.some((k) => !fields[k]) || !emailOk(fields.email)) return res.status(400).json({ ok: false, error: "missing" });
    const cv = files[0];
    if (kind === "careers" && (!cv || cv.tooBig || !ALLOWED.test(cv.filename))) return res.status(400).json({ ok: false, error: "resume" });

    const labels = { name: "Name", phone: "Phone", email: "Email", area: "Area of interest", service: "Interested in", message: kind === "careers" ? "Experience & qualifications" : "Message" };
    const rows = Object.keys(labels).filter((k) => fields[k]).map((k) =>
      `<tr><td style="padding:6px 12px;font-weight:600;vertical-align:top">${labels[k]}</td><td style="padding:6px 12px;white-space:pre-wrap">${esc(fields[k])}</td></tr>`).join("");
    const subject = kind === "careers"
      ? `Job application: ${fields.area} – ${fields.name}`
      : `Website enquiry${fields.service ? ": " + fields.service : ""} – ${fields.name}`;

    const user = process.env.SMTP_USER;
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.zoho.in", port: 465, secure: true,
      auth: { user, pass: process.env.SMTP_PASS },
    });
    await transporter.sendMail({
      from: `"RVI Website" <${user}>`,
      to: process.env.MAIL_TO || user,
      replyTo: `"${fields.name.replace(/"/g, "")}" <${fields.email}>`,
      subject,
      html: `<h2 style="font-family:sans-serif">${esc(subject)}</h2><table style="font-family:sans-serif;font-size:14px;border-collapse:collapse">${rows}</table>`,
      text: Object.keys(labels).filter((k) => fields[k]).map((k) => `${labels[k]}: ${fields[k]}`).join("\n"),
      attachments: cv && kind === "careers" ? [{ filename: cv.filename, content: cv.content, contentType: cv.contentType }] : [],
    });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("send failed:", e && e.message);
    return res.status(500).json({ ok: false, error: "send" });
  }
}
