// Shows "In stock" on product cards when the owner has items ready.
// Counts come from /api/inventory (set on /admin.html). If they can't be
// loaded, cards simply show no badge: everything is still made to order.
let countsPromise;
function loadCounts() {
  countsPromise ??= fetch("/api/inventory", { headers: { Accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : {}))
    .then((j) => j.counts || {})
    .catch(() => ({}));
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
    const n = counts[keyFor(card)] || 0;
    const text = n > 0 ? "In stock · ready now" : "";
    // Only touch the page when something changed (avoids observer loops).
    if (badge.textContent !== text) badge.textContent = text;
    if (badge.hidden !== n <= 0) badge.hidden = n <= 0;
  });
}

export function trackStock(root) {
  loadCounts().then((counts) => {
    paint(root, counts);
    root.addEventListener("change", (e) => {
      if (e.target.matches('input[name^="size-"], input[name^="style-"]')) paint(root, counts);
    });
    new MutationObserver(() => paint(root, counts)).observe(root, { childList: true, subtree: true });
  });
}
