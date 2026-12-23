import * as ui from "./ui.js";
import * as store from "./store.js";
import { formatGBP } from "./pricing.js";
import { GALLERY } from "./data.js";

// Gallery: the chosen pack first, then the back of the pouch and the map photo.
let view = 0;
function showGallery(p) {
  const shots = [{ img: p.img, label: `${p.label} pack`, alt: p.alt }, ...GALLERY];
  const fig = $("[data-photo]");
  const key = `${p.id}:${view}`;
  if (fig.dataset.key !== key) {
    fig.dataset.key = key;
    const s = shots[view];
    fig.innerHTML = ui.photo(s.img, s.alt, { sizes: "(min-width: 60rem) 44vw, 90vw", eager: true, label: p.photo });
  }
  const thumbs = $("[data-thumbs]");
  if (thumbs.dataset.pack !== p.id) {
    thumbs.dataset.pack = p.id;
    thumbs.innerHTML = shots.map((s, i) => `<button type="button" class="thumb-btn" data-view="${i}" aria-pressed="${i === view}">${ui.photo(s.img, "", { sizes: "5rem" })}<span class="sr-only">${s.label}</span></button>`).join("");
  } else {
    thumbs.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.view) === view)));
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-thumbs] [data-view]");
  if (!b) return;
  view = Number(b.dataset.view);
  showGallery(current());
});

ui.init();
const { $, $$ } = ui;
const form = $("[data-buy]");
const qty = $("#qty");
const err = $("#qty-error");

// The pack comes from the link, so each pack can be shared: shop.html?pack=200g
const fromUrl = new URLSearchParams(location.search).get("pack");
if (store.pack(fromUrl)) form.querySelector(`input[value="${fromUrl}"]`).checked = true;

const current = () => store.pack(new FormData(form).get("pack"));
const maxQty = () => Math.floor(store.available() / current().pouches);

function stockMessage() {
  const p = current();
  const max = maxQty();
  const el = $("[data-stock]");
  el.className = "stock";
  if (store.state().stockPouches === 0) { el.textContent = "Out of stock. Check back soon."; el.classList.add("is-out"); }
  else if (max === 0) { el.textContent = store.available() === 0 ? "You have all our remaining pouches in your cart." : `Not enough pouches left for a ${p.label} pack. Try a smaller one.`; el.classList.add("is-out"); }
  else if (max <= 3) { el.textContent = `Only ${max} of this pack left.`; el.classList.add("is-low"); }
  else el.textContent = "In stock, ready to send.";
}

function render(announce = false) {
  const p = current();
  const single = store.pack("100g").price;
  const saving = single * p.pouches - p.price;
  const n = Math.max(1, Number(qty.value) || 1);
  $$("[data-pack-price]").forEach((el) => (el.textContent = formatGBP(store.pack(el.dataset.packPrice).price)));
  ui.rollPrice($("[data-price]"), p.price);
  $("[data-contents]").textContent = p.contents;
  $("[data-per]").textContent = `${formatGBP(Math.round(p.price / p.pouches))} per 100g`;
  const sv = $("[data-saving]");
  sv.hidden = saving <= 0;
  sv.textContent = saving > 0 ? `Save ${formatGBP(saving)} against single pouches` : "";
  showGallery(p);
  $("[data-total]").textContent = formatGBP(p.price * n);
  $("[data-sticky-name]").textContent = `Ube powder, ${p.label}${n > 1 ? ` x ${n}` : ""}`;
  $("[data-sticky-price]").textContent = formatGBP(p.price * n);
  const max = maxQty();
  $('[data-qty="1"]').disabled = n >= max;
  $('[data-qty="-1"]').disabled = n <= 1;
  const out = max === 0;
  $("[data-add]").disabled = out;
  $("[data-sticky-add]").disabled = out;
  $("[data-add]").textContent = out ? "Out of stock" : "Add to cart";
  stockMessage();
  if (announce) $("[data-price-live]").textContent = `${p.label} pack, ${p.contents}, ${formatGBP(p.price)}, ${$("[data-per]").textContent}. ${$("[data-stock]").textContent}`;
}

form.addEventListener("change", (e) => {
  if (e.target.name !== "pack") return;
  view = 0;
  const url = new URL(location.href);
  url.searchParams.set("pack", e.target.value);
  history.replaceState(null, "", url);
  if (Number(qty.value) > maxQty()) qty.value = Math.max(1, maxQty());
  err.textContent = "";
  render(true);
});

function setQty(n) {
  const max = maxQty();
  if (!Number.isInteger(n) || n < 1) { err.textContent = "Use a whole number of 1 or more."; qty.setAttribute("aria-invalid", "true"); return false; }
  if (n > max) {
    qty.value = Math.max(1, max);
    err.textContent = max ? `We only have ${max} of this pack left.` : "There are no packs of this size left.";
    qty.setAttribute("aria-invalid", "true");
    render();
    return false;
  }
  qty.value = n; err.textContent = ""; qty.removeAttribute("aria-invalid");
  render();
  return true;
}
$$("[data-qty]").forEach((b) => b.addEventListener("click", () => setQty((Number(qty.value) || 1) + Number(b.dataset.qty))));
qty.addEventListener("change", () => setQty(Number(qty.value.trim())));

function add(btn) {
  if (!setQty(Number(qty.value.trim()))) return;
  const res = store.addRetail(current().id, Number(qty.value));
  if (!res.ok) { err.textContent = res.error; return; }
  btn.textContent = "Added";
  ui.announce(`Added ${qty.value} x ${current().label} to cart.`);
  ui.openCart();
  qty.value = 1;
  setTimeout(() => render(), 1600);
}
form.addEventListener("submit", (e) => { e.preventDefault(); add($("[data-add]")); });
$("[data-sticky-add]").addEventListener("click", (e) => add(e.currentTarget));

// Phones: keep price and button in reach once the main button scrolls away.
const sticky = $("[data-sticky]");
const buyRow = $(".buy-row");
let ticking = false;
function updateSticky() {
  ticking = false;
  sticky.hidden = innerWidth >= 960 || buyRow.getBoundingClientRect().bottom > 0;
}
addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(updateSticky); } }, { passive: true });
addEventListener("resize", updateSticky);
updateSticky();

document.addEventListener("ubeba:change", () => render());
render();
