import assert from "node:assert/strict";
import { test } from "node:test";
import {
  accessFrom,
  accessValid,
  addDays,
  isProPanel,
  judge,
  normCode,
  normEmail,
} from "../lib/pro-gate.ts";

test("the upgraded lessons are gated, the original ones are not", () => {
  for (const p of ["culture", "multi", "fta", "ftage", "cba", "region"])
    assert.ok(isProPanel(p), p);
  for (const p of ["coef", "sim", "ppml", "data", "sector", "case"]) assert.ok(!isProPanel(p), p);
});

test("email and code are normalised like the server does", () => {
  assert.equal(normEmail("  Huong@CTU.edu.vn "), "huong@ctu.edu.vn");
  assert.equal(normEmail("not-an-email"), "");
  assert.equal(normCode(" kt793-a "), "KT793-A");
  assert.equal(normCode("ab"), "");
  assert.equal(normCode("có dấu"), "");
});

test("a code opens the lessons only if its licence includes the lab", () => {
  assert.deepEqual(judge(null), { ok: false, reason: "mang" });
  assert.deepEqual(judge({ hop_le: false, ly_do: "het_han" }), { ok: false, reason: "het_han" });
  assert.deepEqual(judge({ hop_le: true, games: ["lop-hoc"] }), {
    ok: false,
    reason: "khong_mo_game",
  });
  assert.deepEqual(judge({ hop_le: true, games: ["bat-nghiep", "lab"] }), { ok: true });
});

test("remembered access lasts the server's window and never past the licence", () => {
  const a = accessFrom(
    "a@b.vn",
    "KT793",
    { hop_le: true, games: ["lab"], het_han: "2027-01-05", han_nho_ngay: 10 },
    "2026-12-24",
  );
  assert.ok(accessValid(a, "2026-12-24"));
  assert.ok(accessValid(a, "2027-01-03"));
  assert.ok(!accessValid(a, "2027-01-04"), "past 10 days");
  const b = { ...a, until: "2026-12-30" };
  assert.ok(!accessValid(b, "2026-12-31"), "past the licence");
  assert.ok(!accessValid(null, "2026-12-24"));
  assert.equal(addDays("2026-12-28", 5), "2027-01-02");
});
