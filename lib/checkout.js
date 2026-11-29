// Builds a Stripe Checkout Session from the cart. Used by the local dev
// server, the Vercel function and the Netlify function.
// Card details are entered on Stripe's own page: this site never sees them.
import Stripe from "stripe";
import config from "../public/store.config.js";
import { priceCart, shippingCents } from "../public/js/pricing.js";
import { inventoryItems, readCounts, stockKey } from "./inventory.js";

export class CheckoutError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

let stripeClient;
function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || key.includes("replace_me")) {
    throw new CheckoutError(
      "Checkout isn't set up yet: add STRIPE_SECRET_KEY (see README).",
      500
    );
  }
  stripeClient ??= new Stripe(key);
  return stripeClient;
}

export function buildSessionParams(body, origin) {
  const { items, fulfillment } = body || {};
  const cart = priceCart(items, config);
  if (cart.lines.length === 0) throw new CheckoutError("Your cart is empty.");

  const method = fulfillment === "pickup" ? "pickup" : "shipping";
  const f = config.fulfillment;
  if (!f[method].enabled) throw new CheckoutError("That delivery option isn't available.");

  const siteUrl = (process.env.SITE_URL || origin || "").replace(/\/$/, "");
  const currency = config.currency;

  const params = {
    mode: "payment",
    line_items: cart.lines.map((l) => ({
      quantity: l.qty,
      price_data: {
        currency,
        unit_amount: l.unitCents,
        product_data: {
          name: l.type === "pot" ? `${l.name} Simmer Pot (${l.variant})` : l.style ? `${l.name} – ${l.variant}` : l.name,
          ...(l.discounted ? { description: "Bundle price applied" } : {}),
          metadata: { product_id: l.id, size: l.size || "", style: l.style || "" },
        },
      },
    })),
    metadata: {
      fulfillment: method,
      pot_count: String(cart.potCount),
      bundle_applied: String(cart.bundleActive),
    },
    // Copied onto the payment so the Stripe Payments list shows how the
    // order is fulfilled without opening the checkout session.
    payment_intent_data: {
      description: method === "pickup" ? "LOCAL PICKUP order" : "SHIP order",
      metadata: { fulfillment: method, pot_count: String(cart.potCount) },
    },
    success_url: `${siteUrl}/success.html?session_id={CHECKOUT_SESSION_ID}${method === "pickup" ? "&pickup=1" : ""}`,
    cancel_url: `${siteUrl}/shop.html?checkout=cancelled`,
  };

  if (method === "shipping") {
    params.shipping_address_collection = { allowed_countries: f.shipping.allowedCountries };
    params.shipping_options = [
      {
        shipping_rate_data: {
          type: "fixed_amount",
          display_name: f.shipping.label,
          fixed_amount: { amount: shippingCents(cart.subtotalCents, config), currency },
          delivery_estimate: {
            minimum: { unit: "business_day", value: f.shipping.deliveryEstimate.min },
            maximum: { unit: "business_day", value: f.shipping.deliveryEstimate.max },
          },
        },
      },
    ];
  } else {
    params.phone_number_collection = { enabled: true };
    params.custom_text = {
      submit: {
        message: `Local pickup in ${f.pickup.location}. ${f.pickup.instructions}`.slice(0, 1200),
      },
    };
  }

  if (config.madeToOrder?.note && method === "shipping") {
    params.custom_text = { submit: { message: config.madeToOrder.note.slice(0, 1200) } };
  }
  if (config.madeToOrder?.note && method === "pickup") {
    params.custom_text.submit.message = `${config.madeToOrder.note} ${params.custom_text.submit.message}`.slice(0, 1200);
  }

  if (config.giftNote.enabled) {
    params.custom_fields = [
      {
        key: "gift_note",
        label: { type: "custom", custom: "Gift note (optional)" },
        type: "text",
        optional: true,
        text: { maximum_length: Math.min(config.giftNote.maxLength, 255) },
      },
    ];
  }

  // On-site (embedded) checkout: Stripe's form shows inside our checkout
  // page and sends the shopper to return_url when they've paid.
  if (body?.embedded) {
    params.ui_mode = "embedded_page";
    params.return_url = params.success_url;
    delete params.success_url;
    delete params.cancel_url;
  }

  return params;
}

/** Stop checkout if a stock-tracked item (like a Crockpot set) is sold out. */
export async function checkStock(body, store) {
  if (!store) return;
  const tracked = new Map(inventoryItems().map((i) => [i.key, i.label]));
  if (tracked.size === 0) return;
  let counts;
  try { counts = await readCounts(store); } catch (err) {
    console.error("Stock check skipped:", err.message);
    return;
  }
  const wanted = {};
  for (const l of priceCart(body?.items, config).lines) {
    const key = stockKey({ product_id: l.id, size: l.size, style: l.style });
    if (tracked.has(key)) wanted[key] = (wanted[key] || 0) + l.qty;
  }
  for (const [key, qty] of Object.entries(wanted)) {
    const have = counts[key] ?? 0;
    if (qty > have) {
      throw new CheckoutError(
        have === 0
          ? `Sorry, ${tracked.get(key)} is sold out. Please remove it from your cart.`
          : `Sorry, only ${have} ${tracked.get(key)} left. Please lower the quantity.`,
        409
      );
    }
  }
}

export async function createCheckoutSession(body, origin, store) {
  const params = buildSessionParams(body, origin);
  await checkStock(body, store);
  const session = await getStripe().checkout.sessions.create(params);
  return params.ui_mode === "embedded_page" ? { clientSecret: session.client_secret } : { url: session.url };
}

// Shared request handling so every host behaves the same way.
export async function handleCheckout(body, origin, store) {
  try {
    const result = await createCheckoutSession(body, origin, store);
    return { status: 200, json: result };
  } catch (err) {
    const status = err instanceof CheckoutError ? err.status : 502;
    if (!(err instanceof CheckoutError)) console.error("Stripe error:", err.message);
    const message =
      err instanceof CheckoutError ? err.message : "We couldn't start checkout. Please try again.";
    return { status, json: { error: message } };
  }
}
