import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ALL_SIX,
  CULTURE,
  ORIGINAL_FOUR,
  commonLanguage,
  cultureFactor,
  kogutSingh,
  rankShift,
  ranking,
  variance,
} from "./culture.ts";

const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test("every country has six scores between 0 and 120 and at least one language", () => {
  assert.equal(CULTURE.length, 17);
  for (const c of CULTURE) {
    assert.equal(c.s.length, 6);
    for (const x of c.s) assert.ok(x >= 0 && x <= 120, `${c.id} ${x}`);
    assert.ok(c.lang.length > 0);
  }
});

test("a country is at zero cultural distance from itself, and the index is symmetric", () => {
  close(kogutSingh("VNM", "VNM", ALL_SIX).cd, 0);
  close(kogutSingh("VNM", "JPN", ALL_SIX).cd, kogutSingh("JPN", "VNM", ALL_SIX).cd);
});

test("the index is the mean of squared gaps over variances", () => {
  const { cd, terms } = kogutSingh("VNM", "USA", ["idv"]);
  const v = variance("idv");
  close(terms[0]!.term, (20 - 91) ** 2 / v);
  close(cd, terms[0]!.term);
});

test("changing the dimensions changes the distance and can reorder partners", () => {
  const four = kogutSingh("VNM", "KOR", ORIGINAL_FOUR).cd;
  const six = kogutSingh("VNM", "KOR", ALL_SIX).cd;
  assert.notEqual(four, six);
  const r4 = ranking("VNM", ORIGINAL_FOUR);
  const r1 = ranking("VNM", ["uai"]);
  assert.ok(rankShift(r4, r1) < 1);
  close(rankShift(r4, r4), 1);
});

test("Anglophone partners are culturally farther from Vietnam than China", () => {
  assert.ok(
    kogutSingh("VNM", "USA", ORIGINAL_FOUR).cd > kogutSingh("VNM", "CHN", ORIGINAL_FOUR).cd,
  );
});

test("shared official language", () => {
  assert.equal(commonLanguage("USA", "GBR"), 1);
  assert.equal(commonLanguage("VNM", "USA"), 0);
  assert.equal(commonLanguage("SGP", "CHN"), 1);
});

test("the cultural term is exp(δ·CD + λ·Lang)", () => {
  close(cultureFactor(2, 0, -0.2, 0.4), Math.exp(-0.4));
  close(cultureFactor(0, 1, -0.2, 0.4), Math.exp(0.4));
});

test("scores match the Hofstede data matrix for the corrected countries", () => {
  assert.equal(CULTURE.find((c) => c.id === "MYS")!.s[0], 104);
  assert.equal(CULTURE.find((c) => c.id === "AUS")!.s[0], 38);
});
