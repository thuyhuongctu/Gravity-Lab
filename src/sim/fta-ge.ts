/**
 * After the FTA coefficient: phase-in (lags) and general-equilibrium effects.
 *
 * Part 1, lags. Tariff cuts are phased in, so an FTA keeps raising trade after it enters into force.
 * With periods four years apart, the simulated effect is β₀ on entry and β₁ more once the FTA is a
 * period old. A model with the current FTA dummy only mixes the two; adding the lagged dummy recovers
 * both and the long-run effect β₀ + β₁ (Yotov et al., 2016, recommend lags with four-year intervals).
 *
 * Part 2, general equilibrium. Three levels of effect of a counterfactual FTA (Yotov et al., 2016, ch. 2):
 *   - partial (direct): members' trade rises by e^β − 1, nothing else moves;
 *   - conditional GE: output and expenditure fixed, multilateral resistances adjust, so trade is
 *     diverted from non-members (Anderson & van Wincoop, 2003);
 *   - full GE: factory-gate prices and incomes adjust too, solved with exact hat algebra
 *     (Dekle, Eaton & Kortum, 2007). Real income changes by λ̂_jj^(−1/θ), the domestic-share formula of
 *     Arkolakis, Costinot & Rodríguez-Clare (2012).
 * The baseline is the noise-free simulated world in its last period. Everything is simulated.
 */
import {
  DEFAULT_FTA,
  FTAS,
  N,
  T,
  ftaIn,
  ftaLag,
  pairFE,
  simulate,
  type FtaSettings,
  type Obs,
} from "./fta.ts";

// ---------- Part 1: lags ----------

export type LagSettings = { b0: number; b1: number; noise: number; seed: number };
export const DEFAULT_LAG: LagSettings = { b0: 0.25, b1: 0.25, noise: 0.6, seed: 7 };

export function lagWorld(s: LagSettings): FtaSettings {
  return { ...DEFAULT_FTA, beta: s.b0, lagBeta: s.b1, noise: s.noise, seed: s.seed };
}

export type LagFit = {
  /** FTA dummy only. */
  only: { b: number; se: number };
  /** FTA and its four-year lag. */
  withLag: { b0: number; se0: number; b1: number; se1: number; total: number; seTotal: number };
};

export function fitLags(panel: Obs[]): LagFit {
  const only = pairFE(panel, (o) => [o.fta]);
  const lagged = pairFE(panel, (o) => [o.fta, ftaLag(o.i, o.j, o.t)]);
  // Reparameterise β₀·fta + β₁·lag = (β₀ + β₁)·fta + β₁·(lag − fta): the first coefficient is the
  // long-run effect, with its standard error (covariance included).
  const sum = pairFE(panel, (o) => [o.fta, ftaLag(o.i, o.j, o.t) - o.fta]);
  return {
    only: { b: only.b[0]!, se: only.se[0]! },
    withLag: {
      b0: lagged.b[0]!,
      se0: lagged.se[0]!,
      b1: lagged.b[1]!,
      se1: lagged.se[1]!,
      total: sum.b[0]!,
      seTotal: sum.se[0]!,
    },
  };
}

export type LagMc = { only: number[]; total: number[]; b0: number[]; b1: number[] };

export function lagMonteCarlo(s: LagSettings, reps: number): LagMc {
  const out: LagMc = { only: [], total: [], b0: [], b1: [] };
  for (let r = 0; r < reps; r++) {
    const f = fitLags(simulate(lagWorld({ ...s, seed: 1000 + r })));
    out.only.push(f.only.b);
    out.total.push(f.withLag.total);
    out.b0.push(f.withLag.b0);
    out.b1.push(f.withLag.b1);
  }
  return out;
}

export function meanSd(xs: number[]): { mean: number; sd: number } {
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, xs.length - 1));
  return { mean, sd };
}

