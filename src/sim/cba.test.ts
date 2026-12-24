import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_CBA,
  cashFlows,
  evaluate,
  flowsCSV,
  irr,
  npvAt,
  switchingValue,
  tornado,
  tradeResponse,
} from "./cba.ts";

const close = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test("no fall in distance means no new trade", () => {
  close(tradeResponse(0, 0.9), 0);
  assert.ok(tradeResponse(0.2, 0.9) > 0.2);
});

test("flows: three years of building, then life years of operation", () => {
  const fl = cashFlows(DEFAULT_CBA);
  assert.equal(fl.length, 3 + DEFAULT_CBA.life);
  close(
    fl.slice(0, 3).reduce((a, f) => a + f.cost, 0),
    DEFAULT_CBA.capex * DEFAULT_CBA.cf,
  );
  assert.equal(fl[2]!.benefit, 0);
  close(fl[3]!.saving, DEFAULT_CBA.tau * DEFAULT_CBA.d * DEFAULT_CBA.v0);
});

test("NPV is zero at the IRR and B/C > 1 exactly when NPV > 0", () => {
  const r = evaluate(DEFAULT_CBA);
  close(npvAt(DEFAULT_CBA, irr(DEFAULT_CBA)), 0, 1e-3);
  assert.equal(r.bcr > 1, r.npv > 0);
  close(r.npv, r.pvBenefit - r.pvCost);
});

test("hand check: one year of cost, one year of benefit", () => {
  // capex 100 at t=0..2 (30/40/30), cf 1, no O&M, one year of operation with saving 0.1·0.2·1000 = 20.
  const s = { ...DEFAULT_CBA, capex: 100, cf: 1, om: 0, life: 1, v0: 1000, gamma: 0, r: 0.1 };
  const want = -30 - 40 / 1.1 - 30 / 1.21 + 20 / 1.331;
  close(evaluate(s).npv, want);
});

test("delay lowers NPV; a higher discount rate lowers NPV", () => {
  const base = evaluate(DEFAULT_CBA).npv;
  assert.ok(evaluate({ ...DEFAULT_CBA, delay: 2 }).npv < base);
  assert.ok(evaluate({ ...DEFAULT_CBA, r: 0.12 }).npv < base);
});

test("switching value brings NPV to zero", () => {
  const s = { ...DEFAULT_CBA, r: 0.08 };
  assert.ok(evaluate(s).npv > 0);
  for (const k of ["capex", "v0", "d"] as const) {
    const sv = switchingValue(s, k)!;
    assert.ok(sv !== null);
    close(evaluate({ ...s, [k]: s[k] * (1 + sv) }).npv, 0, 1e-3);
  }
  assert.ok(switchingValue(s, "capex")! > 0);
  assert.ok(switchingValue(s, "v0")! < 0);
});

test("tornado is sorted by swing; double counting inflates NPV; CSV says illustrative", () => {
  const t = tornado(DEFAULT_CBA);
  for (let i = 1; i < t.length; i++)
    assert.ok(Math.abs(t[i - 1]!.hi - t[i - 1]!.lo) >= Math.abs(t[i]!.hi - t[i]!.lo));
  const r = evaluate(DEFAULT_CBA);
  assert.ok(r.npvDoubleCounted > r.npv);
  assert.match(flowsCSV(DEFAULT_CBA), /not a real one/);
});
