// Netlify function: POST /api/checkout
import { handleCheckout } from "../../lib/checkout.js";

export default async (req) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }
  let body = {};
  try { body = await req.json(); } catch { /* empty body */ }
  const origin = req.headers.get("origin") || new URL(req.url).origin;
  const { status, json } = await handleCheckout(body, origin);
  return Response.json(json, { status });
};

export const config = { path: "/api/checkout" };
