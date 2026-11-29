// Stock badges for products marked `trackStock` (set on /admin.html).
// In stock: "In stock · ready now". At 0: "Sold out" and the Add button is
// disabled. If counts can't be loaded, nothing changes (checkout re-checks).
let countsPromise;
function loadCounts() {
  countsPromise ??= fetch("/api/inventory", { headers: { Accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => (j && j.counts) || null)
    .catch(() => null);
  return countsPromise;
}

function keyFor(card) {
  const id = card.dataset.product;
  if (card.dataset.type === "pot") return `${id}:${card.querySelector('input[name^="size-"]:checked')?.value}`;
  const style = card.querySelector('input[name^="style-"]:checked')?.value;
  return style ? `${id}:${style}` : id;
}

function paint(root, counts) {
  root.querySelectorAll(".card[data-product]").forEach((card) => {
    const badge = card.querySelector("[data-stock]");
    if (!badge) return;
    const key = keyFor(card);
    // Never set on the admin page yet = 0, same as checkout treats it.
    const soldOut = (counts[key] ?? 0) <= 0;
    const text = soldOut ? "Sold out" : "In stock · ready now";
    // Only touch the page when something changed (avoids observer loops).
    if (badge.textContent !== text) badge.textContent = text;
    if (badge.hidden) badge.hidden = false;
    if (badge.classList.contains("sold-out") !== soldOut) badge.classList.toggle("sold-out", soldOut);
    if ((card.dataset.soldOut === "true") !== soldOut) card.dataset.soldOut = String(soldOut);
    const btn = card.querySelector("[data-add]");
    if (btn && btn.disabled !== soldOut) {
      btn.disabled = soldOut;
      btn.textContent = soldOut ? "Sold out" : "Add to cart";
    }
  });
}

export function trackStock(root) {
  loadCounts().then((counts) => {
    if (!counts) return;
    paint(root, counts);
    root.addEventListener("change", (e) => {
      if (e.target.matches('input[name^="size-"], input[name^="style-"]')) paint(root, counts);
    });
    new MutationObserver(() => paint(root, counts)).observe(root, { childList: true, subtree: true });
  });
}
