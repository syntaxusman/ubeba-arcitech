// Session-only demo state. Everything resets when the browser tab session ends.
// This stands in for WooCommerce + the ubeba-trade plugin until the backend exists.
import { PRODUCT, SAMPLE_ACCOUNTS } from "./data.js";
import { SAMPLE_TIERS, tradeQuote, validateUnits } from "./pricing.js";

const KEY = "ubeba-demo-v1";

function seed() {
  const day = (d) => new Date(Date.UTC(2026, 11, d, 10, 24)).toISOString();
  return {
    version: 1,
    stockPouches: 14,
    prices: Object.fromEntries(PRODUCT.packs.map((p) => [p.id, p.price])),
    tiers: { basePence: 1299, unit: "100g", list: SAMPLE_TIERS.map((t) => ({ ...t })) },
    cart: [],
    user: null,
    accounts: SAMPLE_ACCOUNTS.map((a) => ({ ...a })),
    applications: [
      {
        id: "A-1001", status: "approved", created: day(12), business: "Little Fern Café", contact: "Sam Okafor",
        email: "cafe@example.com", phone: "07700 900123", address: "12 Sample Street, Edinburgh, EH1 1AA",
        type: "Café", volume: "25 to 49 units", vat: "GB000000000", note: "Approved after a tasting.",
      },
      {
        id: "A-1002", status: "pending", created: day(21), business: "Rise & Crumb Bakery", contact: "Jo Ramos",
        email: "bakery@example.com", phone: "07700 900456", address: "4 Example Lane, Glasgow, G1 1AA",
        type: "Bakery", volume: "10 to 24 units", vat: "", note: "",
      },
    ],
    orders: [
      {
        id: 1042, created: day(18), status: "Completed", customer: "Priya Shah", email: "home@example.com",
        address: "8 Demo Road, Leeds, LS1 1AA", lines: [{ kind: "retail", pack: "300g", qty: 1, pouches: 3, total: 3699 }],
        total: 3699, sample: true,
      },
      {
        id: 1043, created: day(22), status: "Processing", customer: "Tom Price", email: "tom@example.com",
        address: "22 Test Avenue, Bristol, BS1 1AA", lines: [{ kind: "retail", pack: "100g", qty: 2, pouches: 2, total: 2598 }],
        total: 2598, sample: true,
      },
    ],
    nextOrder: 1044,
    recipeEdits: {},
    outbox: [], // emails the full build would send
  };
}

let cache = null;
export function state() {
  if (cache) return cache;
  try { cache = JSON.parse(sessionStorage.getItem(KEY)) || seed(); } catch { cache = seed(); }
  return cache;
}
export function save() {
  try { sessionStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* private mode: keep in memory */ }
  document.dispatchEvent(new CustomEvent("ubeba:change"));
}
export function update(fn) { fn(state()); save(); }
export function reset() { cache = seed(); save(); }

// ---- catalogue --------------------------------------------------------
export function packs() {
  const s = state();
  return PRODUCT.packs.map((p) => ({ ...p, price: s.prices[p.id] }));
}
export const pack = (id) => packs().find((p) => p.id === id);

// ---- users ------------------------------------------------------------
export const user = () => state().user;
export const isTrade = () => state().user?.role === "trade";
export function login(email, password) {
  const s = state();
  const acct = s.accounts.find((a) => a.email.toLowerCase() === String(email).trim().toLowerCase());
  if (!acct || acct.password !== password) return { ok: false, error: "That email and password do not match a demo account." };
  const app = s.applications.find((a) => a.email === acct.email);
  if (app && acct.role !== "customer") acct.role = app.status === "approved" ? "trade" : app.status === "declined" ? "customer" : "pending";
  s.user = { email: acct.email, name: acct.name, role: acct.role, business: acct.business };
  save();
  return { ok: true, user: s.user };
}
export function logout() {
  update((s) => {
    s.user = null;
    s.cart = s.cart.filter((l) => l.kind !== "trade"); // trade prices leave with the trade login
  });
}

// ---- cart (server-side rules in the full build) --------------------------
export function linePouches(l) { return l.kind === "trade" ? l.units : pack(l.pack).pouches * l.qty; }
export function cartPouches(cart = state().cart) { return cart.reduce((n, l) => n + linePouches(l), 0); }
export function available() { return Math.max(0, state().stockPouches - cartPouches()); }

/** Prices every line from current rules. Never trusts a stored price. */
export function priceCart() {
  const s = state();
  const lines = s.cart
    .filter((l) => l.kind !== "trade" || isTrade())
    .map((l) => {
      if (l.kind === "trade") {
        const q = tradeQuote(l.units, s.tiers.list, s.tiers.basePence);
        return { ...l, pouches: l.units, total: q.total, unitPence: q.unitPence, discount: q.discount, label: `Trade ube powder, ${l.units} x 100g` };
      }
      const p = pack(l.pack);
      return { ...l, pouches: p.pouches * l.qty, total: p.price * l.qty, label: `Ube powder, ${p.label}`, contents: p.contents };
    });
  const pouches = lines.reduce((n, l) => n + l.pouches, 0);
  const subtotal = lines.reduce((n, l) => n + l.total, 0);
  const short = pouches > s.stockPouches ? pouches - s.stockPouches : 0;
  return { lines, pouches, subtotal, short, stock: s.stockPouches };
}

