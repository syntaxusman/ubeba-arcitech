// Owner view: stands in for the WordPress shop-manager screens in the demo.
import * as ui from "./ui.js";
import * as store from "./store.js";
import { formatGBP, checkTiers, tradeQuote, sortTiers } from "./pricing.js";
import { RECIPES } from "./data.js";
import { findRecipe, scaleIngredient } from "./recipe-data.js";

ui.init();
const { $, $$, esc } = ui;
const TABS = ["products", "orders", "trade", "tiers", "recipes", "emails"];
const panel = $("[data-panel]");
const date = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const pounds = (p) => (p / 100).toFixed(2);
const toPence = (v) => { const s = String(v).trim().replace(/^£/, ""); return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : NaN; };

function tab() { const t = location.hash.slice(1).split("/")[0]; return TABS.includes(t) ? t : "products"; }
function render() {
  const t = tab();
  $$("[data-tab]").forEach((a) => a.toggleAttribute("aria-current", a.dataset.tab === t));
  const pending = store.state().applications.filter((a) => a.status === "pending").length;
  $("[data-badge-trade]").textContent = pending ? pending : "";
  ({ products, orders, trade, tiers, recipes, emails })[t]();
}
addEventListener("hashchange", () => { render(); panel.querySelector("h2")?.focus(); });

// ---- products ---------------------------------------------------------------
function products() {
  const s = store.state();
  panel.innerHTML = `
    <h2 tabindex="-1">Product: Ube powder</h2>
    <p>One product, three packs. All packs share one stock count of 100g pouches.</p>
    <form class="adm-card" data-prod novalidate>
      <table class="adm-table">
        <thead><tr><th scope="col">Pack</th><th scope="col">Contents</th><th scope="col">Price (£)</th><th scope="col">Per 100g</th></tr></thead>
        <tbody>${store.packs().map((p) => `<tr><th scope="row">${p.label}</th><td>${p.contents}</td>
          <td><input name="price-${p.id}" type="text" inputmode="decimal" value="${pounds(p.price)}" aria-label="Price of ${p.label} pack in pounds" class="money"><p class="field-error" data-err="${p.id}"></p></td>
          <td data-per="${p.id}">${formatGBP(Math.round(p.price / p.pouches))}</td></tr>`).join("")}</tbody>
      </table>
      <div class="field stock-field">
        <label for="stock">Pouches in stock</label>
        <input id="stock" name="stock" type="text" inputmode="numeric" value="${s.stockPouches}">
        <p class="hint">Count single 100g pouches. A 300g sale takes three.</p>
        <p class="field-error" data-err="stock"></p>
      </div>
      <div class="adm-actions"><button class="btn btn-ube" type="submit">Save changes</button><a class="text-link" href="shop.html">View on site</a></div>
      <p class="saved" data-saved role="status"></p>
    </form>`;
  const f = $("[data-prod]");
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    let ok = true;
    const prices = {};
    store.packs().forEach((p) => {
      const v = toPence(f[`price-${p.id}`].value);
      const bad = !(v > 0 && v < 100000);
      $(`[data-err="${p.id}"]`, f).textContent = bad ? "Enter a price like 12.99" : "";
      f[`price-${p.id}`].toggleAttribute("aria-invalid", bad);
      if (bad) ok = false; else prices[p.id] = v;
    });
    const stock = f.stock.value.trim();
    const badStock = !/^\d{1,5}$/.test(stock);
    $('[data-err="stock"]', f).textContent = badStock ? "Enter a whole number of pouches, 0 or more." : "";
    if (badStock) ok = false;
    if (!ok) return;
    store.update((s2) => { s2.prices = { ...s2.prices, ...prices }; s2.stockPouches = Number(stock); });
    products();
    $("[data-saved]").textContent = `Saved at ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}. The shop shows the new prices and stock now.`;
  });
}

