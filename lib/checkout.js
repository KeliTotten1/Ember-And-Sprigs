// Builds a Stripe Checkout Session from the cart. Used by the local dev
// server, the Vercel function and the Netlify function.
// Card details are entered on Stripe's own page: this site never sees them.
import Stripe from "stripe";
import config from "../public/store.config.js";
import { priceCart, shippingCents } from "../public/js/pricing.js";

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

  return params;
}

export async function createCheckoutSession(body, origin) {
  const params = buildSessionParams(body, origin);
  const session = await getStripe().checkout.sessions.create(params);
  return { url: session.url };
}

// Shared request handling so every host behaves the same way.
export async function handleCheckout(body, origin) {
  try {
    const result = await createCheckoutSession(body, origin);
    return { status: 200, json: result };
  } catch (err) {
    const status = err instanceof CheckoutError ? err.status : 502;
    if (!(err instanceof CheckoutError)) console.error("Stripe error:", err.message);
    const message =
      err instanceof CheckoutError ? err.message : "We couldn't start checkout. Please try again.";
    return { status, json: { error: message } };
  }
}
