import config from "../store.config.js";
import { scentCard, wireCards } from "./products.js";
import { formatMoney } from "./pricing.js";

const m = (d) => formatMoney(Math.round(d * 100));
const featured = document.getElementById("featured-grid");
featured.innerHTML = config.scents.slice(0, 3).map((s) => scentCard(s, { withId: false })).join("");
wireCards(featured);


const { large, mini } = config.sizes;
document.querySelectorAll("[data-price-large]").forEach((el) => (el.textContent = m(large.price)));
document.querySelectorAll("[data-price-mini]").forEach((el) => (el.textContent = m(mini.price)));
const bt = document.getElementById("bundle-text");
if (config.bundle.enabled) {
  bt.innerHTML = `<strong>Bundle any ${config.bundle.minPots}:</strong> mix and match ${config.bundle.minPots} or more blends and Large drops to ${m(large.bundlePrice)}, Mini to ${m(mini.bundlePrice)}.`;
} else document.getElementById("bundle-banner").hidden = true;
