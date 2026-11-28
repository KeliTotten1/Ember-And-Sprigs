// The Simmer Pot cart: saved cart state, the header pot button and the
// slide-out drawer. Loaded on every page by app.js.
import config from "../store.config.js";
import { priceCart, shippingCents, formatMoney, itemKey } from "./pricing.js";
import { miniPotSvg, bigPotSvg } from "./art.js";

const STORAGE_KEY = "ember-sprigs-cart-v1";
const FULFILL_KEY = "ember-sprigs-fulfillment";
let items = load();
let lastIngredientCount = null;
let lastFocus = null;

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return priceCart(parsed, config).lines.map(({ type, id, size, style, qty }) => ({ type, id, size, style, qty }));
  } catch {
    return [];
  }
}
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch { /* private mode */ }
  document.dispatchEvent(new CustomEvent("es-cart-change"));
}
function getFulfillment() {
  const saved = (() => { try { return localStorage.getItem(FULFILL_KEY); } catch { return null; } })();
  const { pickup, shipping } = config.fulfillment;
  if (saved === "pickup" && pickup.enabled) return "pickup";
  if (saved === "shipping" && shipping.enabled) return "shipping";
  return shipping.enabled ? "shipping" : "pickup";
}

/* ---------- Public API ---------- */
export function addToCart(item, qty = 1) {
  const key = itemKey(item);
  const existing = items.find((i) => itemKey(i) === key);
  if (existing) existing.qty = Math.min(existing.qty + qty, 50);
  else items.push({ type: item.type, id: item.id, size: item.size, style: item.style, qty });
  save();
  render({ bump: true });
  const before = priceCart(items.map((i) => (itemKey(i) === key ? { ...i, qty: i.qty - qty } : i)), config);
  const after = priceCart(items, config);
  const activeNames = (c) => c.bundleSizes.filter((x) => x.active).map((x) => x.size);
  const unlockedNow = activeNames(after).some((sz) => !activeNames(before).includes(sz));
  const name = productName(item);
  toast(unlockedNow ? `Added ${name}. Bundle price unlocked! 🎉` : `Added ${qty} × ${name} to your pot`);
}

function setQty(key, qty) {
  items = items
    .map((i) => (itemKey(i) === key ? { ...i, qty: Math.max(0, Math.min(qty, 50)) } : i))
    .filter((i) => i.qty > 0);
  save();
  render();
}

function productName(item) {
  if (item.type === "gift") {
    const gift = config.giftSets.find((g) => g.id === item.id);
    const style = gift?.styles?.find((st) => st.id === item.style);
    return `${gift?.name ?? "Gift set"}${style ? ` (${style.label})` : ""}`;
  }
  const scent = config.scents.find((s) => s.id === item.id);
  return `${scent?.name ?? "Simmer pot"} (${config.sizes[item.size]?.label ?? ""})`;
}

/* ---------- Ingredients that go into the pot ---------- */
function ingredientList() {
  const out = [];
  for (const i of items) {
    const product = i.type === "gift" ? config.giftSets.find((g) => g.id === i.id) : config.scents.find((s) => s.id === i.id);
    const art = product?.art?.length ? product.art : ["orange"];
    const perUnit = i.type === "pot" && i.size === "large" ? 2 : 1;
    for (let n = 0; n < i.qty * perUnit; n++) out.push(art[n % art.length]);
  }
  return out;
}

function potMood(cart) {
  if (cart.itemCount === 0) return { steam: 0, fill: 0, flame: 0 };
  const min = config.bundle.minPots;
  const best = Math.max(0, ...cart.bundleSizes.map((x) => x.count));
  const progress = config.bundle.enabled ? Math.min(best / min, 1) : 1;
  const steam = cart.bundleActive ? 3 : best >= min - 1 ? 2 : 1;
  return { steam, fill: Math.min(cart.itemCount / (min * 2), 1), flame: 0.4 + progress * 0.6 };
}

