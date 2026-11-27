// Hand-drawn style SVG illustrations: ingredients, pots, product placeholders.
// Each ingredient is drawn around (0,0), roughly 40px across.

export const INGREDIENTS = {
  orange: `
    <circle r="17" fill="#e0792a"/><circle r="14" fill="#f6a84a"/>
    <g stroke="#fde2b5" stroke-width="1.6" stroke-linecap="round">
      <path d="M0 0V-13M0 0L11 -6.5M0 0L11 6.5M0 0V13M0 0L-11 6.5M0 0L-11 -6.5"/>
    </g><circle r="2.4" fill="#fde2b5"/>`,
  cinnamon: `
    <g transform="rotate(-28)">
      <rect x="-21" y="-6" width="42" height="12" rx="6" fill="#8a4a2a"/>
      <rect x="-21" y="-6" width="42" height="5" rx="2.5" fill="#a65f36"/>
      <ellipse cx="21" cy="0" rx="3.5" ry="6" fill="#6e3a20"/>
      <path d="M21 -3.5 a3 3 0 1 1 -1 6" fill="none" stroke="#c98252" stroke-width="1.3"/>
    </g>`,
  cranberry: `
    <circle cx="-6" cy="3" r="7.5" fill="#a9233a"/><circle cx="6" cy="-2" r="7.5" fill="#c02f45"/>
    <circle cx="3" cy="-5" r="2" fill="#f4a6b1" opacity=".8"/><circle cx="-9" cy="0" r="1.8" fill="#f4a6b1" opacity=".7"/>`,
  pine: `
    <g transform="rotate(-20)" stroke-linecap="round">
      <path d="M-20 0H20" stroke="#6b4a2f" stroke-width="2.4"/>
      <g stroke="#3f6e3a" stroke-width="2.6">
        <path d="M-16 0l-4 -8M-10 0l-4 -9M-4 0l-4 -9M2 0l-4 -9M8 0l-4 -8M14 0l-3 -7"/>
        <path d="M-16 0l-4 8M-10 0l-4 9M-4 0l-4 9M2 0l-4 9M8 0l-4 8M14 0l-3 7"/>
      </g>
      <g stroke="#5f9157" stroke-width="1.6"><path d="M-7 0l-3 -6M5 0l-3 -6M-1 0l-3 6M11 0l-2 5"/></g>
    </g>`,
  anise: `
    <g fill="#7a4a2e">
      ${[0, 45, 90, 135, 180, 225, 270, 315]
        .map((a) => `<ellipse cx="0" cy="-10" rx="4.2" ry="9" transform="rotate(${a})"/>`)
        .join("")}
    </g>
    <g fill="#c48a5a">${[0, 45, 90, 135, 180, 225, 270, 315]
      .map((a) => `<circle cx="0" cy="-11" r="1.8" transform="rotate(${a})"/>`)
      .join("")}</g>
    <circle r="3.5" fill="#5a3320"/>`,
  apple: `
    <circle r="17" fill="#b8323a"/><circle r="14.5" fill="#f1d9a7"/>
    <circle r="5" fill="#e7c88d"/>
    <g fill="#5a3320"><ellipse cx="0" cy="-3" rx="1.2" ry="2"/><ellipse cx="2.6" cy="1.5" rx="1.2" ry="2" transform="rotate(60 2.6 1.5)"/><ellipse cx="-2.6" cy="1.5" rx="1.2" ry="2" transform="rotate(-60 -2.6 1.5)"/></g>`,
  clove: `
    <g transform="rotate(25)">
      <path d="M0 -4 L0 16" stroke="#5a3320" stroke-width="4" stroke-linecap="round"/>
      <circle cx="0" cy="-8" r="6" fill="#6e3a20"/>
      <g fill="#8a4a2a"><circle cx="-4" cy="-10" r="2.5"/><circle cx="4" cy="-10" r="2.5"/><circle cx="0" cy="-13" r="2.5"/></g>
    </g>`,
  rosemary: `
    <g transform="rotate(30)" stroke-linecap="round">
      <path d="M0 -20V20" stroke="#5c6b3a" stroke-width="2"/>
      <g stroke="#6b8f57" stroke-width="3.2">
        <path d="M0 -15l-6 -4M0 -8l-7 -4M0 -1l-7 -4M0 6l-7 -4M0 13l-6 -4"/>
        <path d="M0 -15l6 -4M0 -8l7 -4M0 -1l7 -4M0 6l7 -4M0 13l6 -4"/>
      </g>
    </g>`,
  ginger: `
    <path d="M-18 4c-2-8 6-10 10-7 2-7 10-8 12-2 6-3 12 2 9 8 4 3 1 9-5 8-4 5-11 4-13-1-6 2-13-1-13-6z" fill="#d9a35f"/>
    <path d="M-10 3c4 1 8 0 12-2M2 6c3 0 6-1 9-3" stroke="#b07b3c" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
};

export const INGREDIENT_ORDER = ["cinnamon", "orange", "cranberry", "pine", "anise", "apple", "clove", "rosemary", "ginger"];

export function ingredientSvg(name, x, y, scale = 1, extraClass = "") {
  const art = INGREDIENTS[name] || INGREDIENTS.orange;
  return `<g transform="translate(${x} ${y}) scale(${scale})"><g class="ingredient ${extraClass}">${art}</g></g>`;
}

// Small deterministic "random" so ingredients land in the same spot each render.
function rand(i, salt) {
  const s = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

const STEAM_PATHS = (x, y, h = 40, spread = 22) =>
  [-spread, 0, spread]
    .map((dx) => {
      const sx = x + dx;
      return `<path d="M${sx} ${y} c-8 -${h * 0.25} 8 -${h * 0.5} 0 -${h * 0.75} c-5 -${h * 0.12} 0 -${h * 0.25} 2 -${h * 0.3}"/>`;
    })
    .join("");

/** Small pot used as the header cart button. */
export function miniPotSvg(ingredients = [], steamLevel = 0) {
  const dots = ingredients
    .slice(0, 5)
    .map((name, i) => ingredientSvg(name, 16 + i * 7, 27 - (i % 2) * 2, 0.24))
    .join("");
  return `
  <svg viewBox="0 0 60 60" aria-hidden="true" focusable="false">
    <g class="steam level-${steamLevel}" transform="translate(0 2)">${STEAM_PATHS(30, 22, 20, 9)}</g>
    <rect x="4" y="33" width="7" height="5" rx="2.5" fill="#8a3c11"/>
    <rect x="49" y="33" width="7" height="5" rx="2.5" fill="#8a3c11"/>
    <path d="M9 29h42l-3 19a6 6 0 0 1-6 5H18a6 6 0 0 1-6-5z" fill="#c2571a"/>
    <path d="M12 40h36" stroke="#a84a14" stroke-width="2"/>
    <ellipse cx="30" cy="29" rx="21" ry="5" fill="#8a3c11"/>
    <ellipse cx="30" cy="29" rx="18" ry="3.6" fill="${ingredients.length ? "#b5793f" : "#6e3a20"}"/>
    ${dots}
    <rect x="8" y="26.5" width="44" height="3" rx="1.5" fill="#d9763a"/>
  </svg>`;
}

/**
 * The big animated Simmer Pot shown in the cart.
 * ingredients: list of ingredient names (one per item added)
 * fill: 0..1 how full the pot is, steamLevel: 0..3
 * newCount: how many of the last ingredients should animate dropping in.
 */
export function bigPotSvg({ ingredients = [], fill = 0, steamLevel = 0, newCount = 0, flame = 0 }) {
  const shown = ingredients.slice(-16);
  const firstNew = shown.length - Math.min(newCount, shown.length);
  const pieces = shown
    .map((name, i) => {
      const angle = rand(i, 1) * Math.PI * 2;
      const r = Math.sqrt(rand(i, 2));
      const x = 150 + Math.cos(angle) * r * 88;
      const y = 96 + Math.sin(angle) * r * 16 - Math.floor(i / 8) * 6;
      const cls = i >= firstNew ? "drop" : "bob";
      return ingredientSvg(name, x.toFixed(1), y.toFixed(1), 0.9, cls);
    })
    .join("");
  const waterTop = 104 - fill * 10;
  const flames = [0, 1, 2, 3, 4]
    .map((i) => {
      const x = 98 + i * 26;
      const h = 6 + flame * (8 + (i % 2) * 4);
      return `<path d="M${x} 262 q-6 -${h * 0.5} 0 -${h} q6 ${h * 0.5} 0 ${h}z" fill="${i % 2 ? "#f6a84a" : "#e0792a"}" opacity="${flame ? 0.95 : 0.35}"/>`;
    })
    .join("");
  return `
  <svg viewBox="0 0 300 270" role="img" aria-label="Your simmer pot with ${ingredients.length} ingredient${ingredients.length === 1 ? "" : "s"} inside">
    <defs>
      <clipPath id="potMouth"><ellipse cx="150" cy="100" rx="112" ry="28"/></clipPath>
      <linearGradient id="potBody" x1="0" x2="1"><stop offset="0" stop-color="#a84a14"/><stop offset=".45" stop-color="#c2571a"/><stop offset="1" stop-color="#93400f"/></linearGradient>
    </defs>
    <g class="steam level-${steamLevel}">${STEAM_PATHS(150, 70, 60, 42)}</g>
    <rect x="70" y="254" width="160" height="10" rx="5" fill="#3b2a20" opacity=".85"/>
    ${flames}
    <rect x="4" y="122" width="34" height="14" rx="7" fill="#8a3c11"/>
    <rect x="262" y="122" width="34" height="14" rx="7" fill="#8a3c11"/>
    <path d="M32 100 L44 222 Q47 248 78 248 L222 248 Q253 248 256 222 L268 100 Z" fill="url(#potBody)"/>
    <ellipse cx="150" cy="100" rx="122" ry="32" fill="#8a3c11"/>
    <g clip-path="url(#potMouth)">
      <rect class="water" x="30" y="${waterTop.toFixed(1)}" width="240" height="60" fill="${ingredients.length ? "#c98a4b" : "#6e3a20"}"/>
      <rect x="30" y="60" width="240" height="${(waterTop - 60).toFixed(1)}" fill="#5a2e14"/>
    </g>
    ${pieces}
    <path d="M28 98 a122 32 0 0 0 244 0" fill="none" stroke="#d9763a" stroke-width="7" stroke-linecap="round"/>
  </svg>`;
}

