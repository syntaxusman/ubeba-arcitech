import * as ui from "./ui.js";
import * as store from "./store.js";
import { formatGBP } from "./pricing.js";
import { IMAGES } from "./data.js";

ui.init();
const { $, $$ } = ui;

// Pack picker tile: adds to cart without leaving the page.
const form = $("[data-quick-add]");
const pickImg = $("[data-pick-img]");
function showPhoto(id) {
  const name = `pack${id.replace("g", "")}`;
  const src = `/assets/img/${name}-${IMAGES[name].w[0]}.webp`;
  if (!pickImg || pickImg.getAttribute("src") === src) return;
  pickImg.classList.add("is-swapping");
  const next = new Image(); next.src = src;
  next.decode().catch(() => {}).then(() => { const [w, h] = IMAGES[name].ratio; const fig = pickImg.parentElement; fig.classList.toggle("is-portrait", h > w); fig.style.setProperty("--pick-bg", `url(${src})`); pickImg.src = src; pickImg.style.objectPosition = h > w ? "" : IMAGES[name].pos || ""; pickImg.classList.remove("is-swapping"); });
}
function showPack() {
  const p = store.pack(new FormData(form).get("pack"));
  showPhoto(p.id);
  const single = store.pack("100g").price;
  ui.rollPrice($("[data-price]", form), p.price);
  const per = Math.round(p.price / p.pouches);
  const saving = single * p.pouches - p.price;
  $("[data-per]", form).textContent = `${p.pouches} ${p.pouches === 1 ? "pouch" : "pouches"} · ${formatGBP(per)} per 100g${saving > 0 ? ` · save ${formatGBP(saving)}` : ""}`;
}
form.addEventListener("change", () => { showPack(); $("[data-error]", form).textContent = ""; ui.announce($("[data-per]", form).textContent.replace(/·/g, ",") + `, ${$("[data-price]", form).dataset.value}`); });
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const btn = $("[data-add]", form);
  const res = store.addRetail(new FormData(form).get("pack"), 1);
  if (!res.ok) { $("[data-error]", form).textContent = res.error; return; }
  btn.textContent = "Added";
  ui.announce("Added to cart.");
  ui.openCart();
  setTimeout(() => (btn.textContent = "Add to cart"), 1800);
});
showPack();
document.addEventListener("ubeba:change", showPack);

// Map pins: tap to read. Both places are always listed as text too.
$$(".pin").forEach((pin) => pin.addEventListener("click", () => {
  const on = pin.getAttribute("aria-expanded") !== "true";
  $$(".pin").forEach((p) => p.setAttribute("aria-expanded", "false"));
  $$(".place").forEach((p) => p.classList.remove("is-active"));
  if (on) {
    pin.setAttribute("aria-expanded", "true");
    const place = $(`#place-${pin.dataset.place}`);
    place.classList.add("is-active");
    if (innerWidth < 960) place.scrollIntoView({ block: "nearest", behavior: ui.reducedMotion() ? "auto" : "smooth" });
  }
}));

// Motion is an extra. If it fails to load, the page already works.
if (!ui.reducedMotion()) {
  import("./motion.js").then((m) => m.start()).catch((err) => console.warn("Motion skipped:", err));
}
