// Shared UI: header, menu, side cart, live announcer, rolling price, art helper.
import * as store from "./store.js";
import { formatGBP } from "./pricing.js";
import { IMAGES } from "./data.js";

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** <svg> for a sprite symbol, with its real proportions. */
// Responsive <img> for a photo in IMAGES. Falls back to a labelled brand-colour block when there is no photo.
export function photo(name, alt, { sizes = "(min-width: 60rem) 40vw, 90vw", cls = "", eager = false, label = "" } = {}) {
  const im = name && IMAGES[name];
  if (!im) return `<div class="photo ${cls}"><span>${escHtml(label || alt || "")}</span></div>`;
  const set = im.w.map((w) => `/assets/img/${name}-${w}.webp ${w}w`).join(", ");
  const [w, h] = im.ratio;
  return `<img class="${cls}" src="/assets/img/${name}-${im.w[im.w.length - 1]}.webp" srcset="${set}" sizes="${sizes}" width="${w}" height="${h}" alt="${escHtml(alt || "")}"${im.pos ? ` style="object-position:${im.pos}"` : ""}${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
}
const escHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function art(id, cls = "art") {
  const vb = document.getElementById(id)?.getAttribute("viewBox")?.split(" ") || [0, 0, 100, 100];
  return `<svg class="${cls}" aria-hidden="true" focusable="false" viewBox="0 0 ${vb[2]} ${vb[3]}"><use href="#${id}"/></svg>`;
}

export function announce(msg) {
  const el = $("#announcer");
  if (!el) return;
  el.textContent = "";
  setTimeout(() => (el.textContent = msg), 30);
}

// Smooth-scroll pause hooks (motion.js fills these in on desktop)
const scrollLock = { count: 0 };
export function pauseScroll() { scrollLock.count++; window.ubebaScroll?.stop(); document.documentElement.classList.add("is-locked"); }
export function resumeScroll() {
  scrollLock.count = Math.max(0, scrollLock.count - 1);
  if (!scrollLock.count) { window.ubebaScroll?.start(); document.documentElement.classList.remove("is-locked"); }
}

/** Keep focus inside an open panel; returns a release function. */
function trapFocus(panel, onEscape) {
  const prev = document.activeElement;
  const sel = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';
  const key = (e) => {
    if (e.key === "Escape") { onEscape(); return; }
    if (e.key !== "Tab") return;
    const f = $$(sel, panel).filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  };
  document.addEventListener("keydown", key);
  return () => { document.removeEventListener("keydown", key); prev?.focus?.(); };
}

// ---- rolling price -------------------------------------------------------
/** Renders a price whose digits roll to a new value in 250ms. */
export function rollPrice(el, pence) {
  const text = formatGBP(pence);
  if (el.dataset.value === text) return;
  const first = !el.dataset.value;
  el.dataset.value = text;
  const chars = el.querySelectorAll(":scope > [aria-hidden]");
  if (first || reducedMotion() || chars.length !== text.length) {
    el.innerHTML = `<span class="sr-only">${text}</span>` + [...text].map((c) => /\d/.test(c)
      ? `<span class="roll" aria-hidden="true"><span class="roll-size">${c}</span><span class="roll-strip" style="--d:${c}">${"0123456789".split("").map((d) => `<span>${d}</span>`).join("")}</span></span>`
      : `<span aria-hidden="true">${c}</span>`).join("");
    return;
  }
  el.firstElementChild.textContent = text;
  [...text].forEach((c, i) => {
    const strip = chars[i].querySelector(".roll-strip");
    if (strip) { strip.style.setProperty("--d", c); chars[i].querySelector(".roll-size").textContent = c; }
  });
}

// ---- header ----------------------------------------------------------------
function header() {
  const h = $(".site-header");
  if (!h) return;
  const onScroll = () => h.classList.toggle("is-small", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const here = location.pathname.replace(/\.html$/, "").replace(/\/index$/, "/") || "/";
  $$(".nav a, .menu-panel a").forEach((a) => { if (a.getAttribute("href") === here) a.setAttribute("aria-current", "page"); });

  const btn = $(".menu-btn");
  const panel = $("#menu");
  let release = null;
  const close = () => {
    panel.hidden = true; btn.setAttribute("aria-expanded", "false"); btn.textContent = "Menu";
    resumeScroll(); release?.(); release = null;
  };
  btn?.addEventListener("click", () => {
    if (!panel.hidden) return close();
    panel.hidden = false; btn.setAttribute("aria-expanded", "true"); btn.textContent = "Close";
    pauseScroll();
    release = trapFocus(h, close);
    $("a", panel)?.focus();
  });
  panel?.addEventListener("click", (e) => { if (e.target.closest("a")) close(); });
  addEventListener("resize", () => { if (innerWidth >= 960 && !panel.hidden) close(); });

  const acct = $("[data-account-link]");
  const u = store.user();
  if (acct && u) acct.textContent = u.role === "trade" ? "Trade account" : "Account";
}

// ---- side cart -------------------------------------------------------------
let drawerRelease = null;
export function openCart(focusEl) {
  const d = $("#cart");
  if (!d || !d.hidden) { renderCart(); return; }
  renderCart();
  d.hidden = false;
  requestAnimationFrame(() => d.classList.add("is-open"));
  pauseScroll();
  drawerRelease = trapFocus($(".cart-panel", d), closeCart);
  (focusEl ? $(focusEl, d) : $(".cart-close", d))?.focus();
}
export function closeCart() {
  const d = $("#cart");
  if (!d || d.hidden) return;
  d.classList.remove("is-open");
  const done = () => { d.hidden = true; };
  reducedMotion() ? done() : setTimeout(done, 260);
  resumeScroll();
  drawerRelease?.();
  drawerRelease = null;
}

export function renderCart() {
  const c = store.priceCart();
  const count = c.lines.reduce((n, l) => n + (l.kind === "trade" ? 1 : l.qty), 0);
  $$(".cart-count").forEach((el) => { el.textContent = count; el.setAttribute("aria-label", `${count} ${count === 1 ? "item" : "items"}`); });
  const body = $("#cart .cart-body");
  if (!body) return;
  if (!c.lines.length) {
    body.innerHTML = `<div class="cart-empty">${art("slice-d", "art cart-empty-art")}<p>Your cart is empty.</p><a class="btn btn-ube" href="/shop">Shop ube powder</a></div>`;
    $("#cart .cart-foot").hidden = true;
    return;
  }
  $("#cart .cart-foot").hidden = false;
  body.innerHTML = `<ul class="cart-lines">${c.lines.map((l, i) => `
    <li class="cart-line">
      <div class="cart-thumb">${photo(l.kind === "trade" ? "pack300" : store.pack(l.pack).img, "", { sizes: "4rem" })}</div>
      <div class="cart-info">
        <p class="cart-name">${esc(l.label)}</p>
        <p class="cart-meta">${l.kind === "trade" ? `Trade price, ${l.discount}% off · Sample pricing` : esc(l.contents)}</p>
        <div class="qty qty-sm" data-line="${i}">
          <button type="button" data-step="-1" aria-label="One fewer">−</button>
          <input type="text" inputmode="numeric" value="${l.kind === "trade" ? l.units : l.qty}" aria-label="Quantity of ${esc(l.label)}">
          <button type="button" data-step="1" aria-label="One more">+</button>
        </div>
        <p class="field-error" data-line-error="${i}" role="alert"></p>
      </div>
      <div class="cart-right">
        <p class="cart-price">${formatGBP(l.total)}</p>
        <button type="button" class="link-btn" data-remove="${i}">Remove</button>
      </div>
    </li>`).join("")}</ul>`;
  $("#cart [data-subtotal]").textContent = formatGBP(c.subtotal);
  const warn = $("#cart [data-stock-warning]");
  warn.hidden = !c.short;
  warn.textContent = c.short ? `We only have ${c.stock} pouches. Lower a quantity by ${c.short} to check out.` : "";
  $("#cart [data-checkout]").toggleAttribute("aria-disabled", !!c.short);
}

function cart() {
  const d = $("#cart");
  if (!d) return;
  $$("[data-open-cart]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); openCart(); }));
  d.addEventListener("click", (e) => {
    if (e.target === d || e.target.closest(".cart-close")) return closeCart();
    const step = e.target.closest("[data-step]");
    if (step) {
      const wrap = step.closest("[data-line]");
      const i = Number(wrap.dataset.line);
      const input = $("input", wrap);
      const res = store.setQty(i, Number(input.value) + Number(step.dataset.step));
      if (!res.ok) { $(`[data-line-error="${i}"]`, d).textContent = res.error; return; }
      renderCart();
      $(`[data-line="${i}"] [data-step="${step.dataset.step}"]`, d)?.focus();
      announce(`Cart updated. Subtotal ${$("[data-subtotal]", d).textContent}.`);
    }
    const rm = e.target.closest("[data-remove]");
    if (rm) { store.removeLine(Number(rm.dataset.remove)); renderCart(); $(".cart-close", d).focus(); announce("Removed from cart."); }
    const co = e.target.closest("[data-checkout]");
    if (co && co.hasAttribute("aria-disabled")) e.preventDefault();
  });
  d.addEventListener("change", (e) => {
    const wrap = e.target.closest("[data-line]");
    if (!wrap) return;
    const i = Number(wrap.dataset.line);
    const n = Number(e.target.value);
    if (!Number.isInteger(n) || n < 0) { $(`[data-line-error="${i}"]`, d).textContent = "Use a whole number."; return; }
    const res = store.setQty(i, n);
    if (!res.ok) { $(`[data-line-error="${i}"]`, d).textContent = res.error; return; }
    renderCart();
  });
}

// ---- demo bar --------------------------------------------------------------
function demoBar() {
  $("[data-reset-demo]")?.addEventListener("click", () => {
    if (confirm("Reset the demo? This clears the cart, sample orders you placed and any changes in the owner view.")) { store.reset(); location.reload(); }
  });
}

export function init() {
  document.documentElement.classList.add("js");
  header();
  cart();
  demoBar();
  renderCart();
  document.addEventListener("ubeba:change", renderCart);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCart(); });
}
