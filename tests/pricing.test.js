import { test } from "node:test";
import assert from "node:assert/strict";
import storeConfig from "../public/store.config.js";

// Bundle rules are tested with the deal switched on, whatever the live setting.
const config = { ...storeConfig, bundle: { ...storeConfig.bundle, enabled: true } };
import { priceCart } from "../public/js/pricing.js";

const pot = (id, size, qty) => ({ type: "pot", id, size, qty });
const gift = (id, qty) => ({ type: "gift", id, qty });

test("1 Large + 1 Mini: regular prices, needs 2 more of a size", () => {
  const c = priceCart([pot("sweater-weather", "large", 1), pot("spiced-apple-pie", "mini", 1)], config);
  assert.equal(c.subtotalCents, 1500);
  assert.equal(c.bundleActive, false);
  assert.equal(c.potsToBundle, 2);
});

test("mixing sizes doesn't count: 2 Large + 1 Mini stays full price", () => {
  const c = priceCart([pot("sweater-weather", "large", 2), pot("spiced-apple-pie", "mini", 1)], config);
  assert.equal(c.bundleActive, false);
  assert.equal(c.subtotalCents, 2500);
  assert.equal(c.potsToBundle, 1);
});

test("3 Larges, any scents: Larges $8.50 each", () => {
  const c = priceCart([pot("sweater-weather", "large", 2), pot("spiced-apple-pie", "large", 1)], config);
  assert.equal(c.bundleActive, true);
  assert.equal(c.subtotalCents, 850 * 3);
});

test("3 Minis: Minis $4 each", () => {
  const c = priceCart([pot("sweater-weather", "mini", 1), pot("gingerbread-kisses", "mini", 2)], config);
  assert.equal(c.subtotalCents, 400 * 3);
});

test("3 Larges + 2 Minis: only the Larges get the bundle price", () => {
  const c = priceCart([pot("sweater-weather", "large", 3), pot("spiced-apple-pie", "mini", 2)], config);
  assert.equal(c.subtotalCents, 850 * 3 + 500 * 2);
  assert.equal(c.savingsCents, 450);
});

test("gift sets don't count toward 3 and are never discounted", () => {
  const c = priceCart([pot("sweater-weather", "large", 2), gift("gift-set-mini", 3)], config);
  assert.equal(c.bundleActive, false); // 2 Larges + gift sets: no bundle
  assert.equal(c.subtotalCents, 2000 + 6000);
  const c2 = priceCart([pot("sweater-weather", "mini", 3), gift("gift-set-mini", 1)], config);
  assert.equal(c2.bundleActive, true);
  assert.equal(c2.subtotalCents, 1200 + 2000);
});

test("unknown products, sizes and bad quantities are ignored", () => {
  const c = priceCart([pot("nope", "large", 1), pot("sweater-weather", "huge", 1), pot("sweater-weather", "large", -2), gift("x", 1)], config);
  assert.equal(c.lines.length, 0);
  assert.equal(c.subtotalCents, 0);
});

test("gift set styles: valid style kept and priced, missing or unknown style dropped", () => {
  const c = priceCart([
    { type: "gift", id: "crocpot-gift-set", style: "woodland-green", qty: 1 },
    { type: "gift", id: "crocpot-gift-set", style: "comfort-white", qty: 2 },
    { type: "gift", id: "crocpot-gift-set", qty: 1 },
    { type: "gift", id: "crocpot-gift-set", style: "purple", qty: 1 },
  ], config);
  assert.equal(c.lines.length, 2);
  assert.equal(c.subtotalCents, 4800 * 3);
  assert.notEqual(c.lines[0].key, c.lines[1].key);
  assert.match(c.lines[0].variant, /Forest Green/);
  assert.equal(c.potCount, 0);
});

test("with the bundle switched off, 3+ pots stay full price", () => {
  const off = { ...storeConfig, bundle: { ...storeConfig.bundle, enabled: false } };
  const c = priceCart([pot("sweater-weather", "large", 3)], off);
  assert.equal(c.bundleActive, false);
  assert.equal(c.subtotalCents, 3000);
  assert.equal(c.potsToBundle, 0);
});