// ---- orders -------------------------------------------------------------------
function orders() {
  const s = store.state();
  const id = Number(location.hash.split("/")[1]);
  const o = s.orders.find((x) => x.id === id);
  if (o) return orderDetail(o);
  panel.innerHTML = `
    <h2 tabindex="-1">Orders</h2>
    ${s.orders.length ? `<table class="adm-table orders-table">
      <thead><tr><th scope="col">Order</th><th scope="col">Date</th><th scope="col">Customer</th><th scope="col">Status</th><th scope="col">Total</th></tr></thead>
      <tbody>${s.orders.map((x) => `<tr><td><a href="#orders/${x.id}">#${x.id}</a>${x.trade ? ' <span class="chip-sm">Trade</span>' : ""}</td><td>${date(x.created)}</td><td>${esc(x.customer)}</td><td><span class="status status-${x.status.toLowerCase()}">${esc(x.status)}</span></td><td>${formatGBP(x.total)}</td></tr>`).join("")}</tbody>
    </table>` : `<p class="empty-note">No orders yet.</p>`}`;
}
function orderDetail(o) {
  const label = (l) => (l.kind === "trade" ? `Trade ube powder, ${l.units} x 100g, ${l.discount}% off` : `Ube powder ${l.pack} x ${l.qty}`);
  panel.innerHTML = `
    <p><a class="text-link" href="#orders">All orders</a></p>
    <h2 tabindex="-1">Order #${o.id} <span class="status status-${o.status.toLowerCase()}">${esc(o.status)}</span></h2>
    <div class="adm-cols">
      <div class="adm-card">
        <h3>Items</h3>
        <ul class="sum-lines">${o.lines.map((l) => `<li><span>${esc(label(l))}<small>${l.pouches} ${l.pouches === 1 ? "pouch" : "pouches"}</small></span><strong>${formatGBP(l.total)}</strong></li>`).join("")}</ul>
        <p class="sum-row sum-total"><span>Total</span><strong>${formatGBP(o.total)}</strong></p>
      </div>
      <div class="adm-card">
        <h3>Customer</h3>
        <p>${esc(o.customer)}<br>${esc(o.email)}<br>${esc(o.address)}</p>
        <h3>Details</h3>
        <p>Placed ${date(o.created)}<br>${esc(o.payment || "Sample order")}</p>
      </div>
    </div>
    <div class="adm-actions">
      <a class="btn btn-ube" href="invoice.html?id=${o.id}">Create PDF invoice</a>
      ${o.status === "Processing" ? `<button class="btn btn-line" type="button" data-complete>Mark as completed</button>` : ""}
      ${o.status !== "Refunded" ? `<button class="btn btn-line" type="button" data-refund>Refund order</button>` : ""}
    </div>
    <p class="saved" data-saved role="status"></p>`;
  $("[data-complete]")?.addEventListener("click", () => { store.update((s) => { s.orders.find((x) => x.id === o.id).status = "Completed"; }); render(); });
  $("[data-refund]")?.addEventListener("click", () => {
    if (!confirm(`Refund order #${o.id}? This is a demo, so no money moves.`)) return;
    const back = store.refundOrder(o.id);
    render();
    $("[data-saved]").textContent = back ? `Refunded. ${back} ${back === 1 ? "pouch" : "pouches"} went back into stock.` : "Refunded. Sample orders from before the demo do not change stock.";
  });
}

// ---- trade accounts -------------------------------------------------------------
function trade() {
  const apps = store.state().applications;
  panel.innerHTML = `
    <h2 tabindex="-1">Trade accounts</h2>
    <p>Approve or decline each application. Approved buyers get an email with a link to set their password.</p>
    <div class="apps">${apps.map((a) => `
      <article class="adm-card app" aria-labelledby="app-${a.id}">
        <header><h3 id="app-${a.id}">${esc(a.business)}</h3><span class="status status-${a.status}">${a.status === "pending" ? "Waiting" : a.status === "approved" ? "Approved" : "Declined"}</span></header>
        <dl class="app-facts">
          <div><dt>Contact</dt><dd>${esc(a.contact)}</dd></div><div><dt>Email</dt><dd>${esc(a.email)}</dd></div>
          <div><dt>Phone</dt><dd>${esc(a.phone)}</dd></div><div><dt>Type</dt><dd>${esc(a.type)}</dd></div>
          <div><dt>Monthly volume</dt><dd>${esc(a.volume)}</dd></div><div><dt>VAT number</dt><dd>${esc(a.vat || "None given")}</dd></div>
          <div class="wide"><dt>Address</dt><dd>${esc(a.address)}</dd></div><div><dt>Applied</dt><dd>${date(a.created)}</dd></div>
        </dl>
        ${a.status === "pending" ? `
          <div class="field"><label for="note-${a.id}">Note (optional, included in the email)</label><textarea id="note-${a.id}" rows="2"></textarea></div>
          <div class="adm-actions"><button class="btn btn-ube" type="button" data-approve="${a.id}">Approve</button><button class="btn btn-line" type="button" data-decline="${a.id}">Decline</button></div>`
        : a.note ? `<p class="app-note">Note: ${esc(a.note)}</p>` : ""}
      </article>`).join("")}</div>
    <p class="saved" data-saved role="status"></p>`;
  panel.onclick = (e) => {
    const ap = e.target.closest("[data-approve]"), de = e.target.closest("[data-decline]");
    if (!ap && !de) return;
    const id = (ap || de).dataset.approve || (ap || de).dataset.decline;
    const app = apps.find((x) => x.id === id);
    store.decide(id, ap ? "approved" : "declined", $(`#note-${id}`).value.trim());
    trade();
    $("[data-saved]").textContent = ap ? `${app.business} is approved. An email with a set-password link is queued (see Emails). Demo login: ${app.email} / demo-trade.` : `${app.business} is declined. An email is queued.`;
  };
}

