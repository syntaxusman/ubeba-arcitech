import * as ui from "./ui.js";
import * as store from "./store.js";
import { formatGBP } from "./pricing.js";

ui.init();
const { $, esc } = ui;
const id = Number(new URLSearchParams(location.search).get("id"));
const o = store.state().orders.find((x) => x.id === id);
const box = $("[data-order]");

if (!o) {
  box.innerHTML = `<h1>We could not find that order.</h1><p>Orders in this demo only last for this browser tab. <a href="shop.html">Back to the shop</a>.</p>`;
} else {
  const label = (l) => (l.kind === "trade" ? `Trade ube powder, ${l.units} x 100g (${l.discount}% off)` : `Ube powder, ${l.pack} x ${l.qty}`);
  box.innerHTML = `
    ${ui.art("mug", "art done-art")}
    <h1>Thank you, ${esc(o.customer.split(" ")[0])}.</h1>
    <p class="done-lede">Order #${o.id} is placed. In the full build a confirmation email goes to ${esc(o.email)}.</p>
    <ul class="sum-lines">${o.lines.map((l) => `<li><span>${esc(label(l))}</span><strong>${formatGBP(l.total)}</strong></li>`).join("")}</ul>
    <p class="sum-row sum-total"><span>Total</span><strong>${formatGBP(o.total)}</strong></p>
    <p class="done-meta">${esc(o.payment)}. Delivering to ${esc(o.address)}.</p>
    <div class="done-actions"><a class="btn btn-ube" href="recipe.html?r=ube-latte">Make your first latte</a><a class="btn btn-line" href="admin.html#orders">See it in the owner view</a></div>`;
}
