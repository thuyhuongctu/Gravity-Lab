import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_FTA, N, T, estimateAll, ftaIn, ftaPct, panelCSV, simulate } from "./fta.ts";

test("the panel has every pair, domestic flows included, in every period", () => {
  const p = simulate(DEFAULT_FTA);
  assert.equal(p.length, N * N * T);
  assert.ok(p.filter((o) => o.border === 0).every((o) => o.trade > 0));
});

test("the share of zeros follows the setting", () => {
  const p = simulate({ ...DEFAULT_FTA, zeros: 0.2 });
  const intl = p.filter((o) => o.border === 1);
  const share = intl.filter((o) => o.trade === 0).length / intl.length;
  assert.ok(Math.abs(share - 0.2) < 0.01, `${share}`);
});

test("FTAs are symmetric and switch on in their period", () => {
  assert.equal(ftaIn(0, 1, 1), 0);
  assert.equal(ftaIn(0, 1, 2), 1);
  assert.equal(ftaIn(1, 0, 2), 1);
  assert.equal(ftaIn(0, 0, 5), 0);
});

test("with no noise, zeros or endogeneity, PPML with pair effects recovers β exactly", () => {
  for (const seed of [3, 7, 11]) {
    const r = estimateAll(simulate({ beta: 0.5, endo: 0, zeros: 0, noise: 0, seed })).find(
      (x) => x.id === "pair",
    )!;
    assert.ok(Math.abs(r.beta - 0.5) < 1e-6, `${seed}: ${r.beta}`);
  }
});

test("without pair effects, multilateral resistance and distance still bias the naive model", () => {
  const r = estimateAll(simulate({ beta: 0.5, endo: 0, zeros: 0, noise: 0, seed: 11 }));
  assert.ok(Math.abs(r.find((x) => x.id === "naive")!.beta - 0.5) > 0.1);
});

test("endogeneity biases the specifications without pair effects upward, not the pair model", () => {
  const s = { ...DEFAULT_FTA, endo: 1, zeros: 0, noise: 0.3 };
  const r = estimateAll(simulate(s));
  const by = (id: string) => r.find((x) => x.id === id)!;
  assert.ok(by("ppmlfe").beta > s.beta + 0.3, `${by("ppmlfe").beta}`);
  assert.ok(Math.abs(by("pair").beta - s.beta) < 0.25, `${by("pair").beta}`);
});

test("the CSV says it is simulated", () => {
  assert.match(panelCSV(simulate(DEFAULT_FTA), DEFAULT_FTA), /simulated panel, not real data/);
  assert.ok(Math.abs(ftaPct(Math.log(2)) - 100) < 1e-9);
});
