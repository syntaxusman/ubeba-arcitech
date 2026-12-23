// Recipe helpers shared by the recipe page, grid and owner view.
import { RECIPES } from "./data.js";
import { state } from "./store.js";

export function recipeWithEdits(r) {
  const e = state().recipeEdits[r.slug];
  if (!e) return r;
  return { ...r, ingredients: e.ingredients || r.ingredients, photoData: e.photoData || null };
}
export const findRecipe = (slug) => {
  const r = RECIPES.find((x) => x.slug === slug);
  return r ? recipeWithEdits(r) : null;
};

const FRACTIONS = { 0.25: "¼", 0.5: "½", 0.75: "¾", 0.33: "⅓", 0.67: "⅔" };
function nice(v, step) {
  const r = Math.max(step, Math.round(v / step) * step);
  const whole = Math.floor(r + 1e-9);
  const frac = Math.round((r - whole) * 100) / 100;
  const f = FRACTIONS[frac] || (frac ? String(frac).slice(1) : "");
  return whole ? `${whole}${f}` : f || "0";
}
const plural = (unit, v) => (unit === "cup" && v > 1 ? "cups" : unit);

/** Scale an ingredient and round to kitchen measures. Returns display text. */
export function scaleIngredient(ing, factor) {
  if (!ing.qty) return "";
  const vals = ing.qty.map((q) => q * factor);
  let unit = ing.unit;
  let step = 0.25;
  if (unit === "tsp" && vals[0] >= 3) { unit = "tbsp"; vals.forEach((v, i) => (vals[i] = v / 3)); step = 0.5; }
  else if (unit === "tsp" && vals[0] > 2) step = 0.5;
  if (unit === "cup") step = 0.25;
  const shown = vals.map((v) => nice(v, step));
  const max = vals.at(-1);
  return `${shown.join(" to ")} ${plural(unit, max)}`.trim();
}