/** Placeholder product picture: a few ingredients on a soft tinted ground. */
const TINTS = { orange: "#f3e4d4", pine: "#e4e9dc", apple: "#f1e2dc", cranberry: "#f0e0df", ginger: "#f1e7d6", anise: "#ede3d8", cinnamon: "#efe2d4", clove: "#ece2d6", rosemary: "#e4e9dc" };
export function productPlaceholderSvg(art = [], label = "") {
  const list = art.length ? art : ["orange", "cinnamon", "pine"];
  const spots = [[150, 170, 2.6], [250, 250, 2.2], [130, 320, 2.0], [270, 120, 1.7], [220, 380, 1.6]];
  const items = spots.map(([x, y, sc], i) => ingredientSvg(list[i % list.length], x, y, sc)).join("");
  return `
  <svg viewBox="0 0 400 500" role="img" aria-label="${label ? `${label}: ` : ""}illustration of ${list.join(", ")}" preserveAspectRatio="xMidYMid slice">
    <rect width="400" height="500" fill="#2a2019"/>
    ${items}
  </svg>`;
}

export function productMedia(item, label) {
  if (item.image) {
    return `<img src="${item.image}" alt="${label}" loading="lazy" decoding="async" width="720" height="900">`;
  }
  return productPlaceholderSvg(item.art, label);
}
