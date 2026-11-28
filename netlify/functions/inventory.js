// Netlify function: GET/POST /api/inventory
import { handleInventory } from "../../lib/inventory.js";
import { netlifyStore } from "../../lib/blob-store.js";

export default async (req) => {
  let body = {};
  if (req.method === "POST") { try { body = await req.json(); } catch { /* empty */ } }
  const { status, json } = await handleInventory(netlifyStore(), {
    method: req.method,
    body,
    password: req.headers.get("x-admin-password"),
  });
  return Response.json(json, { status, headers: { "Cache-Control": "no-store" } });
};

export const config = { path: "/api/inventory" };
