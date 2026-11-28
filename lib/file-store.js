// Local development storage: keeps inventory in .data/inventory.json.
import { readFile, writeFile, mkdir } from "node:fs/promises";

const DIR = new URL("../.data/", import.meta.url);

export function fileStore() {
  const file = new URL("store.json", DIR);
  const load = async () => {
    try { return JSON.parse(await readFile(file, "utf8")); } catch { return {}; }
  };
  return {
    getJSON: async (key) => (await load())[key] ?? null,
    setJSON: async (key, value) => {
      const all = await load();
      all[key] = value;
      await mkdir(DIR, { recursive: true });
      await writeFile(file, JSON.stringify(all, null, 2));
    },
  };
}
