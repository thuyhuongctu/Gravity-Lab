import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_CBA, evaluate } from "./cba.ts";
import {
  DEFAULT_DIST,
  DEFAULT_RISK,
  distribution,
  drawSettings,
  histogram,
  monteCarloNpv,
  triangular,
  triMean,
} from "./cba-risk.ts";

const close = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test("triangular inverse CDF: ends, mode and mean", () => {
  close(triangular(0, -1, 0, 2), -1);
  close(triangular(1, -1, 0, 2), 2);
  close(triangular(1 / 3, -1, 0, 2), 0); // F(mode) = (c − a)/(b − a) = 1/3
  let s = 0;
  const n = 20000;
  for (let k = 0; k < n; k++) s += triangular((k + 0.5) / n, -1, 0, 2);
  close(s / n, triMean(-1, 0, 2), 1e-3);
});

test("draws apply the shocks to capital, trade, distance and timing", () => {
  const us = [1, 0, 0.5, 0.99];
  let k = 0;
  const d = drawSettings(DEFAULT_CBA, DEFAULT_RISK, () => us[k++]!);
  close(d.capex, DEFAULT_CBA.capex * (1 + DEFAULT_RISK.overrunMax));
  close(d.v0, DEFAULT_CBA.v0 * (1 + 0.2));
  assert.equal(d.delay, DEFAULT_CBA.delay);
});

test("Monte Carlo is reproducible and worse tails raise the chance of a loss", () => {
  const a = monteCarloNpv(DEFAULT_CBA, DEFAULT_RISK);
  const b = monteCarloNpv(DEFAULT_CBA, DEFAULT_RISK);
  assert.deepEqual(a.npvs, b.npvs);
  const worse = monteCarloNpv(DEFAULT_CBA, { ...DEFAULT_RISK, overrunMax: 1 });
  assert.ok(worse.probNeg > a.probNeg);
  assert.ok(a.mean < evaluate(DEFAULT_CBA).npv, "skewed risks pull the mean below the forecast");
});

test("histogram counts every draw", () => {
  const h = histogram([1, 2, 2, 3, 10], 4);
  assert.equal(
    h.counts.reduce((a, b) => a + b, 0),
    5,
  );
});

test("distribution adds up to the national NPV, whatever the split", () => {
  const npv = evaluate(DEFAULT_CBA).npv;
  for (const d of [
    DEFAULT_DIST,
    { shares: [1, 1, 1] as [number, number, number], localShare: 0 },
    { shares: [0.2, 0.2, 0.6] as [number, number, number], localShare: 0.8 },
  ]) {
    const rows = distribution(DEFAULT_CBA, d);
    close(
      rows.reduce((a, r) => a + r.net, 0),
      npv,
      1e-6,
    );
  }
});
