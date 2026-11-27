// Vercel serverless function: POST /api/checkout
import { handleCheckout } from "../lib/checkout.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body;
  const origin = req.headers.origin || `https://${req.headers.host}`;
  const { status, json } = await handleCheckout(body, origin);
  res.status(status).json(json);
}