function meterMessage(cart) {
  const { minPots, enabled } = config.bundle;
  if (!enabled) return { text: cart.itemCount ? "Your pot is simmering nicely." : "Your pot is empty.", pct: cart.itemCount ? 100 : 0 };
  const sizes = cart.bundleSizes;
  const plural = (n, label) => `${n} ${label}${n === 1 ? "" : "s"}`;
  const best = Math.max(0, ...sizes.map((x) => x.count));
  const pct = Math.round(Math.min(best / minPots, 1) * 100);
  const unlocked = sizes.filter((x) => x.active);
  const started = sizes.filter((x) => x.count > 0 && !x.active).sort((a, b) => a.need - b.need);
  const parts = [];
  if (unlocked.length) {
    parts.push(`Bundle price unlocked: ${unlocked.map((x) => `${x.label}s ${formatMoney(x.bundlePrice * 100)}`).join(", ")}!`);
  }
  if (started.length) {
    const x = started[0];
    parts.push(`Add ${plural(x.need, `more ${x.label}`)} to get the ${x.label} bundle price.`);
  }
  if (!parts.length) {
    const names = sizes.map((x) => `${minPots} ${x.label}s`).join(" or ");
    parts.push(`Add ${names} to unlock the bundle price!`);
  }
  return { text: parts.join(" "), pct: unlocked.length ? 100 : pct, unlocked: unlocked.length > 0 };
}

/* ---------- Rendering ---------- */
function render({ bump = false } = {}) {
  const cart = priceCart(items, config);
  const ingredients = ingredientList();
  const mood = potMood(cart);
  const newCount = lastIngredientCount === null ? 0 : Math.max(0, ingredients.length - lastIngredientCount);
  lastIngredientCount = ingredients.length;

  // Header pot button
  document.querySelectorAll("[data-cart-button]").forEach((btn) => {
    btn.querySelector("[data-pot-art]").innerHTML = miniPotSvg(ingredients, mood.steam);
    const count = btn.querySelector(".pot-count");
    count.textContent = cart.itemCount;
    count.classList.toggle("has-items", cart.itemCount > 0);
    btn.setAttribute("aria-label", `Open your simmer pot cart, ${cart.itemCount} item${cart.itemCount === 1 ? "" : "s"}`);
    if (bump) { btn.classList.remove("bump"); void btn.offsetWidth; btn.classList.add("bump"); }
  });

  const drawer = document.getElementById("cart-drawer");
  if (!drawer) return;
  const meter = meterMessage(cart);
  drawer.querySelector("[data-big-pot]").innerHTML = `
    ${bigPotSvg({ ingredients, fill: mood.fill, steamLevel: mood.steam, newCount, flame: mood.flame })}
    <div class="pot-meter ${meter.unlocked ? "unlocked" : ""}">
      <div>${meter.text}</div>
      <div class="pot-meter-bar" role="progressbar" aria-label="Bundle progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${meter.pct}"><span style="width:${meter.pct}%"></span></div>
    </div>`;
  drawer.querySelector("[data-meter-live]").textContent = meter.text;

  const linesEl = drawer.querySelector("[data-cart-lines]");
  const emptyEl = drawer.querySelector("[data-cart-empty]");
  const footEl = drawer.querySelector(".drawer-foot");
  emptyEl.hidden = cart.lines.length > 0;
  footEl.hidden = cart.lines.length === 0;
  drawer.querySelector("[data-cart-details]").hidden = cart.lines.length === 0;
  linesEl.innerHTML = cart.lines
    .map(
      (l) => `
    <li class="cart-line">
      <div>
        <h3>${l.name}</h3>
        <div class="variant">${l.type === "pot" ? `${l.variant} simmer pot` : l.style ? `${l.variant} · gift set` : config.bundle.enabled ? "Gift set · not part of bundle" : "Gift set"}</div>
      </div>
      <div class="price">
        ${l.discounted ? `<s aria-label="was">${formatMoney(l.regularUnitCents * l.qty)}</s><span class="deal">${formatMoney(l.lineCents)}</span>` : formatMoney(l.lineCents)}
      </div>
      <div class="stepper" role="group" aria-label="Quantity for ${l.name} ${l.variant}">
        <button type="button" data-dec="${l.key}" aria-label="One fewer">−</button>
        <output aria-live="polite">${l.qty}</output>
        <button type="button" data-inc="${l.key}" aria-label="One more">+</button>
      </div>
      <button type="button" class="remove-btn" data-remove="${l.key}">Remove</button>
    </li>`
    )
    .join("");

  const fulfillment = getFulfillment();
  const ship = fulfillment === "shipping" ? shippingCents(cart.subtotalCents, config) : 0;
  drawer.querySelector("[data-subtotal]").textContent = formatMoney(cart.subtotalCents);
  const savingsRow = drawer.querySelector("[data-savings-row]");
  savingsRow.hidden = cart.savingsCents <= 0;
  drawer.querySelector("[data-savings]").textContent = `−${formatMoney(cart.savingsCents)}`;
  drawer.querySelector("[data-shipping]").textContent =
    fulfillment === "pickup" ? "Free" : ship === 0 ? "Free" : formatMoney(ship);
  drawer.querySelector("[data-total]").textContent = formatMoney(cart.subtotalCents + ship);
  drawer.querySelectorAll('input[name="fulfillment"]').forEach((r) => { r.checked = r.value === fulfillment; });
}

