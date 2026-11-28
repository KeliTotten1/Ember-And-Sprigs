// Netlify function: POST /api/stripe-webhook (Stripe calls this after each payment)
import { handleStripeWebhook } from "../../lib/inventory.js";
import { netlifyStore } from "../../lib/blob-store.js";

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const raw = await req.text();
  const { status, json } = await handleStripeWebhook(netlifyStore(), raw, req.headers.get("stripe-signature"));
  return Response.json(json, { status });
};

export const config = { path: "/api/stripe-webhook" };
