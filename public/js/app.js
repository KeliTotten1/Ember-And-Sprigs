// Shared on every page: header, footer and the Simmer Pot cart.
import config from "../store.config.js";
import { initCart } from "./cart.js";

const LOGO = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#f3e8d4"/>
  <path d="M20 8c4 5 7 8 7 13a7 7 0 0 1-14 0c0-3 2-5 3-7 1 3 2 4 4 4-2-3-1-7 0-10z" fill="#c2571a"/>
  <path d="M20 33V22M20 27l-4-3M20 25l4-3" stroke="#6b8f57" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>`;

const NAV = [
  ["/", "Home"],
  ["/shop.html", "Shop"],
  ["/quiz.html", "Find Your Scent"],
  ["/#story", "Our Story"],
  ["/#follow", "Follow Us"],
];

const ICONS = {
  instagram: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/></svg>`,
  facebook: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.9v3h2.6V21z" fill="currentColor"/></svg>`,
};
export function socialLinks(className = "social-links") {
  const s = config.social || {};
  const items = [["instagram", "Instagram"], ["facebook", "Facebook"]]
    .filter(([k]) => s[k])
    .map(([k, label]) => `<a href="${s[k]}" target="_blank" rel="noopener" aria-label="Ember & Sprigs on ${label}">${ICONS[k]}<span>${label}</span></a>`)
    .join("");
  return items ? `<div class="${className}">${items}</div>` : "";
}

function header() {
  const here = location.pathname.replace(/index\.html$/, "");
  const links = NAV.map(([href, label]) =>
    `<a href="${href}"${href === here ? ' aria-current="page"' : ""}>${label}</a>`).join("");
  return `
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="logo" href="/">${LOGO}<span>Ember <span class="amp">&amp;</span> Sprigs</span></a>
      <nav class="nav" aria-label="Main">${links}</nav>
      <div class="header-actions">
        <button type="button" class="pot-button" data-cart-button aria-haspopup="dialog" aria-controls="cart-drawer">
          <span data-pot-art></span><span class="pot-count" aria-hidden="true">0</span>
        </button>
        <button type="button" class="menu-btn" aria-expanded="false" aria-controls="mobile-nav" aria-label="Menu">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
        </button>
      </div>
    </div>
    <nav id="mobile-nav" class="mobile-nav" aria-label="Main">${links}</nav>
  </header>`;
}

function footer() {
  const { pickup } = config.fulfillment;
  return `
  <footer class="site-footer">
    <div class="wrap footer-grid">
      <div>
        <a class="logo" href="/">${LOGO}<span>Ember &amp; Sprigs</span></a>
        <p style="margin-top:.75rem">Homemade stovetop simmer pots, dried and blended by hand.${pickup.enabled ? ` Local pickup in ${pickup.location}.` : ""}</p>
      </div>
      <div><h2 class="visually-hidden">Shop</h2><ul class="footer-links">
        <li><a href="/shop.html">All scents</a></li><li><a href="/shop.html#gift-sets">Gift sets</a></li><li><a href="/quiz.html">Find your scent</a></li></ul></div>
      <div><h2 class="visually-hidden">About</h2><ul class="footer-links">
        <li><a href="/#story">Our story</a></li><li><a href="/#how">How to simmer</a></li></ul>
        ${socialLinks("social-links social-links--footer")}</div>
    </div>
    <div class="wrap"><p style="margin-top:2rem;font-size:.9rem">© ${new Date().getFullYear()} ${config.storeName}</p></div>
  </footer>`;
}

document.body.insertAdjacentHTML("afterbegin", header());
document.body.insertAdjacentHTML("beforeend", footer());
document.querySelectorAll("[data-social]").forEach((el) => (el.innerHTML = socialLinks()));

const menuBtn = document.querySelector(".menu-btn");
const mobileNav = document.getElementById("mobile-nav");
menuBtn.addEventListener("click", () => {
  const open = menuBtn.getAttribute("aria-expanded") === "true";
  menuBtn.setAttribute("aria-expanded", String(!open));
  mobileNav.classList.toggle("open", !open);
});
mobileNav.addEventListener("click", (e) => {
  if (e.target.closest("a")) { menuBtn.setAttribute("aria-expanded", "false"); mobileNav.classList.remove("open"); }
});

initCart();
