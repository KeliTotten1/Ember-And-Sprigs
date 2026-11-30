import { test } from "node:test";
import assert from "node:assert/strict";
import { firstName, buildThankYou, sendThankYou } from "../lib/thank-you.js";

function memStore() {
  const m = new Map();
  return { getJSON: async (k) => m.get(k) ?? null, setJSON: async (k, v) => void m.set(k, v) };
}

const lines = [
  { quantity: 2, description: "Sweater Weather Simmer Pot (Mini)" },
  { quantity: 1, description: "Crockpot Simmer Pot Gift Set – Comfort White" },
];
const session = (fulfillment, name = "cheryl b buck") => ({
  id: `cs_${fulfillment}`,
  metadata: { fulfillment },
  customer_details: { name, email: "buyer@example.com" },
});

test("first name from the Stripe name", () => {
  assert.equal(firstName("cheryl b buck"), "Cheryl");
  assert.equal(firstName("  Heidi Wise "), "Heidi");
  assert.equal(firstName(""), "");
  assert.equal(firstName(undefined), "");
});

test("pickup email: first name, items, picked up, Keli, website", () => {
  const m = buildThankYou(session("pickup"), lines);
  assert.equal(m.to, "buyer@example.com");
  assert.equal(m.subject, "Thank you for your order from Ember & Sprigs!");
  assert.match(m.text, /^Hi Cheryl,/);
  assert.match(m.text, /- 2 × Sweater Weather Simmer Pot \(Mini\)/);
  assert.match(m.text, /- 1 × Crockpot Simmer Pot Gift Set – Comfort White/);
  assert.match(m.text, /processing time is 5-7 days/);
  assert.match(m.text, /ready to be picked up/);
  assert.doesNotMatch(m.text, /shipped/);
  assert.match(m.text, /info@emberandsprigs\.com/);
  assert.match(m.text, /emberandsprigs\.com/);
  assert.match(m.text, /Warmly,\nKeli\nEmber & Sprigs$/);
  assert.match(m.html, /<a href="https:\/\/emberandsprigs\.com">emberandsprigs\.com<\/a>/);
  assert.match(m.html, /Ember &amp; Sprigs/);
});

test("shipping email says shipped", () => {
  const m = buildThankYou(session("shipping"), lines);
  assert.match(m.text, /as soon as your order has shipped/);
  assert.doesNotMatch(m.text, /picked up/);
});

test("no name: Hi there. No email: nothing to send", () => {
  assert.match(buildThankYou(session("pickup", ""), lines).text, /^Hi there,/);
  assert.equal(buildThankYou({ id: "x", customer_details: {} }, lines), null);
});

test("customer names can't inject HTML", () => {
  const m = buildThankYou(session("pickup", "<b>Eve</b>"), lines);
  assert.doesNotMatch(m.html, /<b>Eve/);
});

test("sends once per order, and skips quietly when Gmail isn't set up", async () => {
  const store = memStore();
  const sent = [];
  const send = async (msg) => void sent.push(msg);
  assert.equal(await sendThankYou(store, session("pickup"), lines, send), "sent");
  assert.equal(await sendThankYou(store, session("pickup"), lines, send), "skipped: already sent");
  assert.equal(sent.length, 1);
  assert.equal(await sendThankYou(store, session("shipping"), lines, null), "skipped: Gmail not set up");
});

test("a mail error never breaks the order", async () => {
  const store = memStore();
  const r = await sendThankYou(store, session("pickup"), lines, async () => { throw new Error("bad password"); });
  assert.equal(r, "failed: bad password");
  assert.equal(await store.getJSON("emailed/cs_pickup"), null); // not marked as sent
});

test("paid order webhook sends the thank-you", async () => {
  const { default: Stripe } = await import("stripe");
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
  process.env.STRIPE_SECRET_KEY = "sk_test_x";
  const real = new Stripe("sk_test_x");
  const fake = {
    webhooks: real.webhooks,
    checkout: { sessions: { listLineItems: async () => ({ data: [
      { quantity: 3, description: "Sweater Weather Simmer Pot (Large)", price: { product: { metadata: { product_id: "sweater-weather", size: "large", style: "" } } } },
    ] }) } },
  };
  const obj = { id: "cs_w", payment_status: "paid", metadata: { fulfillment: "shipping" }, customer_details: { name: "Heidi Wise", email: "h@example.com" } };
  const payload = JSON.stringify({ id: "evt_w", type: "checkout.session.completed", data: { object: obj } });
  const sig = real.webhooks.generateTestHeaderString({ payload, secret: "whsec_test" });
  const { handleStripeWebhook } = await import("../lib/inventory.js");
  const sent = [];
  const store = memStore();
  const r = await handleStripeWebhook(store, payload, sig, fake, async (m) => void sent.push(m));
  assert.equal(r.json.email, "sent");
  assert.equal(sent[0].to, "h@example.com");
  assert.match(sent[0].text, /Hi Heidi,[\s\S]*3 × Sweater Weather Simmer Pot \(Large\)[\s\S]*has shipped/);
  await handleStripeWebhook(store, payload, sig, fake, async (m) => void sent.push(m)); // Stripe retry
  assert.equal(sent.length, 1);
});
