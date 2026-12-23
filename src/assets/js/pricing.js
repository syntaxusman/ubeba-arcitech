// The one pricing function set. Calculator, cart, checkout and orders all call this.
// Money is integer pence. Trade totals are rounded once, on the line total.
// In the full build this module runs on the server (PHP port in ubeba-trade); the browser never sets a price.

export const SAMPLE_TIERS = Object.freeze([
  { min: 1, max: 9, discount: 0 },
  { min: 10, max: 24, discount: 10 },
  { min: 25, max: 49, discount: 15 },
  { min: 50, max: null, discount: 20 },
]);

export const MAX_UNITS = 9999;

export function formatGBP(pence) {
  const sign = pence < 0 ? "-" : "";
  const p = Math.abs(Math.round(pence));
  return `${sign}£${Math.floor(p / 100)}.${String(p % 100).padStart(2, "0")}`;
}

/** Whole numbers from 1 up. Returns { ok, value } or { ok:false, error }. */
export function validateUnits(input, max = MAX_UNITS) {
  const s = String(input ?? "").trim();
  if (s === "") return { ok: false, error: "Enter how many 100g units you need." };
  if (!/^\d+$/.test(s)) {
    if (/^-/.test(s)) return { ok: false, error: "Use a number of 1 or more." };
    return { ok: false, error: "Use whole units only, such as 12. Each unit is one 100g pouch." };
  }
  const n = Number(s);
  if (n < 1) return { ok: false, error: "Use a number of 1 or more." };
  if (n > max) return { ok: false, error: `For more than ${max} units, contact us for a quote.` };
  return { ok: true, value: n };
}

export function sortTiers(tiers) {
  return [...tiers].sort((a, b) => a.min - b.min);
}

export function tierFor(units, tiers = SAMPLE_TIERS) {
  return sortTiers(tiers).find((t) => units >= t.min && (t.max == null || units <= t.max)) || null;
}

/** Price a trade line. Full price first, discount, then round once. */
export function tradeQuote(units, tiers = SAMPLE_TIERS, basePence = 1299) {
  const v = validateUnits(units);
  if (!v.ok) throw new RangeError(v.error);
  const tier = tierFor(v.value, tiers);
  const discount = tier ? tier.discount : 0;
  const full = v.value * basePence;
  const total = Math.round((full * (100 - discount)) / 100);
  return {
    units: v.value,
    discount,
    unitPence: Math.round((basePence * (100 - discount)) / 100), // shown only; never multiplied
    full,
    total,
    saving: full - total,
    tier,
  };
}

/** If a bigger order in the next tier costs the same or less, suggest it. */
export function nextTierSuggestion(units, tiers = SAMPLE_TIERS, basePence = 1299) {
  const now = tradeQuote(units, tiers, basePence);
  const next = sortTiers(tiers).find((t) => t.min > units);
  if (!next) return null;
  const then = tradeQuote(next.min, tiers, basePence);
  if (then.total <= now.total) return { units: next.min, total: then.total, saves: now.total - then.total, extra: next.min - units };
  return null;
}

/** Cheapest way to buy n pouches from retail packs (pouches -> price). */
export function bestRetail(n, packs) {
  const best = [0];
  const pick = [null];
  for (let i = 1; i <= n; i++) {
    best[i] = Infinity;
    for (const p of packs) {
      if (p.pouches <= i && best[i - p.pouches] + p.price < best[i]) {
        best[i] = best[i - p.pouches] + p.price;
        pick[i] = p;
      }
    }
  }
  const mix = {};
  for (let i = n; i > 0; i -= pick[i].pouches) mix[pick[i].id] = (mix[pick[i].id] || 0) + 1;
  return { total: best[n], mix };
}

/** Tier list checks for the owner's editor. */
export function checkTiers(tiers) {
  const problems = [];
  const t = sortTiers(tiers);
  if (!t.length) return ["Add at least one tier."];
  t.forEach((x, i) => {
    if (!Number.isInteger(x.min) || x.min < 1) problems.push(`Tier ${i + 1}: the lowest quantity must be a whole number of 1 or more.`);
    if (x.max != null && (!Number.isInteger(x.max) || x.max < x.min)) problems.push(`Tier ${i + 1}: the highest quantity must be at least ${x.min}.`);
    if (!(x.discount >= 0 && x.discount <= 90)) problems.push(`Tier ${i + 1}: discount must be between 0% and 90%.`);
  });
  if (t[0].min !== 1) problems.push(`Gap: nothing covers 1 to ${t[0].min - 1} units.`);
  for (let i = 1; i < t.length; i++) {
    const prevMax = t[i - 1].max;
    if (prevMax == null) { problems.push(`Overlap: tier ${i} has no upper limit, so it overlaps tier ${i + 1}.`); continue; }
    if (t[i].min <= prevMax) problems.push(`Overlap: ${t[i].min} to ${prevMax} units are in two tiers.`);
    if (t[i].min > prevMax + 1) problems.push(`Gap: nothing covers ${prevMax + 1} to ${t[i].min - 1} units.`);
  }
  if (t[t.length - 1].max != null) problems.push(`Gap: nothing covers more than ${t[t.length - 1].max} units.`);
  return problems;
}
