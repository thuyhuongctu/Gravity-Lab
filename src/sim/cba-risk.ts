/**
 * Risk and distribution for the hypothetical corridor of cba.ts.
 *
 * Risk: the point estimate assumes every input turns out as forecast. Here the key inputs are drawn
 * from triangular distributions, skewed the way outturns tend to be: costs above budget, traffic
 * below forecast (Flyvbjerg et al., 2002), plus a chance of delay. Monte Carlo gives the
 * distribution of NPV, its mean and the probability that NPV is negative (Boardman et al., 2018).
 *
 * Distribution: the same economic NPV, split between those who gain and those who pay: firms in
 * each province on the corridor (by their share of the corridor's trade), the central budget and
 * the provincial budgets. The split moves money around; it does not change the national NPV.
 * Everything is illustrative.
 */
import { cashFlows, npvAt, type CbaSettings } from "./cba.ts";

export type RiskSettings = {
  /** Cost overrun: most likely and worst case, as shares of the budget (0.5 = +50 %). Best case −10 %. */
  overrunMode: number;
  overrunMax: number;
  /** Shortfall of first-year trade below forecast: most likely and worst case. Best case +20 %. */
  shortfallMode: number;
  shortfallMax: number;
  /** Probability of a delay; if delayed, one year (2/3) or two (1/3). */
  delayProb: number;
  draws: number;
  seed: number;
};

export const DEFAULT_RISK: RiskSettings = {
  overrunMode: 0.1,
  overrunMax: 0.4,
  shortfallMode: 0.1,
  shortfallMax: 0.3,
  delayProb: 0.3,
  draws: 2000,
  seed: 1,
};

/** Best cases and the range of the fall in effective distance, fixed. */
export const OVERRUN_MIN = -0.1;
export const SHORTFALL_BEST = 0.2;
export const D_RANGE = [-0.25, 0, 0.1] as const;

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Inverse CDF of the triangular distribution on [a, b] with mode c. */
export function triangular(u: number, a: number, c: number, b: number): number {
  if (b <= a) return a;
  const f = (c - a) / (b - a);
  return u < f ? a + Math.sqrt(u * (b - a) * (c - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - c));
}

export function triMean(a: number, c: number, b: number): number {
  return (a + b + c) / 3;
}

export type RiskResult = {
  npvs: number[];
  mean: number;
  p10: number;
  p50: number;
  p90: number;
  probNeg: number;
};

export function drawSettings(s: CbaSettings, r: RiskSettings, u: () => number): CbaSettings {
  const over = triangular(u(), OVERRUN_MIN, r.overrunMode, Math.max(r.overrunMode, r.overrunMax));
  const short = triangular(
    u(),
    -SHORTFALL_BEST,
    r.shortfallMode,
    Math.max(r.shortfallMode, r.shortfallMax),
  );
  const dd = triangular(u(), D_RANGE[0], D_RANGE[1], D_RANGE[2]);
  const del = u() < r.delayProb ? (u() < 2 / 3 ? 1 : 2) : 0;
  return {
    ...s,
    capex: s.capex * (1 + over),
    v0: s.v0 * (1 - short),
    d: Math.max(0, s.d * (1 + dd)),
    delay: s.delay + del,
  };
}

function quantile(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (pos - lo);
}

export function monteCarloNpv(s: CbaSettings, r: RiskSettings): RiskResult {
  const u = rng(r.seed);
  const npvs: number[] = [];
  for (let k = 0; k < r.draws; k++) npvs.push(npvAt(drawSettings(s, r, u), s.r));
  const sorted = [...npvs].sort((a, b) => a - b);
  const mean = npvs.reduce((a, b) => a + b, 0) / npvs.length;
  return {
    npvs,
    mean,
    p10: quantile(sorted, 0.1),
    p50: quantile(sorted, 0.5),
    p90: quantile(sorted, 0.9),
    probNeg: npvs.filter((v) => v < 0).length / npvs.length,
  };
}

/** Histogram over [lo, hi] with `bins` equal bins. */
export function histogram(
  xs: number[],
  bins: number,
): { lo: number; hi: number; counts: number[] } {
  const lo = Math.min(...xs);
  const hi = Math.max(...xs, lo + 1e-9);
  const counts = new Array<number>(bins).fill(0);
  for (const x of xs) counts[Math.min(bins - 1, Math.floor(((x - lo) / (hi - lo)) * bins))]! += 1;
  return { lo, hi, counts };
}

// ---------- Distribution ----------

export const PROVINCES = ["A", "B", "C"] as const;

export type DistSettings = {
  /** Shares of the corridor's trade (and so of its benefits) by province; normalised to sum to 1. */
  shares: [number, number, number];
  /** Share of the capital and maintenance cost paid by the provinces, split equally among them. */
  localShare: number;
};

export const DEFAULT_DIST: DistSettings = { shares: [0.6, 0.3, 0.1], localShare: 0.3 };

export type DistRow = { key: string; benefit: number; cost: number; net: number };

export function distribution(s: CbaSettings, d: DistSettings): DistRow[] {
  const fl = cashFlows(s);
  const pvB = fl.reduce((a, f) => a + f.benefit * f.df, 0);
  const pvC = fl.reduce((a, f) => a + f.cost * f.df, 0);
  const tot = d.shares.reduce((a, b) => a + b, 0) || 1;
  const sh = d.shares.map((x) => x / tot);
  const rows: DistRow[] = [];
  PROVINCES.forEach((p, k) => {
    const benefit = pvB * sh[k]!;
    const cost = (pvC * d.localShare) / PROVINCES.length;
    rows.push({ key: p, benefit, cost, net: benefit - cost });
  });
  rows.push({
    key: "central",
    benefit: 0,
    cost: pvC * (1 - d.localShare),
    net: -pvC * (1 - d.localShare),
  });
  return rows;
}