// ---- tier editor -------------------------------------------------------------------
function tiers() {
  const t = store.state().tiers;
  let unit = t.unit;
  let rows = sortTiers(t.list).map((x) => ({ ...x }));
  let base = t.basePence;
  panel.innerHTML = `
    <h2 tabindex="-1">Trade price tiers <span class="sample-tag">Sample pricing</span></h2>
    <p>Set the base price and the discount for each quantity band. Buyers see changes straight away. Your published rates are £60 per kg and £55 per kg from 15kg: these samples are higher.</p>
    <form class="adm-card tier-form" data-tiers novalidate>
      <div class="tier-top">
        <div class="field"><label for="base">Base price per 100g unit (£)</label><input id="base" type="text" inputmode="decimal" value="${pounds(base)}" class="money"></div>
        <fieldset class="field"><legend>Show quantities in</legend>
          <div class="seg"><label><input type="radio" name="unit" value="100g" ${unit === "100g" ? "checked" : ""}><span>100g units</span></label><label><input type="radio" name="unit" value="kg" ${unit === "kg" ? "checked" : ""}><span>Kilos</span></label></div>
        </fieldset>
      </div>
      <table class="adm-table tier-table">
        <thead><tr><th scope="col">From</th><th scope="col">To <span class="hint">(blank = no limit)</span></th><th scope="col">Discount %</th><th scope="col"><span class="sr-only">Remove</span></th></tr></thead>
        <tbody data-rows></tbody>
      </table>
      <button type="button" class="link-btn" data-addrow>Add a tier</button>
      <div class="tier-check" data-problems role="alert"></div>
      <h3>Sample totals</h3>
      <table class="adm-table"><thead><tr><th scope="col">Units</th><th scope="col">Discount</th><th scope="col">Total</th></tr></thead><tbody data-samples></tbody></table>
      <div class="adm-actions"><button class="btn btn-ube" type="submit" data-save>Save tiers</button><button class="btn btn-line" type="button" data-restore>Restore sample tiers</button></div>
      <p class="saved" data-saved role="status"></p>
    </form>`;
  const f = $("[data-tiers]");
  const k = () => (unit === "kg" ? 10 : 1);
  const show = (u) => (u == null ? "" : unit === "kg" ? String(u / 10) : String(u));
  const read = (v) => { const s = String(v).trim(); if (s === "") return null; const n = Number(s) * k(); return Number.isFinite(n) ? Math.round(n * 1000) / 1000 : NaN; };

  function drawRows() {
    $("[data-rows]", f).innerHTML = rows.map((r, i) => `<tr>
      <td><input type="text" inputmode="decimal" data-i="${i}" data-k="min" value="${show(r.min)}" aria-label="Tier ${i + 1} from"></td>
      <td><input type="text" inputmode="decimal" data-i="${i}" data-k="max" value="${show(r.max)}" aria-label="Tier ${i + 1} to"></td>
      <td><input type="text" inputmode="numeric" data-i="${i}" data-k="discount" value="${r.discount}" aria-label="Tier ${i + 1} discount percent"></td>
      <td><button type="button" class="link-btn" data-del="${i}" aria-label="Remove tier ${i + 1}">Remove</button></td></tr>`).join("");
    check();
  }
  function check() {
    const probs = checkTiers(rows);
    const baseOk = base > 0;
    if (!baseOk) probs.unshift("Enter a base price like 12.99.");
    $("[data-problems]", f).innerHTML = probs.length ? `<p><strong>Fix before saving:</strong></p><ul>${probs.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : `<p class="ok">No gaps or overlaps.</p>`;
    $("[data-save]", f).disabled = probs.length > 0;
    const sample = [1, 9, 10, 24, 25, 49, 50, 100];
    $("[data-samples]", f).innerHTML = probs.length ? `<tr><td colspan="3">Fix the tiers to see sample totals.</td></tr>` : sample.map((u) => { const q = tradeQuote(u, rows, base); return `<tr><td>${unit === "kg" ? `${u / 10} kg` : u}</td><td>${q.discount}%</td><td>${formatGBP(q.total)}</td></tr>`; }).join("");
  }
  f.addEventListener("input", (e) => {
    const el = e.target;
    if (el.id === "base") { base = toPence(el.value) || 0; return check(); }
    if (el.dataset.k) {
      const v = el.dataset.k === "discount" ? Number(el.value.trim() || NaN) : read(el.value);
      rows[Number(el.dataset.i)][el.dataset.k] = v;
      check();
    }
  });
  f.addEventListener("change", (e) => { if (e.target.name === "unit") { unit = e.target.value; drawRows(); } });
  f.addEventListener("click", (e) => {
    if (e.target.closest("[data-addrow]")) {
      const last = rows.at(-1);
      if (last && last.max == null) last.max = last.min + 9;
      rows.push({ min: last ? (last.max ?? last.min) + 1 : 1, max: null, discount: last ? Math.min(90, last.discount + 5) : 0 });
      drawRows();
      $$(`[data-i="${rows.length - 1}"]`, f)[0].focus();
    }
    const del = e.target.closest("[data-del]");
    if (del) { rows.splice(Number(del.dataset.del), 1); drawRows(); }
    if (e.target.closest("[data-restore]")) { rows = [{ min: 1, max: 9, discount: 0 }, { min: 10, max: 24, discount: 10 }, { min: 25, max: 49, discount: 15 }, { min: 50, max: null, discount: 20 }]; base = 1299; f.base.value = "12.99"; drawRows(); }
  });
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    if (checkTiers(rows).length || !(base > 0)) return;
    store.update((s) => { s.tiers = { basePence: base, unit, list: sortTiers(rows).map((r) => ({ min: r.min, max: r.max, discount: r.discount })) }; });
    $("[data-saved]", f).textContent = "Saved. Approved trade buyers see these prices now.";
  });
  drawRows();
}

// ---- recipes ---------------------------------------------------------------------------
function recipes() {
  const r = findRecipe("ube-latte");
  const ings = r.ingredients.map((i) => ({ ...i }));
  panel.innerHTML = `
    <h2 tabindex="-1">Recipes</h2>
    <p>Six recipes are listed. In the demo the ube latte can be edited; the others move across in the full build.</p>
    <ul class="recipe-list">${RECIPES.map((x) => `<li>${esc(x.title)} <span class="hint">${x.full ? "Editable" : "Listed"}</span></li>`).join("")}</ul>
    <form class="adm-card" data-rform novalidate>
      <h3>Edit: Ube latte</h3>
      <fieldset class="ing-edit"><legend>Ingredients (for ${r.serves} serving)</legend>
        <div data-ings></div>
      </fieldset>
      <div class="field">
        <label for="rphoto">Photo</label>
        <div class="photo-edit">
          ${r.photoData ? `<img src="${r.photoData}" alt="Current photo" class="thumb">` : ui.photo(r.img, "Current photo", { cls: "thumb", sizes: "9rem", label: r.photo })}
          <input id="rphoto" type="file" accept="image/jpeg,image/png,image/webp">
        </div>
        <p class="hint">JPEG, PNG or WebP. We shrink it for the web.</p>
        <p class="field-error" data-err="photo"></p>
        ${r.photoData ? `<button type="button" class="link-btn" data-rmphoto>Remove photo</button>` : ""}
      </div>
      <div class="adm-actions"><button class="btn btn-ube" type="submit">Save recipe</button><a class="text-link" href="recipe.html?r=ube-latte">View recipe</a></div>
      <p class="saved" data-saved role="status"></p>
    </form>`;
  const f = $("[data-rform]");
  let photoData = r.photoData || null;
  const draw = () => {
    $("[data-ings]", f).innerHTML = ings.map((i, n) => `
      <div class="ing-row">
        <input type="text" inputmode="decimal" value="${i.qty ? i.qty[0] : ""}" data-n="${n}" data-k="lo" aria-label="Ingredient ${n + 1} amount, from">
        <input type="text" inputmode="decimal" value="${i.qty && i.qty[1] != null ? i.qty[1] : ""}" data-n="${n}" data-k="hi" aria-label="Ingredient ${n + 1} amount, up to (optional)">
        <select data-n="${n}" data-k="unit" aria-label="Ingredient ${n + 1} unit">${["", "tsp", "tbsp", "cup", "g", "ml"].map((u) => `<option ${u === i.unit ? "selected" : ""} value="${u}">${u || "no unit"}</option>`).join("")}</select>
        <input type="text" value="${esc(i.item)}" data-n="${n}" data-k="item" aria-label="Ingredient ${n + 1} name" class="ing-name">
        <span class="ing-preview">${esc(scaleIngredient(i, 1))}</span>
      </div>`).join("");
  };
  f.addEventListener("input", (e) => {
    const el = e.target, n = Number(el.dataset.n);
    if (!el.dataset.k) return;
    const i = ings[n];
    if (el.dataset.k === "item") i.item = el.value;
    if (el.dataset.k === "unit") i.unit = el.value;
    if (el.dataset.k === "lo" || el.dataset.k === "hi") {
      const lo = parseFloat($(`[data-n="${n}"][data-k="lo"]`, f).value), hi = parseFloat($(`[data-n="${n}"][data-k="hi"]`, f).value);
      i.qty = Number.isFinite(lo) ? (Number.isFinite(hi) && hi > lo ? [lo, hi] : [lo]) : null;
      el.closest(".ing-row").querySelector(".ing-preview").textContent = scaleIngredient(i, 1);
    }
  });
  f.addEventListener("change", (e) => {
    if (e.target.id !== "rphoto") return;
    const file = e.target.files[0];
    const err = $('[data-err="photo"]', f);
    err.textContent = "";
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { err.textContent = "Choose a JPEG, PNG or WebP image."; return; }
    if (file.size > 15e6) { err.textContent = "That file is over 15 MB. Choose a smaller one."; return; }
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 900 / img.width);
      const c = document.createElement("canvas");
      c.width = img.width * scale; c.height = img.height * scale;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      photoData = c.toDataURL("image/jpeg", 0.78);
      $(".thumb", f).outerHTML = `<img src="${photoData}" alt="New photo" class="thumb">`;
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => (err.textContent = "We could not read that image.");
    img.src = URL.createObjectURL(file);
  });
  f.addEventListener("click", (e) => { if (e.target.closest("[data-rmphoto]")) { photoData = null; store.update((s) => { if (s.recipeEdits["ube-latte"]) s.recipeEdits["ube-latte"].photoData = null; }); recipes(); } });
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    if (ings.some((i) => !i.item.trim())) { $("[data-saved]", f).textContent = "Every ingredient needs a name."; return; }
    try {
      store.update((s) => { s.recipeEdits["ube-latte"] = { ingredients: ings, photoData }; });
      $("[data-saved]", f).textContent = "Saved. The recipe page shows your changes now.";
    } catch { $("[data-saved]", f).textContent = "That photo is too large for the demo's storage. Try a smaller image."; }
  });
  draw();
}

// ---- emails the full build would send ---------------------------------------------------
function emails() {
  const out = store.state().outbox;
  panel.innerHTML = `
    <h2 tabindex="-1">Emails</h2>
    <p>The demo does not send email. These are the emails the full build would send.</p>
    ${out.length ? `<ul class="outbox">${out.map((m) => `<li><strong>${esc(m.subject)}</strong><span>To ${esc(m.to === "owner" ? "you (the owner)" : m.to)} · ${date(m.at)}</span></li>`).join("")}</ul>` : `<p class="empty-note">No emails yet. Place an order or approve a trade account.</p>`}`;
}

document.addEventListener("ubeba:change", () => { if (tab() === "orders" || tab() === "emails") render(); });
render();
