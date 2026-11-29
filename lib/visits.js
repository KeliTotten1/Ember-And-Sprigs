// Simple, private visitor counter. No cookies and nothing personal is stored:
// just a count of page views and visitors per day, per page.
import { passwordOk } from "./inventory.js";

const PAGES = { "/": "Home", "/index.html": "Home", "/shop.html": "Shop", "/quiz.html": "Quiz", "/checkout.html": "Checkout", "/success.html": "Order placed" };
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|monitor|curl|wget|python|node-fetch/i;
const TZ = "America/Denver";

export const dayKey = (d = new Date()) => d.toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD

/** POST /api/visit {path, newVisitor} from the shop pages. */
export async function handleVisit(store, { body, userAgent }) {
  const page = PAGES[String(body?.path || "")];
  if (!page || !userAgent || BOT.test(userAgent)) return { status: 204, json: null };
  const key = `visits/${dayKey()}`;
  const day = (await store.getJSON(key)) || { views: 0, visitors: 0, pages: {} };
  day.views += 1;
  if (body.newVisitor === true) day.visitors += 1;
  day.pages[page] = (day.pages[page] || 0) + 1;
  await store.setJSON(key, day);
  return { status: 204, json: null };
}

/** POST /api/visits with the admin password: last 30 days of counts. */
export async function handleVisitStats(store, { password }) {
  if (!passwordOk(password)) return { status: 401, json: { error: "Wrong password." } };
  const days = [];
  for (let i = 0; i < 30; i++) {
    const date = dayKey(new Date(Date.now() - i * 864e5));
    days.push({ date, ...((await store.getJSON(`visits/${date}`)) || { views: 0, visitors: 0, pages: {} }) });
  }
  return { status: 200, json: { days } };
}
