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


if (new URLSearchParams(location.search).get("checkout") === "cancelled") {
  const n = document.getElementById("cancel-notice");
  n.hidden = false;
}

const made = document.querySelector("[data-made-to-order]");
if (made) { if (config.madeToOrder?.note) made.textContent = config.madeToOrder.note; else made.hidden = true; }
