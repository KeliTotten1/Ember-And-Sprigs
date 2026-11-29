import config from "../store.config.js";
import { formatMoney } from "./pricing.js";

const m = (d) => formatMoney(Math.round(d * 100));


const { large, mini } = config.sizes;
document.querySelectorAll("[data-price-large]").forEach((el) => (el.textContent = m(large.price)));
document.querySelectorAll("[data-price-mini]").forEach((el) => (el.textContent = m(mini.price)));
