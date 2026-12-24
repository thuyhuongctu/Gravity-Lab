/**
 * "The negotiating table": a turn-based game on where to sign free trade agreements.
 *
 * Eight rounds, one decision a round. The player sees each partner's GDP and distance, not the gain,
 * so the skill is the gravity equation itself: the pull of a partner is size over distance. The rules
 * carry three more ideas:
 *   - agreements phase in: nothing in the round of signing, half in the next, all of it after that
 *     (Baier & Bergstrand, 2007), and the score adds up every round, so signing early matters;
 *   - real income is solved in full general equilibrium (exact hat algebra: Dekle, Eaton & Kortum,
 *     2007) on a structural-gravity world (Anderson & van Wincoop, 2003), so outsiders' agreements
 *     divert trade away from the home economy;
 *   - every agreement spends public support, which comes back slowly and with the gains.
 * The world is simulated. The support costs are game rules, not estimates.
 */
import { fullGE } from "./fta-ge.ts";

export const ROUNDS = 8;
export const NE = 8;
export const THETA = 5;
export const PARTNER_IDS = ["", "A", "B", "C", "D", "E", "F", "G"];
export const BETA = { shallow: 0.3, deep: 0.6 } as const;
export type Depth = keyof typeof BETA;

export const RULES = {
  start: 50,
  floor: 10,
  regen: 5,
  hold: 9,
  study: 4,
  cost: { shallow: 18, deep: 32, upgrade: 18 },
  /** Support won back per percentage point of new real income. */
  perPoint: 10,
} as const;
/** Share of the reference player's score needed for two stars; three stars match the reference. */
export const PASS = 0.9;

export type Economy = { x: number; y: number; gdp: number };
export type Rival = { a: number; b: number; round: number };
export type World = {
  seed: number;
  econ: Economy[];
  /** Kilometres between economies. */
  dist: number[][];
  /** Baseline flows, balanced: X[i][j] from i to j, own trade on the diagonal. */
  X: number[][];
  /** Agreements among other economies, announced one round ahead. */
  rivals: Rival[];
};

