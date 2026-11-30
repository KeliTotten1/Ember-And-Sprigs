// Thank-you email sent to each website customer right after they pay.
// The Stripe webhook (lib/inventory.js) calls sendThankYou once per order.
//
// It sends from the shop's own Gmail, so the email shows in Gmail's Sent
// folder and replies come straight back. Needs two Netlify environment
// variables: GMAIL_ADDRESS and GMAIL_APP_PASSWORD (see README, section 7).
// The wording lives in public/store.config.js under `thankYouEmail`.
import nodemailer from "nodemailer";
import config from "../public/store.config.js";

/** "cheryl b buck" -> "Cheryl". Empty when Stripe has no name. */
export function firstName(fullName) {
  const first = String(fullName || "").trim().split(/\s+/)[0] || "";
  return first ? first[0].toUpperCase() + first.slice(1) : "";
}

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/**
 * Builds the email for one paid Checkout session.
 * `lines` is the session's line items ({ description, quantity }).
 * Returns null when there's no email address to send to.
 */
export function buildThankYou(session, lines, cfg = config) {
  const t = cfg.thankYouEmail;
  const to = session?.customer_details?.email || session?.customer_email;
  if (!t?.enabled || !to) return null;

  const name = firstName(session.customer_details?.name);
  const shipping = session.metadata?.fulfillment === "shipping";
  const items = (lines || [])
    .filter((li) => li.description)
    .map((li) => `${li.quantity || 1} × ${li.description}`);
  const site = t.website.replace(/\/$/, "");
  const siteLabel = site.replace(/^https?:\/\//, "");

  const paragraphs = [
    `Hi ${name || "there"},`,
    "Thank you so much for your order from Ember & Sprigs! We're so happy you chose our simmer pots.",
    ...(items.length ? [{ heading: "Here's what you ordered:", items }] : []),
    `Our processing time is ${t.processingTime}. ${
      shipping
        ? "We'll send you an email as soon as your order has shipped."
        : "We'll send you an email as soon as your order is ready to be picked up."
    }`,
    `If you have any questions, just email us at ${t.replyTo}.`,
    { link: site, label: siteLabel },
    { signoff: ["Warmly,", ...t.signature] },
  ];

  const text = paragraphs
    .map((p) => {
      if (typeof p === "string") return p;
      if (p.items) return [p.heading, ...p.items.map((i) => `- ${i}`)].join("\n");
      if (p.link) return `Visit us anytime at ${p.label}`;
      return p.signoff.join("\n");
    })
    .join("\n\n");

  const html = `<div style="font-family:Georgia,serif;font-size:16px;line-height:1.5;color:#3b2f2a;max-width:560px">${paragraphs
    .map((p) => {
      if (typeof p === "string") return `<p>${escapeHtml(p)}</p>`;
      if (p.items) return `<p>${escapeHtml(p.heading)}</p><ul>${p.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`;
      if (p.link) return `<p>Visit us anytime at <a href="${escapeHtml(p.link)}">${escapeHtml(p.label)}</a></p>`;
      return `<p>${p.signoff.map(escapeHtml).join("<br>")}</p>`;
    })
    .join("")}</div>`;

  return { to, subject: t.subject, text, html };
}

/** The real sender: the shop's Gmail. Null until both settings are added. */
export function gmailSender() {
  const user = (process.env.GMAIL_ADDRESS || "").trim();
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, ""); // Google shows it in groups of 4
  if (!user || !pass) return null;
  const transport = nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  return async (msg) =>
    transport.sendMail({
      ...msg,
      from: { name: config.thankYouEmail.fromName, address: user },
      replyTo: config.thankYouEmail.replyTo,
    });
}

/**
 * Sends the thank-you once per order. Never throws: a mail problem must not
 * stop the order being recorded. Returns what happened, for the webhook log.
 */
export async function sendThankYou(store, session, lines, send = gmailSender()) {
  try {
    if (!send) return "skipped: Gmail not set up";
    const key = `emailed/${session.id}`;
    if (await store.getJSON(key)) return "skipped: already sent";
    const msg = buildThankYou(session, lines);
    if (!msg) return "skipped: no email address";
    await send(msg);
    await store.setJSON(key, { at: new Date().toISOString() });
    return "sent";
  } catch (err) {
    console.error("Thank-you email failed:", err.message);
    return `failed: ${err.message}`;
  }
}
