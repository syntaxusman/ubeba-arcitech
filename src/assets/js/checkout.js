import * as ui from "./ui.js";
import * as store from "./store.js";
import { formatGBP } from "./pricing.js";

ui.init();
const { $, esc } = ui;
const form = $("[data-checkout-form]");

const u = store.user();
if (u) { form.name.value = u.name || ""; form.email.value = u.email || ""; }

function summary() {
  const c = store.priceCart();
  const box = $("[data-summary]");
  if (!c.lines.length) {
    box.innerHTML = `<div class="empty">${ui.art("slice-d", "art empty-art")}<p>Your cart is empty.</p><a class="btn btn-ube" href="shop.html">Shop ube powder</a></div>`;
    $("[data-place]").disabled = true;
    return c;
  }
  $("[data-place]").disabled = false;
  box.innerHTML = `<ul class="sum-lines">${c.lines.map((l) => `<li><span>${esc(l.label)}${l.kind === "retail" ? ` x ${l.qty}` : ""}${l.kind === "trade" ? `<small>Trade, ${l.discount}% off · Sample pricing</small>` : ""}</span><strong>${formatGBP(l.total)}</strong></li>`).join("")}</ul>
    <p class="sum-row"><span>Delivery</span><span>Set in the full build</span></p>
    <p class="sum-row sum-total"><span>Total</span><strong>${formatGBP(c.subtotal)}</strong></p>
    ${c.short ? `<p class="cart-stock">We only have ${c.stock} pouches. Lower a quantity in the cart by ${c.short}.</p>` : ""}
    <button type="button" class="link-btn" data-open-cart>Edit cart</button>`;
  $("[data-open-cart]", box).addEventListener("click", () => ui.openCart());
  return c;
}

const rules = {
  name: (v) => (v.trim().length < 2 ? "Enter your full name." : ""),
  email: (v) => (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "Enter an email address, like name@example.com." : ""),
  address: (v) => (v.trim().length < 6 ? "Enter your delivery address." : ""),
  postcode: (v) => (!/^[A-Za-z]{1,2}\d[A-Za-z\d]?\s*\d[A-Za-z]{2}$/.test(v.trim()) ? "Enter a UK postcode, like EH2 3JP." : ""),
};
function check(name) {
  const msg = rules[name](form[name].value);
  $(`[data-err="${name}"]`).textContent = msg;
  if (msg) form[name].setAttribute("aria-invalid", "true"); else form[name].removeAttribute("aria-invalid");
  return !msg;
}
Object.keys(rules).forEach((n) => form[n].addEventListener("input", () => form[n].getAttribute("aria-invalid") && check(n)));

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const bad = Object.keys(rules).filter((n) => !check(n));
  if (bad.length) { form[bad[0]].focus(); return; }
  const btn = $("[data-place]");
  btn.classList.add("is-busy"); btn.textContent = "Placing order";
  setTimeout(() => {
    const res = store.placeOrder({ name: form.name.value.trim(), email: form.email.value.trim(), address: `${form.address.value.trim()}, ${form.postcode.value.trim().toUpperCase()}` });
    if (!res.ok) {
      btn.classList.remove("is-busy"); btn.textContent = "Place order";
      $('[data-err="form"]').textContent = res.error;
      summary();
      return;
    }
    location.href = `order.html?id=${res.order.id}`;
  }, 700);
});

summary();
document.addEventListener("ubeba:change", summary);
