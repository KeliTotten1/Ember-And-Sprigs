// Local development server: serves /public and the /api/checkout endpoint.
// Run with:  npm run dev   then open http://localhost:3000
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { handleCheckout } from "./lib/checkout.js";
import { handleInventory, handleStripeWebhook } from "./lib/inventory.js";
import { handleVisit, handleVisitStats } from "./lib/visits.js";
import { fileStore } from "./lib/file-store.js";

const store = fileStore();

const PORT = Number(process.env.PORT) || 3000;
const ROOT = fileURLToPath(new URL("./public", import.meta.url));
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon",
};

async function readRaw(req) {
  let data = "";
  for await (const chunk of req) {
    data += chunk;
    if (data.length > 100_000) throw new Error("Body too large");
  }
  return data;
}
async function readBody(req) {
  const data = await readRaw(req);
  return data ? JSON.parse(data) : {};
}
const sendJson = (res, status, json) =>
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end(JSON.stringify(json));

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === "/api/checkout") {
    if (req.method !== "POST") { res.writeHead(405).end(); return; }
    let body;
    try { body = await readBody(req); } catch { res.writeHead(400).end(); return; }
    const { status, json } = await handleCheckout(body, `http://${req.headers.host}`, store);
    res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(json));
    return;
  }
  if (url.pathname === "/api/inventory") {
    let body = {};
    if (req.method === "POST") { try { body = await readBody(req); } catch { res.writeHead(400).end(); return; } }
    const { status, json } = await handleInventory(store, { method: req.method, body, password: req.headers["x-admin-password"] });
    sendJson(res, status, json);
    return;
  }
  if (url.pathname === "/api/visit" && req.method === "POST") {
    let body = {};
    try { body = await readBody(req); } catch { /* ignore */ }
    await handleVisit(store, { body, userAgent: req.headers["user-agent"] });
    res.writeHead(204).end();
    return;
  }
  if (url.pathname === "/api/visits") {
    const { status, json } = await handleVisitStats(store, { password: req.headers["x-admin-password"] });
    sendJson(res, status, json);
    return;
  }
  if (url.pathname === "/api/stripe-webhook" && req.method === "POST") {
    const { status, json } = await handleStripeWebhook(store, await readRaw(req), req.headers["stripe-signature"]);
    sendJson(res, status, json);
    return;
  }
  let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
  if (path.endsWith("/")) path += "index.html";
  let file = join(ROOT, path);
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  try {
    if ((await stat(file)).isDirectory()) file = join(file, "index.html");
    const content = await readFile(file);
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream" });
    res.end(content);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
  }
});

server.listen(PORT, () => {
  console.log(`Ember & Sprigs running at http://localhost:${PORT}`);
  if (!process.env.STRIPE_SECRET_KEY) console.log("Note: no STRIPE_SECRET_KEY yet, so checkout will show a setup message.");
});
