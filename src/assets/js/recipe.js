import * as ui from "./ui.js";
import { findRecipe, scaleIngredient } from "./recipe-data.js";

ui.init();
const { $, $$, esc } = ui;
const slug = new URLSearchParams(location.search).get("r") || "ube-latte";
const r = findRecipe(slug);
const box = $("[data-recipe]");

if (!r) {
  document.title = "Recipe not found · Ubeba";
  box.innerHTML = `<div class="wrap missing"><h1>We could not find that recipe.</h1><p><a href="recipes.html">See all recipes</a></p></div>`;
} else if (!r.full) {
  document.title = `${r.title} · Ubeba`;
  box.innerHTML = `
    <div class="wrap r-stub">
      ${ui.photo(r.img, r.alt, { cls: "r-photo r-img", eager: true, label: r.photo })}
      <div>
        <p class="r-meta">${esc(r.time)} · ${r.filters.map(esc).join(", ")}</p>
        <h1>${esc(r.title)}</h1>
        <p class="r-intro">${esc(r.intro)}</p>
        <p class="notice">The full method for this recipe moves across from the current site in the full build. The ube latte shows how every recipe page will work.</p>
        <div class="r-actions"><a class="btn btn-ube" href="recipe.html?r=ube-latte">See the ube latte</a><a class="btn btn-line" href="shop.html">Shop the ube</a></div>
      </div>
    </div>`;
} else {
  document.title = `${r.title} · Ubeba`;
  let serves = Number(new URLSearchParams(location.search).get("serves")) || r.serves;
  serves = Math.min(12, Math.max(1, serves));
  const methods = Object.keys(r.methods);
  box.innerHTML = `
    <article class="recipe">
      <header class="r-head">
        <div class="r-head-copy">
          <p class="r-meta">${esc(r.time)} · ${r.filters.map(esc).join(", ")}</p>
          <h1>${esc(r.title)}</h1>
          <p class="r-intro">${esc(r.intro)}</p>
          <a class="btn btn-ube" href="shop.html">Shop the ube</a>
        </div>
        ${r.photoData ? `<img class="r-photo r-img" src="${r.photoData}" alt="${esc(r.title)}">` : ui.photo(r.img, r.alt, { cls: "r-photo r-img", eager: true, label: r.photo })}
        <svg class="art r-art" aria-hidden="true" viewBox="0 0 10 10"><use href="#whisk"/></svg>
      </header>

      <div class="r-body">
        <section class="r-ingredients" aria-labelledby="ing-title">
          <div class="r-sec-head">
            <h2 id="ing-title">Ingredients</h2>
            <div class="serves">
              <span id="serves-label">Serves</span>
              <div class="qty" role="group" aria-labelledby="serves-label">
                <button type="button" data-serves="-1" aria-label="Fewer servings">−</button>
                <output data-serves-out aria-live="polite">${serves}</output>
                <button type="button" data-serves="1" aria-label="More servings">+</button>
              </div>
            </div>
          </div>
          <ul class="ing-list" data-ing></ul>
          <p class="hint">Amounts round to kitchen measures as you change servings.</p>
        </section>

        <section class="r-method" aria-labelledby="method-title">
          <div class="r-sec-head">
            <h2 id="method-title">Method</h2>
            <div class="seg" role="radiogroup" aria-label="Hot or iced">
              ${methods.map((m, i) => `<label><input type="radio" name="method" value="${m}" ${i === 0 ? "checked" : ""}><span>${m}</span></label>`).join("")}
            </div>
          </div>
          <ol class="steps" data-steps></ol>
          <div class="r-tools">
            <label class="switch"><input type="checkbox" data-wake><span>Keep my screen on while I cook</span></label>
            <p class="hint" data-wake-msg aria-live="polite"></p>
            <button type="button" class="link-btn" data-print>Print this recipe</button>
          </div>
        </section>

        <section class="r-addons" aria-labelledby="add-title">
          <h2 id="add-title">Make it yours</h2>
          <dl>${r.addons.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
        </section>
      </div>

      <aside class="r-shop on-dark">
        <svg class="art" aria-hidden="true" viewBox="0 0 10 10"><use href="#stack-1"/></svg>
        <p>Made with Ubeba ube powder. Each latte uses 1 to 2 teaspoons.</p>
        <a class="btn btn-mango" href="shop.html">Shop the ube</a>
      </aside>
    </article>`;
  // give inline svgs their proportions
  $$("svg use", box).forEach((u) => { const id = u.getAttribute("href").slice(1); const vb = document.getElementById(id)?.getAttribute("viewBox")?.split(" "); if (vb) u.parentElement.setAttribute("viewBox", `0 0 ${vb[2]} ${vb[3]}`); });

  const renderIng = () => {
    const factor = serves / r.serves;
    $("[data-ing]").innerHTML = r.ingredients.map((i) => `<li><span class="amt">${esc(scaleIngredient(i, factor))}</span><span>${esc(i.item)}</span></li>`).join("");
    $("[data-serves-out]").textContent = serves;
    $('[data-serves="-1"]').disabled = serves <= 1;
    $('[data-serves="1"]').disabled = serves >= 12;
    const url = new URL(location.href);
    serves === r.serves ? url.searchParams.delete("serves") : url.searchParams.set("serves", serves);
    history.replaceState(null, "", url);
  };
  $$("[data-serves]").forEach((b) => b.addEventListener("click", () => { serves = Math.min(12, Math.max(1, serves + Number(b.dataset.serves))); renderIng(); }));

  const renderSteps = () => {
    const m = $('input[name="method"]:checked').value;
    $("[data-steps]").innerHTML = r.methods[m].map((s, i) => `<li><label><input type="checkbox"><span class="step-n">${i + 1}</span><span class="step-t">${esc(s)}</span></label></li>`).join("");
  };
  $$('input[name="method"]').forEach((x) => x.addEventListener("change", renderSteps));

  // Keep the screen awake while cooking
  let lock = null;
  $("[data-wake]").addEventListener("change", async (e) => {
    const msg = $("[data-wake-msg]");
    if (!("wakeLock" in navigator)) { msg.textContent = "This browser cannot keep the screen on. Try Chrome, Edge or Safari 16.4 or later."; e.target.checked = false; return; }
    try {
      if (e.target.checked) { lock = await navigator.wakeLock.request("screen"); msg.textContent = "Your screen will stay on while this page is open."; }
      else { await lock?.release(); lock = null; msg.textContent = "Screen will sleep as normal."; }
    } catch { msg.textContent = "Could not keep the screen on. Low battery mode can block it."; e.target.checked = false; }
  });
  document.addEventListener("visibilitychange", async () => { if (lock && document.visibilityState === "visible") lock = await navigator.wakeLock.request("screen").catch(() => null); });
  $("[data-print]").addEventListener("click", () => print());

  // Recipe data for search engines (rendered on the server in the full build)
  const ld = {
    "@context": "https://schema.org", "@type": "Recipe", name: r.title, description: r.intro,
    recipeYield: `${r.serves} serving`, totalTime: r.timeISO, recipeCategory: r.filters.join(", "),
    recipeIngredient: r.ingredients.map((i) => `${scaleIngredient(i, 1)} ${i.item}`.trim()),
    recipeInstructions: r.methods.Hot.map((t) => ({ "@type": "HowToStep", text: t })),
    author: { "@type": "Organization", name: "Ubeba" },
  };
  const s = document.createElement("script");
  s.type = "application/ld+json"; s.textContent = JSON.stringify(ld);
  document.head.append(s);

  renderIng();
  renderSteps();
}