/* ---------- Drawer markup and behavior ---------- */
function drawerMarkup() {
  const { pickup, shipping } = config.fulfillment;
  const shipNote = shipping.freeOver > 0
    ? `${formatMoney(shipping.flatRate * 100)}, free over ${formatMoney(shipping.freeOver * 100)}`
    : formatMoney(shipping.flatRate * 100);
  return `
  <div class="drawer-backdrop" data-close-cart hidden></div>
  <aside id="cart-drawer" class="drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" hidden>
    <div class="drawer-head">
      <h2 id="cart-title">Your Simmer Pot</h2>
      <button type="button" class="icon-btn" data-close-cart aria-label="Close cart">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
      </button>
    </div>
    <div class="drawer-scroll">
      <div class="big-pot" data-big-pot></div>
      <p class="visually-hidden" aria-live="polite" data-meter-live></p>
      <div class="cart-empty" data-cart-empty>
        <p>Your pot is empty. Toss in a scent or two and watch it start to simmer.</p>
        <a class="btn btn-secondary" href="/shop.html">Browse scents</a>
      </div>
      <ul class="cart-lines" data-cart-lines></ul>
      <div class="cart-details" data-cart-details hidden>
        <fieldset class="fulfill">
          <legend>How should we get it to you?</legend>
          ${shipping.enabled ? `<label><input type="radio" name="fulfillment" value="shipping"><span>${shipping.label} <small>${shipNote} · address entered at checkout</small></span></label>` : ""}
          ${pickup.enabled ? `<label><input type="radio" name="fulfillment" value="pickup"><span>${pickup.label} <small>${pickup.location} · ${pickup.instructions}</small></span></label>` : ""}
        </fieldset>
        <div class="summary-row"><span>Subtotal</span><span data-subtotal></span></div>
        <div class="summary-row savings" data-savings-row hidden><span>Bundle savings</span><span data-savings></span></div>
        <div class="summary-row"><span>Delivery</span><span data-shipping></span></div>
      </div>
    </div>
    <div class="drawer-foot" hidden>
      <div class="summary-row total"><span>Total</span><span data-total></span></div>
      ${config.madeToOrder?.note ? `<p class="made-note made-note--cart">${config.madeToOrder.note}</p>` : ""}
      <p class="error-msg" data-checkout-error role="alert" hidden></p>
      <button type="button" class="btn btn-primary btn-block" data-checkout>Checkout securely</button>
      <p class="fine">${config.giftNote.enabled ? "Add a gift note on the next page. " : ""}Secure payment by Stripe. We never see your card.</p>
    </div>
  </aside>
  <div class="toast" role="status" aria-live="polite" data-toast></div>`;
}

