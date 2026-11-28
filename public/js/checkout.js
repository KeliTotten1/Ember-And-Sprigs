// On-site checkout: shows Stripe's secure payment form inside this page.
// If anything goes wrong loading it, shoppers can still pay on Stripe's
// own checkout page (the original flow).
import config from "../store.config.js";
import { getCheckoutState, startHostedCheckout, openCart } from "./cart.js";

const STRIPE_JS = "https://js.stripe.com/endive/stripe.js";
const statusEl = document.getElementById("checkout-status");
const errorBox = document.getElementById("checkout-error");
const errorText = document.getElementById("checkout-error-text");
const metaEl = document.getElementById("checkout-meta");

function showError(message, { offerHosted = true } = {}) {
  statusEl.hidden = true;
  errorText.textContent = message;
  document.getElementById("checkout-hosted").hidden = !offerHosted;
  errorBox.hidden = false;
}

function loadStripeJs() {
  if (window.Stripe) return Promise.resolve(window.Stripe);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = STRIPE_JS;
    s.onload = () => (window.Stripe ? resolve(window.Stripe) : reject(new Error("Stripe.js missing")));
    s.onerror = () => reject(new Error("Couldn't load Stripe.js"));
    document.head.appendChild(s);
  });
}

function describe({ items, fulfillment }) {
  const n = items.reduce((t, i) => t + i.qty, 0);
  const how = fulfillment === "pickup" ? `Local pickup in ${config.fulfillment.pickup.location}` : "Shipping";
  metaEl.innerHTML = `${n} item${n === 1 ? "" : "s"} · ${how} · <button type="button" class="link-btn" id="edit-cart">Edit cart</button>`;
  document.getElementById("edit-cart").addEventListener("click", () => openCart());
}

async function start() {
  document.getElementById("checkout-hosted").addEventListener("click", (e) => startHostedCheckout(e.currentTarget));
  const state = getCheckoutState();
  if (!state.items.length) {
    showError("Your cart is empty. Add a blend or two, then come back to check out.", { offerHosted: false });
    return;
  }
  describe(state);
  if (!config.stripe?.publishableKey) return startHostedCheckout();

  let StripeCtor;
  try {
    StripeCtor = await loadStripeJs();
  } catch {
    showError("The payment form didn't load. You can still pay securely on Stripe's page.");
    return;
  }

  const fetchClientSecret = async () => {
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...state, embedded: true }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.clientSecret) {
      const err = new Error(data.error || "We couldn't start checkout. Please try again.");
      err.fromServer = res.status < 500 || res.status === 409;
      throw err;
    }
    return data.clientSecret;
  };

  try {
    const stripe = StripeCtor(config.stripe.publishableKey);
    // Get the session first so problems (like a sold-out item) show clearly.
    const secret = await fetchClientSecret();
    const checkout = await stripe.createEmbeddedCheckoutPage({ fetchClientSecret: async () => secret });
    checkout.mount("#checkout");
    statusEl.hidden = true;
    // If the cart or delivery choice changes, start over with the new order.
    document.addEventListener("es-cart-change", () => location.reload(), { once: true });
  } catch (err) {
    const soldOutOrCart = err.fromServer && /sold out|left|empty|delivery/i.test(err.message);
    showError(err.message, { offerHosted: !soldOutOrCart });
  }
}

start();