export function lagDo(s: LagSettings): string {
  return `* Gravity Lab: FTA phase-in with a four-year lag (simulated data)
* True effects: on entry ${s.b0}, four years later ${s.b1} more (long run ${s.b0 + s.b1}).
* Uses fta_panel.csv from the "Evaluating FTAs" panel saved with these settings, or your own panel.
import delimited fta_panel.csv, clear rowrange(2)
egen exp_time = group(exporter year)
egen imp_time = group(importer year)
egen pair_id  = group(exporter importer)
sort pair_id year
by pair_id: gen fta_lag4 = fta[_n-1]
replace fta_lag4 = 0 if missing(fta_lag4)
ppmlhdfe trade fta, absorb(exp_time imp_time pair_id) cluster(pair_id)
ppmlhdfe trade fta fta_lag4, absorb(exp_time imp_time pair_id) cluster(pair_id)
lincom fta + fta_lag4
`;
}

// ---------- Part 2: general equilibrium ----------

export type Scenario = { kind: "new"; partner: number } | { kind: "remove" };

/** Pairs whose FTA status the scenario changes, with the sign of the change (+1 sign, −1 remove). */
export function scenarioPairs(sc: Scenario): Array<{ a: number; b: number; d: 1 | -1 }> {
  if (sc.kind === "new") return [{ a: 0, b: sc.partner, d: 1 }];
  return FTAS.filter((f) => f.a === 0 || f.b === 0).map((f) => ({
    a: f.a,
    b: f.b,
    d: -1 as const,
  }));
}

/** Partners of economy 0 with no FTA by the last period: candidates for a new one. */
export function newPartners(): number[] {
  return Array.from({ length: N }, (_, j) => j).filter((j) => j !== 0 && !ftaIn(0, j, T - 1));
}

/** Noise-free flows of the last simulated period: X[i][j], exporter i, importer j. Balanced. */
export function baselineFlows(seed = DEFAULT_FTA.seed, beta = 0.5): number[][] {
  const panel = simulate({ ...DEFAULT_FTA, beta, lagBeta: 0, noise: 0, zeros: 0, seed });
  const X = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  for (const o of panel) if (o.t === T - 1) X[o.i]![o.j] = o.trade;
  return X;
}

export type GeResult = {
  /** Change in each economy's international exports, as shares (0.1 = +10 %). */
  exportsPartial: number[];
  exportsCond: number[];
  exportsFull: number[];
  /** Change in real income (welfare), full GE. */
  welfare: number[];
  /** Change in factory-gate prices, full GE. */
  price: number[];
  /** Bilateral flow changes, full GE: Xhat[i][j]. */
  xhatFull: number[][];
  xhatCond: number[][];
};

function shock(sc: Scenario, beta: number): number[][] {
  const a = Array.from({ length: N }, () => new Array<number>(N).fill(1));
  for (const p of scenarioPairs(sc)) {
    a[p.a]![p.b] = Math.exp(p.d * beta);
    a[p.b]![p.a] = Math.exp(p.d * beta);
  }
  return a;
}

function intlExportChange(X: number[][], xhat: number[][]): number[] {
  return X.map((row, i) => {
    let base = 0;
    let cf = 0;
    row.forEach((x, j) => {
      if (j === i) return;
      base += x;
      cf += x * xhat[i]![j]!;
    });
    return cf / base - 1;
  });
}

