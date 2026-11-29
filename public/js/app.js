// Shared on every page: header, footer and the Simmer Pot cart.
import config from "../store.config.js";
import { initCart } from "./cart.js";

const LOGO = `<img class="logo-mark" src="/images/logo.png" alt="" width="44" height="44">`;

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
        <p style="margin-top:.75rem">Homemade simmer pot blends, dried and blended by hand.${pickup.enabled ? ` Local pickup in ${pickup.location}.` : ""}</p>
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

// Visitor counter (shown on /admin.html). No cookies, nothing personal.
// The owner's own browser is skipped once they've opened the admin page.
try {
  if (!localStorage.getItem("es-owner") && location.protocol.startsWith("http")) {
    const today = new Date().toDateString();
    const newVisitor = localStorage.getItem("es-visit-day") !== today;
    localStorage.setItem("es-visit-day", today);
    const path = location.pathname;
    navigator.sendBeacon?.("/api/visit", JSON.stringify({ path, newVisitor }));
  }
} catch { /* never break the page */ }
