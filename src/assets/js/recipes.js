import * as ui from "./ui.js";
import { RECIPES, FILTERS } from "./data.js";
import { recipeWithEdits } from "./recipe-data.js";

ui.init();
const { $, $$, esc } = ui;
const grid = $("[data-grid]");
const bar = $("[data-filters]");
const slug = (f) => f.toLowerCase();

bar.innerHTML = ["All", ...FILTERS].map((f) => `<button type="button" class="chip" data-filter="${f === "All" ? "" : slug(f)}" aria-pressed="false">${f}</button>`).join("");

function apply(filter, push) {
  const list = RECIPES.filter((r) => !filter || r.filters.some((x) => slug(x) === filter));
  $$("[data-filter]", bar).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === filter)));
  const label = filter ? FILTERS.find((f) => slug(f) === filter) : "";
  $("[data-count]").textContent = `${list.length} ${list.length === 1 ? "recipe" : "recipes"}${label ? ` in ${label}` : ""}`;
  grid.innerHTML = list.length ? list.map((r0, i) => {
    const r = recipeWithEdits(r0);
    return `
    <a class="rtile rtile-${i === 0 ? "lead" : "n" + (i % 4)}" href="recipe.html?r=${r.slug}">
      ${r.photoData ? `<img class="rtile-img" src="${r.photoData}" alt="">` : ui.photo(r.img, "", { cls: "rtile-img", sizes: i === 0 ? "(min-width: 60rem) 50vw, 90vw" : "(min-width: 60rem) 25vw, 50vw", label: r.photo })}
      <div class="rtile-copy">
        <h2>${esc(r.title)}</h2>
        <p>${esc(r.time)} · ${r.filters.map(esc).join(", ")}</p>
        ${i === 0 ? `<p class="rtile-intro">${esc(r.intro)}</p>` : ""}
      </div>
    </a>`;
  }).join("") : `<div class="empty">${ui.art("slice-d", "art empty-art")}<p>No recipes here yet.</p><button class="btn btn-line" type="button" data-filter="">Show all recipes</button></div>`;
  const url = new URL(location.href);
  filter ? url.searchParams.set("filter", filter) : url.searchParams.delete("filter");
  history[push ? "pushState" : "replaceState"](null, "", url);
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-filter]");
  if (b) { apply(b.dataset.filter, true); ui.announce($("[data-count]").textContent); }
});
addEventListener("popstate", () => apply(new URLSearchParams(location.search).get("filter") || "", false));
const start = new URLSearchParams(location.search).get("filter") || "";
apply(FILTERS.some((f) => slug(f) === start) ? start : "", false);