export function addRetail(packId, qty) {
  const p = pack(packId);
  if (!p || !Number.isInteger(qty) || qty < 1) return { ok: false, error: "Choose a pack and a quantity of 1 or more." };
  if (p.pouches * qty > available()) return { ok: false, error: stockError(p.pouches * qty) };
  update((s) => {
    const line = s.cart.find((l) => l.kind === "retail" && l.pack === packId);
    if (line) line.qty += qty; else s.cart.push({ kind: "retail", pack: packId, qty });
  });
  return { ok: true };
}
export function addTrade(units) {
  if (!isTrade()) return { ok: false, error: "Log in with an approved trade account to order at trade prices." };
  const v = validateUnits(units);
  if (!v.ok) return v;
  const inCartTrade = state().cart.filter((l) => l.kind === "trade").reduce((n, l) => n + l.units, 0);
  if (v.value > available() + inCartTrade) return { ok: false, error: stockError(v.value) };
  update((s) => {
    s.cart = s.cart.filter((l) => l.kind !== "trade");
    s.cart.push({ kind: "trade", units: v.value });
  });
  return { ok: true };
}
export function setQty(index, qty) {
  const s = state();
  const l = s.cart[index];
  if (!l) return { ok: false };
  if (qty < 1) { s.cart.splice(index, 1); save(); return { ok: true }; }
  const others = cartPouches(s.cart.filter((_, i) => i !== index));
  const need = l.kind === "trade" ? qty : pack(l.pack).pouches * qty;
  if (others + need > s.stockPouches) return { ok: false, error: stockError(need) };
  if (l.kind === "trade") l.units = qty; else l.qty = qty;
  save();
  return { ok: true };
}
export function removeLine(index) { update((s) => s.cart.splice(index, 1)); }
function stockError(need) {
  const left = available();
  if (left === 0) return "Sorry, there are no pouches left to add.";
  return `Only ${left} ${left === 1 ? "pouch is" : "pouches are"} left, and this needs ${need}.`;
}

// ---- orders -----------------------------------------------------------
export function placeOrder(details) {
  const priced = priceCart();
  if (!priced.lines.length) return { ok: false, error: "Your cart is empty." };
  if (priced.short) return { ok: false, error: `We are ${priced.short} ${priced.short === 1 ? "pouch" : "pouches"} short for this order. Please lower a quantity.` };
  let order;
  update((s) => {
    order = {
      id: s.nextOrder++, created: new Date().toISOString(), status: "Processing",
      customer: details.name, email: details.email, address: details.address,
      trade: priced.lines.some((l) => l.kind === "trade"),
      lines: priced.lines.map(({ kind, pack, qty, units, pouches, total, discount }) => ({ kind, pack, qty, units, pouches, total, discount })),
      total: priced.subtotal, payment: "Demo payment (test mode, no money taken)",
    };
    s.orders.unshift(order);
    s.stockPouches -= priced.pouches;
    s.cart = [];
    s.outbox.unshift({ to: details.email, subject: `Your Ubeba order #${order.id}`, at: order.created });
  });
  return { ok: true, order };
}
export function refundOrder(id) {
  let back = 0;
  update((s) => {
    const o = s.orders.find((x) => x.id === id);
    if (!o || o.status === "Refunded") return;
    if (!o.sample) { back = o.lines.reduce((n, l) => n + l.pouches, 0); s.stockPouches += back; }
    o.status = "Refunded";
  });
  return back;
}

// ---- trade applications ---------------------------------------------------
export function apply(form) {
  let app;
  update((s) => {
    app = { id: `A-${1001 + s.applications.length}`, status: "pending", created: new Date().toISOString(), note: "", ...form };
    s.applications.unshift(app);
    if (!s.accounts.find((a) => a.email === app.email)) {
      s.accounts.push({ email: app.email, password: null, role: "pending", name: app.contact, business: app.business });
    }
    s.user = { email: app.email, name: app.contact, role: "pending", business: app.business };
    s.outbox.unshift({ to: app.email, subject: "We have your trade application", at: app.created });
    s.outbox.unshift({ to: "owner", subject: `New trade application: ${app.business}`, at: app.created });
  });
  return app;
}
export function decide(id, status, note) {
  update((s) => {
    const app = s.applications.find((a) => a.id === id);
    if (!app) return;
    app.status = status;
    app.note = note || "";
    const acct = s.accounts.find((a) => a.email === app.email);
    if (acct) {
      acct.role = status === "approved" ? "trade" : "customer";
      if (status === "approved" && !acct.password) acct.password = "demo-trade"; // full build: set-password link
    }
    if (s.user?.email === app.email) s.user.role = acct?.role || s.user.role;
    s.outbox.unshift({
      to: app.email,
      subject: status === "approved" ? "Your Ubeba trade account is ready" : "About your Ubeba trade application",
      at: new Date().toISOString(),
    });
  });
}
