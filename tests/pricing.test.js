import { test } from "node:test";
import assert from "node:assert/strict";
import config from "../public/store.config.js";
import { priceCart } from "../public/js/pricing.js";

const pot = (id, size, qty) => ({ type: "pot", id, size, qty });
const gift = (id, qty) => ({ type: "gift", id, qty });

test("2 pots: regular prices, needs 1 more", () => {
  const c = priceCart([pot("sweater-weather", "large", 1), pot("winter-solstice", "mini", 1)], config);
  assert.equal(c.subtotalCents, 1500);
  assert.equal(c.bundleActive, false);
  assert.equal(c.potsToBundle, 1);
});

test("3 pots any mix: Large $8.50, Mini $4", () => {
  const c = priceCart([pot("sweater-weather", "large", 2), pot("winter-solstice", "mini", 1)], config);
  assert.equal(c.bundleActive, true);
  assert.equal(c.subtotalCents, 850 * 2 + 400);
  assert.equal(c.savingsCents, 2500 - 2100);
});

test("gift sets don't count toward 3 and are never discounted", () => {
  const c = priceCart([pot("sweater-weather", "large", 2), gift("gift-set-mini", 3)], config);
  assert.equal(c.bundleActive, false);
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
