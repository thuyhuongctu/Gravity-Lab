import assert from "node:assert/strict";
import { test } from "node:test";
import {
  NP,
  PROJECTS,
  PROVINCES,
  TRUE_BORDER,
  TRUE_GAMMA,
  baselineFlows,
  fitGravity,
  flowsCSV,
  marketAccess,
  observedFlows,
  projectEffect,
  roadDistances,
  straightDistances,
} from "./region.ts";

const close = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test("road distances: symmetric, never shorter than the straight line, connected", () => {
  const D = roadDistances();
  const S = straightDistances();
  for (let i = 0; i < NP; i++)
    for (let j = 0; j < NP; j++) {
      close(D[i]![j]!, D[j]![i]!);
      assert.ok(Number.isFinite(D[i]![j]!));
      if (i !== j) assert.ok(D[i]![j]! >= S[i]![j]! - 1e-9);
    }
});

test("a project never lengthens a shortest path, and shortens some", () => {
  const D0 = roadDistances();
  for (const p of PROJECTS) {
    const D1 = roadDistances(p.id);
    let shorter = 0;
    for (let i = 0; i < NP; i++)
      for (let j = 0; j < NP; j++) {
        assert.ok(D1[i]![j]! <= D0[i]![j]! + 1e-9);
        if (D1[i]![j]! < D0[i]![j]! - 1e-9) shorter++;
      }
    assert.ok(shorter > 0, p.id);
  }
});

test("baseline is balanced at each province's GRDP", () => {
  const X = baselineFlows();
  PROVINCES.forEach((p, i) => {
    close(X[i]!.reduce((a, b) => a + b, 0) / p.grdp, 1, 1e-9);
    close(X.reduce((a, r) => a + r[i]!, 0) / p.grdp, 1, 1e-9);
  });
});

test("PPML on noise-free flows recovers γ and the border with road distance, not with straight lines", () => {
  const X = baselineFlows();
  const road = fitGravity(X, roadDistances());
  close(road.gamma, TRUE_GAMMA, 1e-6);
  close(road.border, TRUE_BORDER, 1e-6);
  const st = fitGravity(X, straightDistances());
  assert.ok(Math.abs(st.gamma - TRUE_GAMMA) > 0.1);
  const noisy = fitGravity(observedFlows(0.3, 1), roadDistances());
  assert.ok(Math.abs(noisy.gamma - TRUE_GAMMA) < 0.3);
});

test("project effects: market access only rises; provinces at the ends of a bridge gain", () => {
  for (const p of PROJECTS) {
    const e = projectEffect(p.id, TRUE_GAMMA, 5);
    for (const m of e.maChange) assert.ok(m >= -1e-12);
    const ends = [...p.add, ...p.upgrade].flatMap((x) => [x.a, x.b]);
    for (const k of ends) assert.ok(e.welfare[k]! > 0, `${p.id} ${k}`);
    assert.ok(e.regionGain > 0);
  }
  const ma = marketAccess(roadDistances(), TRUE_GAMMA);
  assert.equal(ma.length, NP);
});

test("CSV says simulated", () => {
  assert.match(flowsCSV(baselineFlows()), /simulated provinces, not real data/);
});
