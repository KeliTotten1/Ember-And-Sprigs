import { test } from "node:test";
import assert from "node:assert/strict";
import { handleVisit, handleVisitStats } from "../lib/visits.js";

function memStore() {
  const m = new Map();
  return { getJSON: async (k) => m.get(k) ?? null, setJSON: async (k, v) => void m.set(k, v) };
}
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1";

test("counts visitors and page views, skips bots and unknown pages", async () => {
  process.env.ADMIN_PASSWORD = "pw";
  const s = memStore();
  await handleVisit(s, { body: { path: "/", newVisitor: true }, userAgent: UA });
  await handleVisit(s, { body: { path: "/shop.html", newVisitor: false }, userAgent: UA });
  await handleVisit(s, { body: { path: "/admin.html", newVisitor: true }, userAgent: UA });
  await handleVisit(s, { body: { path: "/", newVisitor: true }, userAgent: "Googlebot/2.1" });
  assert.equal((await handleVisitStats(s, { password: "nope" })).status, 401);
  const { json } = await handleVisitStats(s, { password: "pw" });
  assert.equal(json.days.length, 30);
  assert.deepEqual(json.days[0], { date: json.days[0].date, views: 2, visitors: 1, pages: { Home: 1, Shop: 1 } });
});
