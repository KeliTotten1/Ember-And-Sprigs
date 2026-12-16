import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSessionParams, handleCheckout } from "../lib/checkout.js";

const items = [
  { type: "pot", id: "sweater-weather", size: "large", qty: 2 },
  { type: "pot", id: "christmas-tree-farm", size: "mini", qty: 1 },
  { type: "gift", id: "gift-set-mini", qty: 1 },
];

test("shipping order: mixed sizes at full price, address collection, flat rate, gift note", () => {
  const p = buildSessionParams({ items, fulfillment: "shipping" }, "http://localhost:3000");
  // 2 Large + 1 Mini: mixed sizes, so no bundle price
  const expected = [1000, 500, 2000];
  assert.deepEqual(p.line_items.map((l) => l.price_data.unit_amount), expected);
  assert.ok(p.shipping_address_collection);
  assert.equal(p.shipping_options[0].shipping_rate_data.fixed_amount.amount, 1200);
  assert.equal(p.custom_fields[0].key, "gift_note");
  assert.match(p.success_url, /^http:\/\/localhost:3000\/success\.html/);
});

test("pickup order: no address or shipping charge", () => {
  const p = buildSessionParams({ items, fulfillment: "pickup" }, "http://x");
  assert.equal(p.shipping_address_collection, undefined);
  assert.equal(p.shipping_options, undefined);
  assert.equal(p.metadata.fulfillment, "pickup");
});

test("client-sent prices are ignored", () => {
  const p = buildSessionParams({ items: [{ type: "pot", id: "sweater-weather", size: "large", qty: 1, price: 0.01 }] }, "http://x");
  assert.equal(p.line_items[0].price_data.unit_amount, 1000);
});

test("empty cart and missing key give friendly errors", async () => {
  assert.equal((await handleCheckout({ items: [] }, "http://x")).status, 400);
  delete process.env.STRIPE_SECRET_KEY;
  const r = await handleCheckout({ items }, "http://x");
  assert.equal(r.status, 500);
  assert.match(r.json.error, /STRIPE_SECRET_KEY/);
});

test("styled gift set shows its style on the Stripe line", () => {
  const p = buildSessionParams({ items: [{ type: "gift", id: "crocpot-gift-set", style: "comfort-white", qty: 1 }], fulfillment: "pickup" }, "http://x");
  assert.match(p.line_items[0].price_data.product_data.name, /Crockpot Gift Set – Winter White/);
  assert.equal(p.line_items[0].price_data.unit_amount, 4800);
});

test("embedded checkout: on-site form with a return page", () => {
  const p = buildSessionParams({ items, fulfillment: "pickup", embedded: true }, "https://emberandsprigs.com");
  assert.equal(p.ui_mode, "embedded_page");
  assert.match(p.return_url, /^https:\/\/emberandsprigs\.com\/success\.html\?session_id=\{CHECKOUT_SESSION_ID\}&pickup=1$/);
  assert.equal(p.success_url, undefined);
  assert.equal(p.cancel_url, undefined);
  assert.ok(p.phone_number_collection.enabled);
});
