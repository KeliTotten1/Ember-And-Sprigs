// Product cards for scents and gift sets.
import config from "../store.config.js";
import { formatMoney } from "./pricing.js";
import { productMedia } from "./art.js";
import { addToCart } from "./cart.js";

const money = (d) => formatMoney(Math.round(d * 100));
let uid = 0;

export function scentCard(scent, { headingLevel = 3, withId = true } = {}) {
  const n = ++uid;
  const h = `h${headingLevel}`;
  const sizes = Object.entries(config.sizes)
    .map(([key, s], i) => `
      <label><input type="radio" name="size-${n}" value="${key}"${i === 0 ? " checked" : ""}>
      <span>${s.label}<small>${money(s.price)}</small></span></label>`)
    .join("");
  const prices = Object.values(config.sizes).map((s) => s.price);
  return `
  <article class="card" data-product="${scent.id}" data-type="pot"${withId ? ` id="${scent.id}"` : ""}>
    <div class="card-media">${productMedia(scent, `${scent.name} simmer pot blend in its kraft bag`)}</div>
    <div class="card-body">
      <div class="card-title-row"><${h}>${scent.name}</${h}><p class="card-price">from ${money(Math.min(...prices))}</p></div>
      ${scent.blurb ? `<p class="card-desc">${scent.blurb}</p>` : ""}
      <p class="tags"><span class="tags-label">Ingredients:</span> ${scent.ingredients.join(", ")}</p>
      <div class="card-actions">
        <fieldset class="size-picker"><legend class="visually-hidden">Size</legend>${sizes}</fieldset>
        ${qtyAndButton(n, scent.name)}
      </div>
    </div>
  </article>`;
}

export function giftCard(gift) {
  const n = ++uid;
  return `
  <article class="card" data-product="${gift.id}" data-type="gift" id="${gift.id}">
    <div class="card-media">${productMedia(gift, gift.name)}</div>
    <div class="card-body">
      <div class="card-title-row"><h3>${gift.name}</h3><p class="card-price">${money(gift.price)}</p></div>
      <p class="card-desc">${gift.description}</p>
      <div class="card-actions">${qtyAndButton(n, gift.name)}</div>
    </div>
  </article>`;
}

function qtyAndButton(n, name) {
  return `
    <div class="qty-row">
      <div class="stepper" role="group" aria-label="Quantity">
        <button type="button" data-step="-1" aria-label="Decrease quantity">−</button>
        <input type="text" inputmode="numeric" value="1" aria-label="Quantity of ${name}" id="qty-${n}" data-qty>
        <button type="button" data-step="1" aria-label="Increase quantity">+</button>
      </div>
      <button type="button" class="btn btn-primary" data-add>Add to cart</button>
    </div>
    <p class="added-msg" aria-live="polite"></p>`;
}

/** Make the cards inside `root` interactive. */
export function wireCards(root) {
  root.addEventListener("click", (e) => {
    // Handle each tap only once, even if cards sit inside two wired areas.
    if (e.esCardHandled) return;
    const card = e.target.closest(".card[data-product]");
    if (!card) return;
    e.esCardHandled = true;
    const qtyInput = card.querySelector("[data-qty]");
    const step = e.target.closest("[data-step]");
    if (step) {
      const next = Math.min(50, Math.max(1, (parseInt(qtyInput.value, 10) || 1) + Number(step.dataset.step)));
      qtyInput.value = next;
      return;
    }
    if (e.target.closest("[data-add]")) {
      const qty = Math.min(50, Math.max(1, parseInt(qtyInput.value, 10) || 1));
      const type = card.dataset.type;
      const size = type === "pot" ? card.querySelector('input[type="radio"]:checked')?.value : undefined;
      addToCart({ type, id: card.dataset.product, size }, qty);
      qtyInput.value = 1;
      const msg = card.querySelector(".added-msg");
      msg.textContent = "Added to your simmer pot ✓";
      setTimeout(() => (msg.textContent = ""), 2500);
    }
  });
  root.addEventListener("change", (e) => {
    if (e.target.matches("[data-qty]")) {
      e.target.value = Math.min(50, Math.max(1, parseInt(e.target.value, 10) || 1));
    }
  });
}
