import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_FTA, N, simulate } from "./fta.ts";
import {
  DEFAULT_LAG,
  baselineFlows,
  conditionalGE,
  fitLags,
  fullGE,
  generalEquilibrium,
  lagDo,
  members,
  newPartners,
} from "./fta-ge.ts";

const close = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);
const ones = () => Array.from({ length: N }, () => new Array<number>(N).fill(1));

test("without noise or zeros the lag model recovers both effects exactly", () => {
  for (const seed of [3, 7]) {
    const panel = simulate({ ...DEFAULT_FTA, beta: 0.2, lagBeta: 0.3, noise: 0, zeros: 0, seed });
    const f = fitLags(panel);
    close(f.withLag.b0, 0.2, 1e-4);
    close(f.withLag.b1, 0.3, 1e-4);
    close(f.withLag.total, 0.5, 1e-4);
    assert.ok(f.only.b < 0.5 - 0.02, "the current-only model misses part of the phase-in");
  }
});

test("lag 0 leaves the original world unchanged", () => {
  const a = simulate({ ...DEFAULT_FTA });
  const b = simulate({ ...DEFAULT_FTA, lagBeta: 0 });
  assert.deepEqual(a, b);
});

test("baseline is balanced: output equals expenditure", () => {
  const X = baselineFlows();
  for (let i = 0; i < N; i++) {
    const y = X[i]!.reduce((a, b) => a + b, 0);
    const e = X.reduce((a, r) => a + r[i]!, 0);
    close(y / e, 1, 1e-8);
  }
});

test("no shock: nothing moves", () => {
  const X = baselineFlows();
  const c = conditionalGE(X, ones());
  const f = fullGE(X, ones(), 5);
  for (let i = 0; i < N; i++) {
    close(f.phat[i]!, 1, 1e-9);
    close(f.welfare[i]!, 0, 1e-9);
    for (let j = 0; j < N; j++) close(c[i]![j]!, 1, 1e-9);
  }
});

test("conditional GE keeps outputs and expenditures; full GE clears markets", () => {
  const X = baselineFlows();
  const sc = { kind: "new" as const, partner: newPartners()[0]! };
  const g = generalEquilibrium(X, sc, 0.5, 5);
  for (let i = 0; i < N; i++) {
    const y0 = X[i]!.reduce((a, b) => a + b, 0);
    const y1 = X[i]!.reduce((a, x, j) => a + x * g.xhatCond[i]![j]!, 0);
    close(y1 / y0, 1, 1e-8);
    const yf = X[i]!.reduce((a, x, j) => a + x * g.xhatFull[i]![j]!, 0);
    close(yf / y0, 1 + g.price[i]!, 1e-8);
  }
});

test("a new FTA: members gain, non-members' exports fall (trade diversion)", () => {
  const X = baselineFlows();
  const sc = { kind: "new" as const, partner: newPartners()[0]! };
  const g = generalEquilibrium(X, sc, 0.5, 5);
  const mem = members(sc);
  for (let i = 0; i < N; i++) {
    if (mem.has(i)) {
      assert.ok(g.welfare[i]! > 0);
      assert.ok(g.exportsFull[i]! > 0);
      assert.ok(g.exportsCond[i]! < g.exportsPartial[i]!, "GE dampens the direct effect");
    } else {
      close(g.exportsPartial[i]!, 0);
      assert.ok(g.exportsCond[i]! < 0);
    }
  }
});

test("removing Vietnam's FTAs lowers its welfare; the do-file uses lincom", () => {
  const g = generalEquilibrium(baselineFlows(), { kind: "remove" }, 0.5, 5);
  assert.ok(g.welfare[0]! < 0);
  assert.match(lagDo(DEFAULT_LAG), /lincom fta \+ fta_lag4/);
});