/** Conditional GE: outputs and expenditures fixed, multilateral resistances re-solved. */
export function conditionalGE(X: number[][], ahat: number[][]): number[][] {
  const Y = X.map((r) => r.reduce((a, b) => a + b, 0));
  const E = X[0]!.map((_, j) => X.reduce((a, r) => a + r[j]!, 0));
  let Pi = new Array<number>(X.length).fill(1);
  let P = new Array<number>(X.length).fill(1);
  for (let it = 0; it < 5000; it++) {
    const nPi = Pi.map((_, i) =>
      X[i]!.reduce((s, x, j) => s + ((x / Y[i]!) * ahat[i]![j]!) / P[j]!, 0),
    );
    const nP = P.map((_, j) =>
      X.reduce((s, r, i) => s + ((r[j]! / E[j]!) * ahat[i]![j]!) / nPi[i]!, 0),
    );
    const k = nP[0]!;
    const p2 = nP.map((v) => v / k);
    const pi2 = nPi.map((v) => v * k);
    const diff = Math.max(
      ...p2.map((v, j) => Math.abs(v - P[j]!)),
      ...pi2.map((v, i) => Math.abs(v - Pi[i]!)),
    );
    Pi = pi2;
    P = p2;
    if (diff < 1e-13) break;
  }
  return X.map((r, i) => r.map((_, j) => ahat[i]![j]! / (Pi[i]! * P[j]!)));
}

/**
 * Full GE by exact hat algebra in an endowment economy with balanced trade: factory-gate prices p̂
 * clear every market; world nominal output is held fixed.
 */
export function fullGE(
  X: number[][],
  ahat: number[][],
  theta: number,
): { phat: number[]; xhat: number[][]; welfare: number[] } {
  const Y = X.map((r) => r.reduce((a, b) => a + b, 0));
  const E = X[0]!.map((_, j) => X.reduce((a, r) => a + r[j]!, 0));
  const W = Y.reduce((a, b) => a + b, 0);
  const pi = X.map((r) => r.map((x, j) => x / E[j]!));
  let p = new Array<number>(X.length).fill(1);
  const share = (pp: number[]) => {
    const denom = E.map((_, j) =>
      pi.reduce((s, r, k) => s + r[j]! * Math.pow(pp[k]!, -theta) * ahat[k]![j]!, 0),
    );
    const pih = pi.map((r, i) =>
      r.map((_, j) => (Math.pow(pp[i]!, -theta) * ahat[i]![j]!) / denom[j]!),
    );
    return { denom, pih };
  };
  for (let it = 0; it < 20000; it++) {
    const { pih } = share(p);
    const demand = Y.map((_, i) =>
      pi[i]!.reduce((s, v, j) => s + v * pih[i]![j]! * p[j]! * E[j]!, 0),
    );
    let np = p.map((v, i) => v * Math.pow(demand[i]! / (Y[i]! * v), 1 / (1 + theta)));
    const scale = W / np.reduce((s, v, i) => s + v * Y[i]!, 0);
    np = np.map((v) => v * scale);
    const diff = Math.max(...np.map((v, i) => Math.abs(v - p[i]!)));
    p = np;
    if (diff < 1e-13) break;
  }
  const { denom, pih } = share(p);
  const xhat = pih.map((r) => r.map((v, j) => v * p[j]!)); // X'_ij / X_ij = π̂_ij · Ê_j
  // P̂_j = (Σ_k π_kj p̂_k^−θ â_kj)^(−1/θ); real income p̂_j / P̂_j = λ̂_jj^(−1/θ).
  const welfare = p.map((v, j) => v * Math.pow(denom[j]!, 1 / theta) - 1);
  return { phat: p, xhat, welfare };
}

export function generalEquilibrium(
  X: number[][],
  sc: Scenario,
  beta: number,
  theta: number,
): GeResult {
  const ahat = shock(sc, beta);
  const cond = conditionalGE(X, ahat);
  const full = fullGE(X, ahat, theta);
  return {
    exportsPartial: intlExportChange(X, ahat),
    exportsCond: intlExportChange(X, cond),
    exportsFull: intlExportChange(X, full.xhat),
    welfare: full.welfare,
    price: full.phat.map((v) => v - 1),
    xhatFull: full.xhat,
    xhatCond: cond,
  };
}

/** Members of the scenario's changed FTAs. */
export function members(sc: Scenario): Set<number> {
  const m = new Set<number>();
  for (const p of scenarioPairs(sc)) {
    m.add(p.a);
    m.add(p.b);
  }
  return m;
}
