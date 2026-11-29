// Netlify function: POST /api/visits (owner: visitor numbers, needs password)
import { handleVisitStats } from "../../lib/visits.js";
import { netlifyStore } from "../../lib/blob-store.js";

export default async (req) => {
  const { status, json } = await handleVisitStats(netlifyStore(), { password: req.headers.get("x-admin-password") });
  return Response.json(json, { status, headers: { "Cache-Control": "no-store" } });
};

export const config = { path: "/api/visits" };
