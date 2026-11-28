// Netlify Blobs storage for inventory (free, built into Netlify).
import { getStore } from "@netlify/blobs";

export function netlifyStore() {
  const store = getStore({ name: "inventory", consistency: "strong" });
  return {
    getJSON: (key) => store.get(key, { type: "json" }),
    setJSON: (key, value) => store.setJSON(key, value),
  };
}
