import config from "../store.config.js";
import { scentCard, giftCard, wireCards } from "./products.js";
import { formatMoney } from "./pricing.js";

const m = (d) => formatMoney(Math.round(d * 100));
const scentGrid = document.getElementById("scent-grid");
const giftGrid = document.getElementById("gift-grid");
scentGrid.innerHTML = config.scents.map((s) => scentCard(s)).join("");
giftGrid.innerHTML = config.giftSets.map(giftCard).join("");
wireCards(scentGrid);
wireCards(giftGrid);

const { large, mini } = config.sizes;
const bundleText = document.getElementById("bundle-text");
if (config.bundle.enabled) {
  bundleText.innerHTML = `<strong>Bundle any ${config.bundle.minPots}:</strong> mix and match ${config.bundle.minPots} or more blends and Large drops to ${m(large.bundlePrice)}, Mini to ${m(mini.bundlePrice)}. Gift sets aren't included.`;
} else {
  document.getElementById("bundle-banner").hidden = true;
}

if (new URLSearchParams(location.search).get("checkout") === "cancelled") {
  const n = document.getElementById("cancel-notice");
  n.hidden = false;
}

const made = document.querySelector("[data-made-to-order]");
if (made) { if (config.madeToOrder?.note) made.textContent = config.madeToOrder.note; else made.hidden = true; }
