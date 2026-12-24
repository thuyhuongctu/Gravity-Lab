import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_WEIGHTS,
  DIM_KEYS,
  correlation,
  economic,
  institutional,
  km,
  language,
  pairDistances,
  partnersOf,
  rankByResistance,
  spread,
} from "./distances.ts";
import { DIST_ISO, GDPPC, WGI } from "./distances-data.ts";

const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test("data cover the seventeen economies; only Taiwan lacks GDP per capita", () => {
  assert.equal(DIST_ISO.length, 17);
  for (const c of DIST_ISO) assert.equal(WGI[c]!.length, 6);
  assert.deepEqual(
    DIST_ISO.filter((c) => GDPPC[c] === undefined),
    ["TWN"],
  );
});

test("every distance is zero to oneself and symmetric", () => {
  close(institutional("VNM", "VNM"), 0);
  close(economic("JPN", "JPN"), 0);
  close(km("USA", "USA"), 0);
  close(institutional("VNM", "USA"), institutional("USA", "VNM"));
  close(economic("VNM", "SGP"), economic("SGP", "VNM"));
  assert.deepEqual(language("USA", "GBR"), language("GBR", "USA"));
});

test("Hanoi–Tokyo is about 3,660 km", () => {
  assert.ok(Math.abs(km("VNM", "JPN") - 3661) < 15);
});

test("language barely varies across Vietnam's partners but clearly does across America's", () => {
  assert.ok(spread("VNM", "lang") < 0.01);
  assert.ok(spread("USA", "lang") > 0.2);
  assert.equal(language("USA", "GBR").col, 1);
});

test("economic distance is missing for Taiwan and the ranking reports it", () => {
  assert.ok(Number.isNaN(pairDistances("VNM", "TWN").econ));
  const r = rankByResistance("VNM", ["geo", "econ"], DEFAULT_WEIGHTS);
  assert.deepEqual(r.missing, ["TWN"]);
  assert.equal(r.ranked.length, 15);
});

test("switching dimensions on changes the ranking", () => {
  const geo = rankByResistance("VNM", ["geo"], DEFAULT_WEIGHTS).ranked.map((x) => x.id);
  const all = rankByResistance("VNM", ["geo", "cult", "inst", "lang"], DEFAULT_WEIGHTS).ranked.map(
    (x) => x.id,
  );
  assert.notDeepEqual(geo, all);
});

test("correlations lie in [−1, 1] and a dimension correlates perfectly with itself", () => {
  for (const a of DIM_KEYS)
    for (const b of DIM_KEYS) {
      const r = correlation("USA", a, b);
      if (Number.isFinite(r)) assert.ok(r >= -1 - 1e-9 && r <= 1 + 1e-9);
    }
  close(correlation("VNM", "inst", "inst"), 1);
  assert.equal(partnersOf("VNM").length, 16);
});
