import { test } from "node:test";
import assert from "node:assert/strict";
import { inventoryItems, stockKey, cleanCounts, applySale, handleInventory } from "../lib/inventory.js";

function memStore() {
  const m = new Map();
  return { getJSON: async (k) => m.get(k) ?? null, setJSON: async (k, v) => void m.set(k, v) };
}

test("lists only products marked trackStock", () => {
  const keys = inventoryItems().map((i) => i.key);
  assert.deepEqual(keys, ["crocpot-gift-set:woodland-green", "crocpot-gift-set:comfort-white", "crocpot-gift-set:silent-night", "glasspot-gift-set"]);
});

test("stock keys match cart lines", () => {
  assert.equal(stockKey({ product_id: "gingerbread-kisses", size: "mini" }), "gingerbread-kisses:mini");
  assert.equal(stockKey({ product_id: "crocpot-gift-set", style: "comfort-white" }), "crocpot-gift-set:comfort-white");
  assert.equal(stockKey({ product_id: "gift-set-mini", style: "" }), "gift-set-mini");
});

test("cleans counts and never goes below zero", () => {
  const c = cleanCounts({ "crocpot-gift-set:woodland-green": "3", "bogus": 5, "crocpot-gift-set:comfort-white": -2 });
  assert.equal(c["crocpot-gift-set:woodland-green"], 3);
  assert.equal(c["crocpot-gift-set:comfort-white"], 0);
  assert.equal(c.bogus, undefined);
  const after = applySale(c, [{ key: "crocpot-gift-set:woodland-green", qty: 5 }]);
  assert.equal(after["crocpot-gift-set:woodland-green"], 0);
});

test("saving needs the admin password", async () => {
  process.env.ADMIN_PASSWORD = "secret-pw";
  const store = memStore();
  const bad = await handleInventory(store, { method: "POST", body: { counts: {} }, password: "nope" });
  assert.equal(bad.status, 401);
  const ok = await handleInventory(store, { method: "POST", body: { counts: { "crocpot-gift-set:comfort-white": 4 } }, password: "secret-pw" });
  assert.equal(ok.status, 200);
  const pub = await handleInventory(store, { method: "GET" });
  assert.equal(pub.json.counts["crocpot-gift-set:comfort-white"], 4);
  delete process.env.ADMIN_PASSWORD;
});

test("paid order webhook lowers counts once", async () => {
  const { default: Stripe } = await import("stripe");
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
  process.env.STRIPE_SECRET_KEY = "sk_test_x";
  const real = new Stripe("sk_test_x");
  const fake = {
    webhooks: real.webhooks,
    checkout: { sessions: { listLineItems: async () => ({ data: [
      { quantity: 2, price: { product: { metadata: { product_id: "crocpot-gift-set", size: "", style: "comfort-white" } } } },
      { quantity: 1, price: { product: { metadata: { product_id: "sweater-weather", size: "large", style: "" } } } },
      { quantity: 1, price: { product: { metadata: { product_id: "crocpot-gift-set", size: "", style: "woodland-green" } } } },
    ] }) } },
  };
  const store = memStore();
  await store.setJSON("inventory", { "crocpot-gift-set:comfort-white": 5, "crocpot-gift-set:woodland-green": 1 });
  const payload = JSON.stringify({ id: "evt_1", type: "checkout.session.completed", data: { object: { id: "cs_1", payment_status: "paid" } } });
  const sig = real.webhooks.generateTestHeaderString({ payload, secret: "whsec_test" });
  const { handleStripeWebhook } = await import("../lib/inventory.js");
  assert.equal((await handleStripeWebhook(store, payload, sig, fake)).status, 200);
  await handleStripeWebhook(store, payload, sig, fake); // Stripe retry: no double count
  const inv = await store.getJSON("inventory");
  assert.equal(inv["crocpot-gift-set:comfort-white"], 3);
  assert.equal(inv["crocpot-gift-set:woodland-green"], 0);
  const bad = await handleStripeWebhook(store, payload, "t=1,v1=bad", fake);
  assert.equal(bad.status, 400);
});

test("checkout stops when a Crockpot color is sold out", async () => {
  const { checkStock } = await import("../lib/checkout.js");
  const store = memStore();
  await store.setJSON("inventory", { "crocpot-gift-set:woodland-green": 1, "crocpot-gift-set:comfort-white": 0 });
  const croc = (style, qty) => ({ items: [{ type: "gift", id: "crocpot-gift-set", style, qty }] });
  await checkStock(croc("woodland-green", 1), store); // ok
  await assert.rejects(checkStock(croc("woodland-green", 2), store), /only 1/);
  await assert.rejects(checkStock(croc("comfort-white", 1), store), /sold out/);
  await checkStock({ items: [{ type: "pot", id: "sweater-weather", size: "large", qty: 9 }] }, store); // blends not tracked
});
