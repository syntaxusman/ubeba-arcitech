import * as ui from "./ui.js";
import * as store from "./store.js";
import { formatGBP } from "./pricing.js";

ui.init();
const { $, esc } = ui;
const box = $("[data-account]");

function render() {
  const u = store.user();
  if (!u) {
    box.innerHTML = `
      <div class="acct-grid">
        <form class="login" data-login novalidate>
          <h1>Log in</h1>
          <div class="field"><label for="li-email">Email</label><input id="li-email" name="email" type="email" autocomplete="username" required></div>
          <div class="field"><label for="li-pass">Password</label><input id="li-pass" name="password" type="password" autocomplete="current-password" required></div>
          <p class="field-error" data-err role="alert"></p>
          <button class="btn btn-ube" type="submit">Log in</button>
          <p class="hint">New trade buyer? <a href="wholesale.html">Apply for a trade account</a>.</p>
        </form>
        <aside class="demo-accounts">
          <h2>Demo accounts</h2>
          <p>Sample people only. Tap one to fill the form.</p>
          <ul>${store.state().accounts.filter((a) => a.password).map((a) => `
            <li><button type="button" class="acct-fill" data-email="${esc(a.email)}" data-pass="${esc(a.password)}">
              <strong>${esc(a.business || a.name)}</strong><span>${esc(a.email)} · ${a.role === "trade" ? "approved trade" : a.role === "pending" ? "trade, waiting" : "home customer"}</span></button></li>`).join("")}
          </ul>
        </aside>
      </div>`;
    const f = $("[data-login]");
    box.querySelectorAll(".acct-fill").forEach((b) => b.addEventListener("click", () => { f.email.value = b.dataset.email; f.password.value = b.dataset.pass; f.querySelector("button[type=submit]").focus(); }));
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const res = store.login(f.email.value, f.password.value);
      if (!res.ok) { $("[data-err]", f).textContent = res.error; f.email.setAttribute("aria-invalid", "true"); return; }
      if (res.user.role === "trade" || res.user.role === "pending") location.href = "wholesale.html";
      else render();
    });
    return;
  }
  const orders = store.state().orders.filter((o) => o.email === u.email);
  const status = { trade: "Approved trade account", pending: "Trade application waiting for approval", customer: "Customer account" }[u.role];
  box.innerHTML = `
    <h1>Hello, ${esc(u.name.split(" ")[0])}.</h1>
    <p class="acct-status">${esc(u.business ? `${u.business} · ` : "")}${status}</p>
    ${u.role !== "customer" ? `<p><a class="btn btn-ube" href="wholesale.html">${u.role === "trade" ? "Open the trade calculator" : "See application status"}</a></p>` : ""}
    <h2>Your orders</h2>
    ${orders.length ? `<ul class="acct-orders">${orders.map((o) => `<li><a href="order.html?id=${o.id}">#${o.id}</a><span>${new Date(o.created).toLocaleDateString("en-GB")}</span><span>${esc(o.status)}</span><strong>${formatGBP(o.total)}</strong></li>`).join("")}</ul>` : `<p>No orders yet. <a href="shop.html">Shop ube powder</a>.</p>`}
    <button type="button" class="btn btn-line" data-logout>Log out</button>`;
  $("[data-logout]").addEventListener("click", () => { store.logout(); render(); $("#li-email")?.focus(); });
}
render();
