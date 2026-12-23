import { test } from "node:test";
import assert from "node:assert/strict";
import {
  tradeQuote, validateUnits, nextTierSuggestion, bestRetail, checkTiers, formatGBP, SAMPLE_TIERS,
} from "../src/assets/js/pricing.js";

const PACKS = [
  { id: "100g", pouches: 1, price: 1299 },
  { id: "200g", pouches: 2, price: 2499 },
  { id: "300g", pouches: 3, price: 3699 },
];

test("PRD test quantities: unit price, saving, total", () => {
  const rows = [
    [1, 0, 1299, 0, 1299],
    [10, 10, 1169, 1299, 11691],
    [25, 15, 1104, 4871, 27604],
    [50, 20, 1039, 12990, 51960],
  ];
  for (const [u, d, unit, saving, total] of rows) {
    const q = tradeQuote(u);
    assert.equal(q.discount, d, `discount at ${u}`);
    assert.equal(q.unitPence, unit, `unit at ${u}`);
    assert.equal(q.saving, saving, `saving at ${u}`);
    assert.equal(q.total, total, `total at ${u}`);
  }
});

test("rounds once on the line total, not per unit", () => {
  assert.equal(tradeQuote(25).total, 27604);
  assert.notEqual(tradeQuote(25).total, 1104 * 25); // 27600 would be wrong
});

test("tier edges 9, 24, 49", () => {
  assert.equal(tradeQuote(9).total, 11691);
  assert.equal(tradeQuote(9).discount, 0);
  assert.equal(tradeQuote(24).total, 28058);
  assert.equal(tradeQuote(24).discount, 10);
  assert.equal(tradeQuote(49).discount, 15);
  assert.equal(tradeQuote(49).total, 54103);
});

test("suggests the next tier when it costs less", () => {
  assert.deepEqual(nextTierSuggestion(24), { units: 25, total: 27604, saves: 454, extra: 1 });
  assert.equal(nextTierSuggestion(48).units, 50);
  assert.equal(nextTierSuggestion(49).units, 50);
  assert.equal(nextTierSuggestion(9).units, 10); // 9 and 10 both cost £116.91
  assert.equal(nextTierSuggestion(5), null);
  assert.equal(nextTierSuggestion(60), null);
});

test("invalid input is refused with a reason", () => {
  for (const bad of ["", "0", "-3", "2.5", "abc", "1e3", " ", "10000"]) {
    const v = validateUnits(bad);
    assert.equal(v.ok, false, `should refuse ${JSON.stringify(bad)}`);
    assert.ok(v.error.length > 5);
  }
  assert.throws(() => tradeQuote("0"), RangeError);
  assert.deepEqual(validateUnits(" 12 "), { ok: true, value: 12 });
});

test("retail can beat sample trade pricing (PRD conflict is real)", () => {
  assert.equal(bestRetail(9, PACKS).total, 11097);
  assert.ok(bestRetail(9, PACKS).total < tradeQuote(9).total);
});

test("tier checks find gaps and overlaps", () => {
  assert.deepEqual(checkTiers(SAMPLE_TIERS), []);
  const gap = checkTiers([{ min: 1, max: 9, discount: 0 }, { min: 12, max: null, discount: 10 }]);
  assert.match(gap.join(" "), /Gap: nothing covers 10 to 11/);
  const lap = checkTiers([{ min: 1, max: 12, discount: 0 }, { min: 10, max: null, discount: 10 }]);
  assert.match(lap.join(" "), /Overlap: 10 to 12/);
});

test("formats pounds", () => {
  assert.equal(formatGBP(27604), "£276.04");
  assert.equal(formatGBP(5), "£0.05");
});
