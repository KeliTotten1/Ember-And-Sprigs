// Netlify function: POST /api/visit (count a page view)
import { handleVisit } from "../../lib/visits.js";
import { netlifyStore } from "../../lib/blob-store.js";

export default async (req) => {
  if (req.method !== "POST") return new Response(null, { status: 405 });
  let body = {};
  try { body = JSON.parse(await req.text()); } catch { /* ignore */ }
  try { await handleVisit(netlifyStore(), { body, userAgent: req.headers.get("user-agent") }); } catch { /* never break the page */ }
  return new Response(null, { status: 204 });
};

export const config = { path: "/api/visit" };
