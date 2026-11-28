// Pricing logic shared by the browser (live cart) and the server (Stripe).
// The server always recalculates with this same code, so prices shown in
// the cart and prices charged at checkout always match, and nobody can
// change a price from their browser.

const toCents = (dollars) => Math.round(Number(dollars) * 100);
const MAX_QTY = 50;

export function itemKey(item) {
  return item.type === "gift" ? `gift:${item.id}${item.style ? `:${item.style}` : ""}` : `pot:${item.id}:${item.size}`;
}

/**
 * Turn raw cart items into priced lines.
 * items: [{ type: "pot", id: "sweater-weather", size: "large", qty: 2 },
 *         { type: "gift", id: "gift-set-mini", qty: 1 }]
 * Unknown products or sizes are dropped (never trusted).
 */
export function priceCart(items, config) {
  const clean = [];
  for (const raw of Array.isArray(items) ? items : []) {
    const qty = Math.floor(Number(raw && raw.qty));
    if (!Number.isFinite(qty) || qty < 1) continue;
    const q = Math.min(qty, MAX_QTY);
    if (raw.type === "pot") {
      const scent = config.scents.find((s) => s.id === raw.id);
      const size = config.sizes[raw.size];
      if (!scent || !size) continue;
      clean.push({ type: "pot", id: scent.id, size: raw.size, qty: q, scent, sizeInfo: size });
    } else if (raw.type === "gift") {
      const gift = config.giftSets.find((g) => g.id === raw.id);
      if (!gift) continue;
      // Gift sets with styles need a valid style; others ignore it.
      const style = gift.styles?.length ? gift.styles.find((st) => st.id === raw.style) : undefined;
      if (gift.styles?.length && !style) continue;
      clean.push({ type: "gift", id: gift.id, style: style?.id, styleInfo: style, qty: q, gift });
    }
  }

  const potCount = clean.filter((i) => i.type === "pot").reduce((n, i) => n + i.qty, 0);
  const minPots = config.bundle.minPots;
  const enabled = Boolean(config.bundle.enabled);

  // The bundle counts each size on its own: 3+ Larges (any scents) makes
  // every Large the bundle price; 3+ Minis does the same for Minis.
  // Mixing sizes doesn't count (2 Large + 1 Mini = regular prices).
  const sizes = Object.entries(config.sizes).map(([size, info]) => {
    const count = clean.filter((i) => i.type === "pot" && i.size === size).reduce((n, i) => n + i.qty, 0);
    const active = enabled && count >= minPots;
    return { size, label: info.label, bundlePrice: info.bundlePrice, count, active, need: Math.max(0, minPots - count) };
  });
  const activeSizes = new Set(sizes.filter((x) => x.active).map((x) => x.size));
  const bundleActive = activeSizes.size > 0;
  const started = sizes.filter((x) => x.count > 0 && !x.active);
  const potsToBundle = !enabled ? 0 : started.length ? Math.min(...started.map((x) => x.need)) : bundleActive ? 0 : minPots;

  const lines = clean.map((i) => {
    if (i.type === "pot") {
      const regular = toCents(i.sizeInfo.price);
      const unit = activeSizes.has(i.size) ? toCents(i.sizeInfo.bundlePrice) : regular;
      return {
        key: itemKey(i),
        type: "pot",
        id: i.id,
        size: i.size,
        name: i.scent.name,
        variant: i.sizeInfo.label,
        qty: i.qty,
        unitCents: unit,
        regularUnitCents: regular,
        lineCents: unit * i.qty,
        discounted: unit < regular,
      };
    }
    const unit = toCents(i.gift.price);
    return {
      key: itemKey(i),
      type: "gift",
      id: i.id,
      style: i.style,
      name: i.gift.name,
      variant: i.styleInfo ? `${i.styleInfo.label}${i.styleInfo.detail ? ` (${i.styleInfo.detail})` : ""}` : "Gift set",
      qty: i.qty,
      unitCents: unit,
      regularUnitCents: unit,
      lineCents: unit * i.qty,
      discounted: false,
    };
  });

  const subtotalCents = lines.reduce((n, l) => n + l.lineCents, 0);
  const regularCents = lines.reduce((n, l) => n + l.regularUnitCents * l.qty, 0);
  return {
    lines,
    potCount,
    itemCount: lines.reduce((n, l) => n + l.qty, 0),
    bundleActive,
    bundleSizes: sizes,
    potsToBundle,
    subtotalCents,
    savingsCents: regularCents - subtotalCents,
  };
}

export function shippingCents(subtotalCents, config) {
  const s = config.fulfillment.shipping;
  if (s.freeOver > 0 && subtotalCents >= toCents(s.freeOver)) return 0;
  return toCents(s.flatRate);
}

export function formatMoney(cents) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}
