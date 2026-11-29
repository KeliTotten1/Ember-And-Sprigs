// Owner inventory page: /admin.html
const login = document.getElementById("login");
const form = document.getElementById("inv");
const bar = document.getElementById("save-bar");
const loginStatus = document.getElementById("login-status");
const saveStatus = document.getElementById("save-status");
const PW_KEY = "es-admin-pw";

let password = sessionStorage.getItem(PW_KEY) || "";

async function api(body) {
  const res = await fetch("/api/inventory", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-admin-password": password },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error || "Something went wrong."), { status: res.status });
  return json;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const note = (n) => (n > 0 ? `${n} ready now` : "Sold out");

function render({ items, counts }) {
  let html = "", group = "";
  items.forEach((it, i) => {
    if (it.group !== group) { group = it.group; html += `<h2 class="inv-group">${esc(group)}</h2>`; }
    const n = counts[it.key] ?? 0;
    html += `
      <div class="inv-row${n > 0 ? " in-stock" : ""}">
        <label for="q${i}">${esc(it.label)}<small>${note(n)}</small></label>
        <div class="stepper">
          <button type="button" data-step="-1" aria-label="One less ${esc(it.label)}">−</button>
          <input id="q${i}" name="${esc(it.key)}" type="number" inputmode="numeric" min="0" max="9999" value="${n}">
          <button type="button" data-step="1" aria-label="One more ${esc(it.label)}">+</button>
        </div>
      </div>`;
  });
  form.innerHTML = html;
  login.hidden = true;
  form.hidden = false;
  bar.hidden = false;
  saveStatus.textContent = "All saved";
}

function refreshRow(input) {
  const n = Math.max(0, Math.floor(Number(input.value) || 0));
  const row = input.closest(".inv-row");
  row.classList.toggle("in-stock", n > 0);
  row.querySelector("small").textContent = note(n);
  saveStatus.textContent = "Unsaved changes";
}

form.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-step]");
  if (!btn) return;
  const input = btn.parentElement.querySelector("input");
  input.value = Math.max(0, (Number(input.value) || 0) + Number(btn.dataset.step));
  refreshRow(input);
});
form.addEventListener("input", (e) => { if (e.target.matches("input")) refreshRow(e.target); });

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const counts = Object.fromEntries([...form.querySelectorAll("input")].map((i) => [i.name, i.value]));
  saveStatus.textContent = "Saving…";
  try {
    render(await api({ counts }));
    saveStatus.textContent = "Saved ✓";
  } catch (err) {
    saveStatus.innerHTML = `<span class="error">${esc(err.message)}</span>`;
  }
});

async function open() {
  loginStatus.textContent = "Checking…";
  try {
    const data = await api({ check: true });
    sessionStorage.setItem(PW_KEY, password);
    localStorage.setItem("es-owner", "1"); // don't count the owner as a visitor
    render(data);
    loadVisits();
  } catch (err) {
    sessionStorage.removeItem(PW_KEY);
    loginStatus.innerHTML = `<span class="error">${esc(err.message)}</span>`;
  }
}

login.addEventListener("submit", (e) => {
  e.preventDefault();
  password = document.getElementById("pw").value;
  open();
});

if (password) open();

document.getElementById("show-pw").addEventListener("change", (e) => {
  document.getElementById("pw").type = e.target.checked ? "text" : "password";
});

// ---------- Visitors ----------
const visitsBox = document.getElementById("visits");
async function loadVisits() {
  try {
    const res = await fetch("/api/visits", { method: "POST", headers: { "x-admin-password": password } });
    if (!res.ok) return;
    const { days } = await res.json();
    const sum = (n, k) => days.slice(0, n).reduce((t, d) => t + (d[k] || 0), 0);
    const pages = {};
    days.forEach((d) => Object.entries(d.pages || {}).forEach(([p, n]) => (pages[p] = (pages[p] || 0) + n)));
    const top = Object.entries(pages).sort((a, b) => b[1] - a[1]);
    const tile = (label, n) => `<div class="v-tile"><strong>${sum(n, "visitors")}</strong><span>${label}</span><small>${sum(n, "views")} page views</small></div>`;
    visitsBox.innerHTML = `
      <h2 class="inv-group">Visitors</h2>
      <div class="v-tiles">${tile("Today", 1)}${tile("Last 7 days", 7)}${tile("Last 30 days", 30)}</div>
      ${top.length ? `<p class="help">Most viewed (30 days): ${top.map(([p, n]) => `${esc(p)} ${n}`).join(" · ")}</p>` : `<p class="help">No visits counted yet. Numbers start from today.</p>`}`;
    visitsBox.hidden = false;
  } catch { /* leave hidden */ }
}
