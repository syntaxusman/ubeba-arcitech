// Printable invoice. In the full build an established WooCommerce PDF invoice plugin does this.
import * as store from "./store.js";
import { formatGBP } from "./pricing.js";
import { esc } from "./ui.js";

const id = Number(new URLSearchParams(location.search).get("id"));
const o = store.state().orders.find((x) => x.id === id);
const box = document.querySelector("[data-invoice]");
if (!o) {
  box.innerHTML = `<h1>Invoice not found</h1><p>This order is not in this browser tab's demo data. <a href="admin.html#orders">Back to orders</a></p>`;
} else {
  document.title = `Invoice ${o.id} · Ubeba`;
  const label = (l) => (l.kind === "trade" ? `Ube powder, trade, 100g units (${l.discount}% off)` : `Ube powder, ${l.pack} pack`);
  const qty = (l) => (l.kind === "trade" ? l.units : l.qty);
  box.innerHTML = `
    <div class="inv-bar no-print"><a href="admin.html#orders/${o.id}">Back to order</a><button class="btn btn-ube" type="button" onclick="print()">Save as PDF</button></div>
    <header class="inv-head">
      <div><img class="inv-logo" src="assets/img/logo-192.png" width="96" height="96" alt="Ubeba"><p>Ubeba<br><span data-approval="client">Company name, address and VAT number to confirm</span><br>hello@ubeba.co.uk</p></div>
      <div class="inv-title"><h1>Invoice</h1><p>Invoice no. INV-${o.id}<br>Order #${o.id}<br>Date ${new Date(o.created).toLocaleDateString("en-GB")}</p></div>
    </header>
    <section class="inv-to"><h2>Bill to</h2><p>${esc(o.customer)}<br>${esc(o.email)}<br>${esc(o.address)}</p></section>
    <table class="inv-table">
      <thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Pouches</th><th scope="col">Amount</th></tr></thead>
      <tbody>${o.lines.map((l) => `<tr><td>${esc(label(l))}</td><td>${qty(l)}</td><td>${l.pouches}</td><td>${formatGBP(l.total)}</td></tr>`).join("")}</tbody>
      <tfoot><tr><th scope="row" colspan="3">Total</th><td>${formatGBP(o.total)}</td></tr></tfoot>
    </table>
    <p class="inv-note">Sample invoice from the demo site. VAT treatment, company number and payment terms are confirmed with the client before launch.${o.trade ? " Trade prices are sample pricing." : ""}</p>`;
}