function rng(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Structural gravity with symmetric costs: X_ij = Y_i Y_j φ_ij / (P_i P_j), rows and columns = Y. */
export function gravityFlows(Y: number[], dist: number[][], border = 1.5): number[][] {
  const phi = dist.map((r, i) => r.map((d, j) => (i === j ? 1 / 300 : Math.exp(-border) / d)));
  let P = Y.map(() => 1);
  for (let it = 0; it < 5000; it++) {
    const next = P.map((p, i) =>
      Math.sqrt(p * Y.reduce((s, y, j) => s + (y * phi[i]![j]!) / P[j]!, 0)),
    );
    const diff = Math.max(...next.map((v, i) => Math.abs(v / P[i]! - 1)));
    P = next;
    if (diff < 1e-13) break;
  }
  return Y.map((yi, i) => Y.map((yj, j) => (yi * yj * phi[i]![j]!) / (P[i]! * P[j]!)));
}

export const pull = (w: World, j: number): number => w.econ[j]!.gdp / w.dist[0]![j]!;

function argBest(score: (j: number) => number): number {
  let best = 1;
  for (let j = 2; j < NE; j++) if (score(j) > score(best)) best = j;
  return best;
}

/** A new world for every seed. The strongest pull is never simply the largest or the nearest. */
export function makeWorld(seed: number): World {
  const r = rng(seed);
  for (;;) {
    const econ: Economy[] = [{ x: 170, y: 135, gdp: 100 }];
    let tries = 0;
    while (econ.length < NE && tries++ < 400) {
      const p = { x: 28 + r() * 284, y: 30 + r() * 205 };
      if (econ.every((e) => Math.hypot(e.x - p.x, e.y - p.y) > 46))
        econ.push({ ...p, gdp: Math.round((60 * Math.exp(r() * 2.6)) / 10) * 10 });
    }
    if (econ.length < NE) continue;
    const dist = econ.map((a) =>
      econ.map((b) => Math.round((Math.hypot(a.x - b.x, a.y - b.y) * 40) / 50) * 50),
    );
    const w: World = { seed, econ, dist, X: [], rivals: [] };
    const top = argBest((j) => pull(w, j));
    if (top === argBest((j) => econ[j]!.gdp) || top === argBest((j) => -dist[0]![j]!)) continue;
    w.X = gravityFlows(
      econ.map((e) => e.gdp),
      dist,
    );
    const pairs: Rival[] = [];
    for (let a = 1; a < NE; a++) for (let b = a + 1; b < NE; b++) pairs.push({ a, b, round: 0 });
    pairs.sort((p, q) => w.X[q.a]![q.b]! - w.X[p.a]![p.b]!);
    const first = pairs[Math.floor(r() * 4)]!;
    const second = pairs.filter((p) => p !== first)[Math.floor(r() * 5)]!;
    w.rivals = [
      { ...first, round: 3 },
      { ...second, round: 5 },
    ];
    return w;
  }
}

/** One step up in depth with a partner: Δβ, signed in `round`. */
export type Deal = { partner: number; db: number; round: number };
export type Action =
  | { kind: "sign"; partner: number; depth: Depth }
  | { kind: "upgrade"; partner: number }
  | { kind: "hold" };
export type Turn = { round: number; action: Action; income: number; support: number };
export type Game = {
  world: World;
  round: number;
  support: number;
  deals: Deal[];
  /** Long-run gain (%) from a deep agreement, for partners the player paid to study. */
  studied: Record<number, number>;
  turns: Turn[];
};

export const newGame = (seed: number): Game => ({
  world: makeWorld(seed),
  round: 1,
  support: RULES.start,
  deals: [],
  studied: {},
  turns: [],
});

export const isOver = (g: Game): boolean => g.round > ROUNDS;

/** Phase-in: 0 in the round of signing, half in the next, full afterwards. */
export const phase = (signed: number, now: number): number =>
  now <= signed ? 0 : now === signed + 1 ? 0.5 : 1;

export function depthWith(g: Game, j: number): Depth | null {
  const b = g.deals.filter((d) => d.partner === j).reduce((s, d) => s + d.db, 0);
  return b <= 0 ? null : b < BETA.deep - 1e-9 ? "shallow" : "deep";
}

/** Home real income relative to the start, in %, given the agreements in force. */
export function realIncome(w: World, deals: Deal[], round: number, rivals = w.rivals): number {
  const a = w.X.map((row) => row.map(() => 0));
  const add = (i: number, j: number, b: number) => {
    a[i]![j]! += b;
    a[j]![i]! += b;
  };
  for (const d of deals) add(0, d.partner, d.db * phase(d.round, round));
  for (const v of rivals) add(v.a, v.b, BETA.deep * phase(v.round, round));
  if (a.every((row) => row.every((v) => v === 0))) return 0;
  const ahat = a.map((row) => row.map((v) => Math.exp(v)));
  return fullGE(w.X, ahat, THETA).welfare[0]! * 100;
}

/** Long-run gain of a deep agreement with j alone. */
export const deepGain = (w: World, j: number): number =>
  realIncome(w, [{ partner: j, db: BETA.deep, round: 0 }], 9, []);

export function costOf(a: Action): number {
  if (a.kind === "sign") return RULES.cost[a.depth];
  return a.kind === "upgrade" ? RULES.cost.upgrade : 0;
}

export function canPlay(g: Game, a: Action): boolean {
  if (isOver(g)) return false;
  if (a.kind === "hold") return true;
  const d = depthWith(g, a.partner);
  if (a.kind === "sign" ? d !== null : d !== "shallow") return false;
  return g.support - costOf(a) >= RULES.floor;
}

export function canStudy(g: Game, j: number): boolean {
  return !isOver(g) && g.studied[j] === undefined && g.support - RULES.study >= RULES.floor;
}

/** A study costs support but not the round's decision. */
export function study(g: Game, j: number): Game {
  if (!canStudy(g, j)) return g;
  return {
    ...g,
    support: g.support - RULES.study,
    studied: { ...g.studied, [j]: deepGain(g.world, j) },
  };
}

export function play(g: Game, a: Action): Game {
  if (!canPlay(g, a)) return g;
  const deals = [...g.deals];
  if (a.kind === "sign") deals.push({ partner: a.partner, db: BETA[a.depth], round: g.round });
  if (a.kind === "upgrade")
    deals.push({ partner: a.partner, db: BETA.deep - BETA.shallow, round: g.round });
  const income = realIncome(g.world, deals, g.round);
  const before = g.turns.at(-1)?.income ?? 0;
  const raw =
    g.support -
    costOf(a) +
    RULES.regen +
    (a.kind === "hold" ? RULES.hold : 0) +
    RULES.perPoint * (income - before);
  const support = Math.round(Math.max(0, Math.min(100, raw)));
  return {
    ...g,
    round: g.round + 1,
    support,
    deals,
    turns: [...g.turns, { round: g.round, action: a, income, support }],
  };
}

/** Score: real income gained, added up over the rounds (percentage points × rounds). */
export const score = (g: Game): number => g.turns.reduce((s, t) => s + t.income, 0);

// ---------- Automatic players: a check on difficulty, and the reference for the stars ----------

/** Goes down its ranking, always deep, and stops signing when nothing can phase in any more. */
export function rankPlayer(rank: (w: World, j: number) => number) {
  return (g: Game): Action => {
    if (g.round >= ROUNDS) return { kind: "hold" };
    const free = Array.from({ length: NE - 1 }, (_, k) => k + 1)
      .filter((j) => depthWith(g, j) === null)
      .sort((a, b) => rank(g.world, b) - rank(g.world, a));
    const a: Action | null = free.length
      ? { kind: "sign", partner: free[0]!, depth: "deep" }
      : null;
    return a && canPlay(g, a) ? a : { kind: "hold" };
  };
}
/** Reads the map as gravity does: size over distance. Uses only what the player can see. */
export const gravityPlayer = rankPlayer(pull);
/** The two half-truths: only size, only distance. */
export const sizePlayer = rankPlayer((w, j) => w.econ[j]!.gdp);
export const nearPlayer = rankPlayer((w, j) => -w.dist[0]![j]!);

export function autoplay(seed: number, next: (g: Game) => Action): Game {
  let g = newGame(seed);
  while (!isOver(g)) g = play(g, next(g));
  return g;
}

export function stars(mine: number, reference: number): 0 | 1 | 2 | 3 {
  if (mine <= 0) return 0;
  if (mine >= reference - 1e-6) return 3;
  return mine >= PASS * reference ? 2 : 1;
}
