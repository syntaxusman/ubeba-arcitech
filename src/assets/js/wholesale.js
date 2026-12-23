import * as ui from "./ui.js";
import * as store from "./store.js";
import { formatGBP, tradeQuote, validateUnits, nextTierSuggestion, bestRetail, sortTiers, MAX_UNITS } from "./pricing.js";

ui.init();
const { $, $$, esc } = ui;
const box = $("[data-ws]");

function render() {
  const u = store.user();
  if (u?.role === "trade") return calculator(u);
  if (u?.role === "pending") return waiting(u);
  return applyForm();
}

// ---- not a trade buyer: offer + application ---------------------------------
const FIELDS = [
  ["business", "Business name", "text", "organization", true],
  ["contact", "Contact name", "text", "name", true],
  ["email", "Email", "email", "email", true],
  ["phone", "Phone", "tel", "tel", true],
  ["address", "Business address", "textarea", "street-address", true],
];
function applyForm() {
  box.innerHTML = `
    <div class="ws-grid">
      <ul class="ws-points">
        <li><strong>Pouch by pouch.</strong> Order any number of 100g pouches. The more you order, the lower the price per pouch.</li>
        <li><strong>One stock, one product.</strong> The same 100g pouches our home customers buy.</li>
        <li><strong>Prices after approval.</strong> We look at each application by hand, then email you a link to set your password.</li>
      </ul>
      <form class="apply" data-apply novalidate>
        <h2>Apply for a trade account</h2>
        ${FIELDS.map(([n, l, t, ac]) => `<div class="field"><label for="ap-${n}">${l}</label>${t === "textarea" ? `<textarea id="ap-${n}" name="${n}" autocomplete="${ac}"></textarea>` : `<input id="ap-${n}" name="${n}" type="${t}" autocomplete="${ac}">`}<p class="field-error" data-err="${n}"></p></div>`).join("")}
        <div class="field"><label for="ap-type">Business type</label><select id="ap-type" name="type"><option value="">Choose one</option><option>Café</option><option>Bakery</option><option>Dessert bar</option><option>Restaurant</option><option>Shop</option><option>Other</option></select><p class="field-error" data-err="type"></p></div>
        <div class="field"><label for="ap-volume">Expected monthly volume</label><select id="ap-volume" name="volume"><option value="">Choose one</option><option>1 to 9 units</option><option>10 to 24 units</option><option>25 to 49 units</option><option>50 units or more</option></select><p class="hint">One unit is one 100g pouch.</p><p class="field-error" data-err="volume"></p></div>
        <div class="field"><label for="ap-vat">VAT number <span class="hint">(if you have one)</span></label><input id="ap-vat" name="vat" type="text"><p class="field-error" data-err="vat"></p></div>
        <button class="btn btn-ube" type="submit">Send application</button>
        <p class="hint">Already approved? <a href="account.html">Log in</a>.</p>
      </form>
    </div>`;
  const f = $("[data-apply]");
  const rules = {
    business: (v) => (v.trim().length < 2 ? "Enter your business name." : ""),
    contact: (v) => (v.trim().length < 2 ? "Enter a contact name." : ""),
    email: (v) => (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "Enter an email address, like name@example.com." : store.state().applications.some((a) => a.email === v.trim().toLowerCase()) ? "That email already has an application." : ""),
    phone: (v) => (v.replace(/[\s()+-]/g, "").length < 10 || /[^\d\s()+-]/.test(v) ? "Enter a phone number, like 07700 900123." : ""),
    address: (v) => (v.trim().length < 8 ? "Enter the business address." : ""),
    type: (v) => (!v ? "Choose a business type." : ""),
    volume: (v) => (!v ? "Choose a rough monthly volume." : ""),
    vat: (v) => (v.trim() && !/^(GB)?\s?\d{3}\s?\d{4}\s?\d{2}(\s?\d{3})?$/i.test(v.trim()) ? "A UK VAT number looks like GB123456789. Leave it blank if you do not have one." : ""),
  };
  const check = (n) => { const m = rules[n](f[n].value); $(`[data-err="${n}"]`, f).textContent = m; m ? f[n].setAttribute("aria-invalid", "true") : f[n].removeAttribute("aria-invalid"); return !m; };
  // Clear an error as soon as it is fixed, while typing, so nothing shifts under the pointer at submit time.
  Object.keys(rules).forEach((n) => ["input", "change"].forEach((ev) => f[n].addEventListener(ev, () => f[n].getAttribute("aria-invalid") && check(n))));
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const bad = Object.keys(rules).filter((n) => !check(n));
    if (bad.length) { f[bad[0]].focus(); return; }
    const data = Object.fromEntries(Object.keys(rules).map((n) => [n, f[n].value.trim()]));
    data.email = data.email.toLowerCase();
    store.apply(data);
    waiting(store.user(), true);
  });
}

