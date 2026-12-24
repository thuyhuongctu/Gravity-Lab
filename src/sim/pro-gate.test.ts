import assert from "node:assert/strict";
import { test } from "node:test";
import {
  accessValid,
  addDays,
  allowedEmail,
  isProPanel,
  judge,
  normEmail,
} from "../lib/pro-gate.ts";

test("the upgraded lessons are gated, the original ones are not", () => {
  for (const p of ["culture", "multi", "fta", "ftage", "cba", "region", "ftagame"])
    assert.ok(isProPanel(p), p);
  for (const p of ["coef", "sim", "ppml", "data", "sector", "case"]) assert.ok(!isProPanel(p), p);
});

test("only the two authors' emails are allowed", () => {
  assert.ok(allowedEmail(" ThuyHuongCTU@gmail.com "));
  assert.ok(allowedEmail("patu@ctu.edu.vn"));
  assert.ok(!allowedEmail("sv@student.ctu.edu.vn"));
  assert.ok(!allowedEmail("patu@ctu.edu.vn.evil.com"));
  assert.equal(normEmail("not-an-email"), "");
});

test("a sign-in opens the lessons only for an allowed account", () => {
  assert.deepEqual(judge(null, null), { ok: false, reason: "mang" });
  assert.deepEqual(judge(400, { error_code: "invalid_credentials" }), {
    ok: false,
    reason: "sai_ma",
  });
  assert.deepEqual(judge(400, { error_code: "email_not_confirmed" }), {
    ok: false,
    reason: "chua_xac_nhan",
  });
  assert.deepEqual(judge(429, {}), { ok: false, reason: "qua_nhieu_lan" });
  assert.deepEqual(judge(200, { user: { email: "someone@ctu.edu.vn" } }), {
    ok: false,
    reason: "khong_duoc_phep",
  });
  assert.deepEqual(judge(200, { user: { email: "PATU@ctu.edu.vn" } }), {
    ok: true,
    email: "patu@ctu.edu.vn",
  });
});

test("a remembered sign-in lasts 30 days and only for an allowed email", () => {
  const a = { email: "thuyhuongctu@gmail.com", confirmed: "2026-12-24" };
  assert.ok(accessValid(a, "2027-01-23"));
  assert.ok(!accessValid(a, "2027-01-24"));
  assert.ok(!accessValid({ ...a, email: "sv@ctu.edu.vn" }, "2026-12-24"));
  assert.ok(!accessValid(null, "2026-12-24"));
  assert.equal(addDays("2026-12-28", 5), "2027-01-02");
});
