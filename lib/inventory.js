// Inventory: how many of each product are made and ready right now.
// The owner sets counts on /admin.html. Each paid order lowers them
// (Stripe webhook). Items at 0 are still sold as made to order.
//
// `store` is any object with async getJSON(key) and setJSON(key, value):
// Netlify Blobs in production, a JSON file for local development.
import { timingSafeEqual, createHash } from "node:crypto";
import Stripe from "stripe";
import config from "../public/store.config.js";
import { sendThankYou } from "./thank-you.js";

const INVENTORY_KEY = "inventory";

/** Every stockable item, in the order the admin page lists them. */
export function inventoryItems(cfg = config) {
  const items = [];
  // Only products marked `trackStock: true` in store.config.js are listed.
  for (const s of cfg.scents.filter((x) => x.trackStock)) {
    for (const [size, info] of Object.entries(cfg.sizes)) {
      items.push({ key: `${s.id}:${size}`, label: `${s.name} (${info.label})`, group: "Blends" });
    }
  }
  for (const g of cfg.giftSets.filter((x) => x.trackStock)) {
    if (g.styles?.length) {
      for (const st of g.styles) items.push({ key: `${g.id}:${st.id}`, label: `${g.name} (${st.label})`, group: "Gift sets" });
    } else {
      items.push({ key: g.id, label: g.name, group: "Gift sets" });
    }
  }
  return items;
}

/** The inventory key for a cart line or Stripe product metadata. */
export function stockKey({ product_id, size, style }, cfg = config) {
  if (cfg.scents.some((s) => s.id === product_id)) return `${product_id}:${size}`;
  return style ? `${product_id}:${style}` : product_id;
}

/** Keep only known keys with whole numbers from 0 to 9999. */
export function cleanCounts(input, cfg = config) {
  const out = {};
  for (const { key } of inventoryItems(cfg)) {
    const n = Math.floor(Number(input?.[key]));
    out[key] = Number.isFinite(n) ? Math.min(Math.max(n, 0), 9999) : 0;
  }
  return out;
}

export async function readCounts(store) {
  return cleanCounts((await store.getJSON(INVENTORY_KEY)) || {});
}

/** Lower counts for sold items, never below 0. */
export function applySale(counts, sold) {
  const next = { ...counts };
  for (const { key, qty } of sold) {
    if (key in next) next[key] = Math.max(0, next[key] - qty);
  }
  return next;
}

export function passwordOk(given) {
  // Ignore stray spaces copied in by accident, on either side.
  const real = (process.env.ADMIN_PASSWORD || "").trim();
  given = String(given || "").trim();
  if (!real || !given) return false;
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(real).digest();
  return timingSafeEqual(a, b);
}

// ---------- request handlers shared by Netlify and the local server ----------

/** GET: public counts for the shop. POST: owner saves counts (password). */
export async function handleInventory(store, { method, body, password }) {
  try {
    if (method === "GET") return { status: 200, json: { counts: await readCounts(store) } };
    if (method !== "POST") return { status: 405, json: { error: "Method not allowed" } };
    if (!process.env.ADMIN_PASSWORD) {
      return { status: 500, json: { error: "Add ADMIN_PASSWORD in your Netlify environment variables first (see README)." } };
    }
    if (!passwordOk(password)) return { status: 401, json: { error: "Wrong password." } };
    if (body?.check) return { status: 200, json: { ok: true, counts: await readCounts(store), items: inventoryItems() } };
    const counts = cleanCounts(body?.counts);
    await store.setJSON(INVENTORY_KEY, counts);
    return { status: 200, json: { ok: true, counts, items: inventoryItems() } };
  } catch (err) {
    console.error("Inventory error:", err.message);
    return { status: 500, json: { error: "Couldn't load inventory. Please try again." } };
  }
}

/** Stripe webhook: on a paid checkout, lower the counts once and thank the customer. */
export async function handleStripeWebhook(store, rawBody, signature, stripeClient, sendEmail) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!secret || !key) return { status: 500, json: { error: "Webhook not set up" } };
  const stripe = stripeClient || new Stripe(key);
  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, secret);
  } catch (err) {
    return { status: 400, json: { error: `Bad signature: ${err.message}` } };
  }
  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") {
    return { status: 200, json: { ignored: event.type } };
  }
  const session = event.data.object;
  if (session.payment_status !== "paid") return { status: 200, json: { waiting: "not paid yet" } };

  const doneKey = `processed/${session.id}`;
  if (await store.getJSON(doneKey)) return { status: 200, json: { duplicate: true } };

  const lines = await stripe.checkout.sessions.listLineItems(session.id, { limit: 100, expand: ["data.price.product"] });
  const sold = lines.data
    .map((li) => ({ meta: li.price?.product?.metadata || {}, qty: li.quantity || 0 }))
    .filter(({ meta }) => meta.product_id)
    .map(({ meta, qty }) => ({ key: stockKey(meta), qty }));

  const counts = applySale(await readCounts(store), sold);
  await store.setJSON(INVENTORY_KEY, counts);
  await store.setJSON(doneKey, { at: new Date().toISOString() });
  const email = await sendThankYou(store, session, lines.data, sendEmail);
  return { status: 200, json: { ok: true, email } };
}