function openDrawer() {
  const drawer = document.getElementById("cart-drawer");
  const backdrop = document.querySelector(".drawer-backdrop");
  lastFocus = document.activeElement;
  document.querySelector("[data-toast]")?.classList.remove("show");
  drawer.hidden = false; backdrop.hidden = false;
  requestAnimationFrame(() => { drawer.classList.add("open"); backdrop.classList.add("open"); });
  document.body.style.overflow = "hidden";
  drawer.querySelector("[data-close-cart]").focus();
}
function closeDrawer() {
  const drawer = document.getElementById("cart-drawer");
  const backdrop = document.querySelector(".drawer-backdrop");
  if (drawer.hidden) return;
  drawer.classList.remove("open"); backdrop.classList.remove("open");
  document.body.style.overflow = "";
  setTimeout(() => { drawer.hidden = true; backdrop.hidden = true; }, 300);
  lastFocus?.focus?.();
}
export { openDrawer as openCart };

let toastTimer;
function toast(message) {
  const el = document.querySelector("[data-toast]");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

/** What the on-site checkout page needs to start a payment. */
export function getCheckoutState() {
  return { items: items.map((i) => ({ ...i })), fulfillment: getFulfillment() };
}

async function checkout(button) {
  // With a publishable key set, pay on our own checkout page.
  if (config.stripe?.publishableKey) {
    if (location.pathname.endsWith("/checkout.html")) location.reload();
    else window.location.href = "/checkout.html";
    return;
  }
  return startHostedCheckout(button);
}

/** Send the shopper to Stripe's own checkout page. */
export async function startHostedCheckout(button) {
  const errorEl = document.querySelector("[data-checkout-error]");
  if (!button) button = document.querySelector("[data-checkout]");
  errorEl.hidden = true;
  button.disabled = true;
  const original = button.textContent;
  button.textContent = "Heading to checkout…";
  try {
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, fulfillment: getFulfillment() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) throw new Error(data.error || "We couldn't start checkout. Please try again.");
    window.location.href = data.url;
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.hidden = false;
    button.disabled = false;
    button.textContent = original;
  }
}

export function clearCart() {
  items = [];
  save();
  render();
}

export function initCart() {
  document.body.insertAdjacentHTML("beforeend", drawerMarkup());
  const drawer = document.getElementById("cart-drawer");

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, [data-close-cart], [data-cart-button]");
    if (!t) return;
    if (t.matches("[data-cart-button]")) return openDrawer();
    if (t.matches("[data-close-cart]")) return closeDrawer();
    const line = (k) => items.find((i) => itemKey(i) === k);
    if (t.dataset.inc) return setQty(t.dataset.inc, line(t.dataset.inc).qty + 1);
    if (t.dataset.dec) return setQty(t.dataset.dec, line(t.dataset.dec).qty - 1);
    if (t.dataset.remove) return setQty(t.dataset.remove, 0);
    if (t.matches("[data-checkout]")) return checkout(t);
  });
  drawer.addEventListener("change", (e) => {
    if (e.target.name === "fulfillment") {
      try { localStorage.setItem(FULFILL_KEY, e.target.value); } catch { /* ignore */ }
      render();
      document.dispatchEvent(new CustomEvent("es-cart-change"));
    }
  });
  document.addEventListener("keydown", (e) => {
    if (drawer.hidden) return;
    if (e.key === "Escape") return closeDrawer();
    if (e.key === "Tab") {
      const focusables = [...drawer.querySelectorAll("button:not([disabled]), a[href], input")].filter((el) => el.offsetParent !== null);
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  // Keep tabs in sync if the cart changes in another tab.
  window.addEventListener("storage", (e) => { if (e.key === STORAGE_KEY) { items = load(); render(); } });
  render();
}