function waiting(u, justSent = false) {
  box.innerHTML = `
    <div class="ws-wait">
      ${ui.art("slice-c", "art wait-art")}
      <h2 tabindex="-1" data-focus>${justSent ? "Thank you. Your application is in." : "Your application is waiting for approval."}</h2>
      <p>${esc(u.business || "Your business")} · ${esc(u.email)}</p>
      <p>We read every application by hand. When it is approved, we email you a link to set your password, and your trade prices appear on this page.${justSent ? " We have also sent you an email to confirm we have it." : ""}</p>
      <p class="notice"><strong>Demo:</strong> open the <a href="admin.html#trade">owner view</a> to approve it, then come back here.</p>
      <button class="link-btn" type="button" data-logout>Log out</button>
    </div>`;
  $("[data-logout]").addEventListener("click", () => { store.logout(); render(); });
  if (justSent) $("[data-focus]").focus();
}

// ---- approved trade buyer: calculator -----------------------------------------
function calculator(u) {
  const t = store.state().tiers;
  const tiers = sortTiers(t.list);
  box.innerHTML = `
    <div class="calc-wrap">
      <div class="calc-head">
        <h2>Price an order</h2>
        <p>${esc(u.business)} · logged in as ${esc(u.email)} <button class="link-btn" type="button" data-logout>Log out</button></p>
      </div>
      <form class="calc" data-calc novalidate>
        <div class="field">
          <label for="units">How many 100g units?</label>
          <div class="units-row">
            <div class="qty qty-lg">
              <button type="button" data-step="-1" aria-label="One fewer unit">−</button>
              <input id="units" name="units" type="text" inputmode="numeric" value="10" aria-describedby="units-err units-hint" autocomplete="off">
              <button type="button" data-step="1" aria-label="One more unit">+</button>
            </div>
            <input class="slider" type="range" min="1" max="100" value="10" aria-label="Drag to choose units, 1 to 100" data-slider>
          </div>
          <p class="hint" id="units-hint">Type any whole number from 1 to ${MAX_UNITS}, step, or drag.</p>
          <p class="field-error" id="units-err" role="alert"></p>
        </div>

        <div class="pouch-line" data-pouches aria-hidden="true"></div>
        <p class="tier-progress" data-progress></p>

        <dl class="calc-out">
          <div><dt>Unit price</dt><dd data-o="unit"></dd></div>
          <div><dt>Discount</dt><dd data-o="discount"></dd></div>
          <div><dt>You save</dt><dd data-o="saving"></dd></div>
          <div class="calc-total"><dt>Total <span class="sample-tag">Sample pricing</span></dt><dd data-o="total"></dd></div>
        </dl>
        <p class="sr-only" aria-live="polite" data-live></p>
        <p class="suggest" data-suggest hidden></p>
        <p class="demo-flag" data-retail hidden></p>
        <button class="btn btn-mango" type="submit" data-add>Add to cart</button>
      </form>
      <aside class="tiers">
        <h3>Your tiers <span class="sample-tag">Sample pricing</span></h3>
        <table>
          <thead><tr><th scope="col">Units</th><th scope="col">Discount</th><th scope="col">Per unit</th></tr></thead>
          <tbody>${tiers.map((x) => `<tr data-tier="${x.min}"><td>${x.min}${x.max == null ? " or more" : ` to ${x.max}`}</td><td>${x.discount}%</td><td>${formatGBP(Math.round(t.basePence * (100 - x.discount) / 100))}</td></tr>`).join("")}</tbody>
        </table>
        <p class="hint">Prices exclude delivery. Totals are worked out on the whole order, then rounded once.</p>
      </aside>
    </div>`;

  const f = $("[data-calc]");
  const input = f.units;
  const slider = $("[data-slider]", f);
  let liveTimer;

  function show(n) {
    const q = tradeQuote(n, tiers, t.basePence);
    $('[data-o="unit"]', f).textContent = formatGBP(q.unitPence);
    $('[data-o="discount"]', f).textContent = `${q.discount}%`;
    $('[data-o="saving"]', f).textContent = formatGBP(q.saving);
    ui.rollPrice($('[data-o="total"]', f), q.total);
    $$("[data-tier]").forEach((r) => r.classList.toggle("is-on", Number(r.dataset.tier) === q.tier?.min));

    // pouches filling toward the next tier
    const next = tiers.find((x) => x.min > n);
    const from = q.tier?.min ?? 1;
    const line = $("[data-pouches]", f);
    if (next) {
      const slots = Math.min(next.min - from, 25);
      const filled = Math.min(slots, n - from + 1);
      line.innerHTML = Array.from({ length: slots }, (_, i) => `<span class="pouch${i < filled ? " is-full" : ""}"></span>`).join("");
      const more = next.min - n;
      $("[data-progress]", f).textContent = `${more} more ${more === 1 ? "unit" : "units"} to reach ${next.discount}% off.`;
    } else {
      line.innerHTML = `<span class="pouch is-full is-top"></span>`.repeat(6);
      $("[data-progress]", f).textContent = `You are on the best rate, ${q.discount}% off.`;
    }

    const sug = nextTierSuggestion(n, tiers, t.basePence);
    const s = $("[data-suggest]", f);
    s.hidden = !sug;
    if (sug) s.innerHTML = `${sug.units} units cost ${formatGBP(sug.total)}${sug.saves ? `, ${formatGBP(sug.saves)} less than ${n}` : `, the same as ${n}`}. <button type="button" class="link-btn" data-take="${sug.units}">Order ${sug.units} instead</button>`;

    const retail = n <= 300 ? bestRetail(n, store.packs()) : null;
    const r = $("[data-retail]", f);
    r.hidden = !(retail && retail.total < q.total);
    if (retail && retail.total < q.total) r.textContent = `Demo note: retail packs would cost ${formatGBP(retail.total)} for ${n} units, less than this sample trade price. Real trade rates must fix this before launch.`;

    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => {
      $("[data-live]", f).textContent = `${n} units: ${formatGBP(q.total)} total, ${q.discount}% off, ${formatGBP(q.unitPence)} per unit. Sample pricing.${sug ? ` Tip: ${sug.units} units cost ${formatGBP(sug.total)}.` : ""}`;
    }, 450);
  }

  function setUnits(raw, from) {
    const v = validateUnits(raw);
    const err = $("#units-err");
    if (!v.ok) {
      err.textContent = v.error; input.setAttribute("aria-invalid", "true");
      $("[data-add]", f).disabled = true;
      return;
    }
    err.textContent = ""; input.removeAttribute("aria-invalid");
    $("[data-add]", f).disabled = false;
    if (from !== "input") input.value = v.value;
    if (from !== "slider") slider.value = Math.min(100, v.value);
    slider.style.setProperty("--p", `${(Math.min(100, v.value) - 1) / 99 * 100}%`);
    show(v.value);
  }

  input.addEventListener("input", () => setUnits(input.value, "input"));
  slider.addEventListener("input", () => setUnits(slider.value, "slider"));
  $$("[data-step]", f).forEach((b) => b.addEventListener("click", () => {
    const v = validateUnits(input.value);
    setUnits(Math.max(1, (v.ok ? v.value : 1) + Number(b.dataset.step)));
  }));
  f.addEventListener("click", (e) => { const tk = e.target.closest("[data-take]"); if (tk) { setUnits(tk.dataset.take); input.focus(); } });
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const res = store.addTrade(input.value);
    if (!res.ok) { $("#units-err").textContent = res.error; return; }
    $("[data-add]", f).textContent = "Added";
    ui.openCart();
    setTimeout(() => ($("[data-add]", f).textContent = "Add to cart"), 1600);
  });
  $("[data-logout]").addEventListener("click", () => { store.logout(); render(); });
  setUnits(10);
}

render();
