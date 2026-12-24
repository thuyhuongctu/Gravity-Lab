import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BETA,
  NE,
  ROUNDS,
  RULES,
  autoplay,
  canPlay,
  deepGain,
  depthWith,
  gravityPlayer,
  isOver,
  makeWorld,
  nearPlayer,
  newGame,
  phase,
  play,
  pull,
  realIncome,
  score,
  sizePlayer,
  stars,
  study,
} from "./fta-game.ts";

const seeds = Array.from({ length: 20 }, (_, k) => k + 1);
const partners = Array.from({ length: NE - 1 }, (_, k) => k + 1);
const best = (f: (j: number) => number) => partners.reduce((a, j) => (f(j) > f(a) ? j : a));

test("worlds are reproducible, balanced, and the best partner is not simply largest or nearest", () => {
  assert.deepEqual(makeWorld(4), makeWorld(4));
  for (const s of seeds) {
    const w = makeWorld(s);
    for (let i = 0; i < NE; i++) {
      const y = w.econ[i]!.gdp;
      const out = w.X[i]!.reduce((a, b) => a + b, 0);
      const inn = w.X.reduce((a, r) => a + r[i]!, 0);
      assert.ok(Math.abs(out / y - 1) < 1e-8 && Math.abs(inn / y - 1) < 1e-8);
    }
    const top = best((j) => pull(w, j));
    assert.notEqual(
      top,
      best((j) => w.econ[j]!.gdp),
    );
    assert.notEqual(
      top,
      best((j) => -w.dist[0]![j]!),
    );
  }
});

test("size over distance predicts the largest gain in most worlds", () => {
  const hits = seeds.filter((s) => {
    const w = makeWorld(s);
    return best((j) => pull(w, j)) === best((j) => deepGain(w, j));
  });
  assert.ok(hits.length >= 16, `${hits.length}/20`);
});

test("agreements phase in and outsiders' agreements divert trade", () => {
  assert.deepEqual([phase(2, 2), phase(2, 3), phase(2, 4), phase(2, 8)], [0, 0.5, 1, 1]);
  const w = makeWorld(3);
  const deal = [{ partner: 1, db: BETA.deep, round: 1 }];
  const path = [1, 2, 3].map((r) => realIncome(w, deal, r, []));
  assert.equal(path[0], 0);
  assert.ok(path[1]! > 0 && path[2]! > path[1]!);
  assert.ok(realIncome(w, [], 9) < 0, "rivals sign, home stays out: real income falls");
});

test("rules: one agreement per partner, upgrades only from shallow, support floor holds", () => {
  let g = newGame(1);
  assert.ok(!canPlay(g, { kind: "upgrade", partner: 1 }));
  g = play(g, { kind: "sign", partner: 1, depth: "shallow" });
  assert.equal(g.round, 2);
  assert.equal(depthWith(g, 1), "shallow");
  assert.ok(!canPlay(g, { kind: "sign", partner: 1, depth: "deep" }));
  g = play(g, { kind: "upgrade", partner: 1 });
  assert.equal(depthWith(g, 1), "deep");
  const poor = { ...g, support: RULES.floor + RULES.cost.shallow - 1 };
  assert.ok(!canPlay(poor, { kind: "sign", partner: 2, depth: "shallow" }));
  assert.equal(play(poor, { kind: "sign", partner: 2, depth: "shallow" }), poor);
});

test("a study costs support, not the round", () => {
  const g = newGame(2);
  const s = study(g, 3);
  assert.equal(s.round, g.round);
  assert.equal(s.support, g.support - RULES.study);
  assert.ok(Math.abs(s.studied[3]! - deepGain(g.world, 3)) < 1e-12);
  assert.equal(study(s, 3), s);
});

test("reading the map as gravity beats size alone, distance alone, and waiting", () => {
  const avg = (f: (s: number) => number) => seeds.reduce((a, s) => a + f(s), 0) / seeds.length;
  const grav = avg((s) => score(autoplay(s, gravityPlayer)));
  const size = avg((s) => score(autoplay(s, sizePlayer)));
  const near = avg((s) => score(autoplay(s, nearPlayer)));
  assert.ok(grav > 1.1 * size, `${grav} vs size ${size}`);
  assert.ok(grav > 1.1 * near, `${grav} vs near ${near}`);
  const idle = autoplay(1, () => ({ kind: "hold" }));
  assert.ok(isOver(idle) && idle.turns.length === ROUNDS);
  assert.equal(stars(score(idle), 5), 0);
  assert.deepEqual([stars(5, 5), stars(4.6, 5), stars(2, 5)], [3, 2, 1]);
});
