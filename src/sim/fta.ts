/**
 * Structural gravity for trade policy: does the estimator recover the effect of an FTA?
 *
 * A simulated world of eight economies (Vietnam and seven partners) over six periods four years apart.
 * Trade is generated from structural gravity with multilateral resistance (Anderson & van Wincoop, 2003),
 * so the true FTA coefficient β is known. The learner then estimates it four ways, following the
 * steps in Yotov, Piermartini, Monteiro and Larch (2016):
 *
 *   1. OLS on log trade with GDPs and distance, zeros dropped (the "naive" gravity equation);
 *   2. OLS with exporter-time and importer-time fixed effects (multilateral resistance);
 *   3. PPML with the same fixed effects, zeros kept (Santos Silva & Tenreyro, 2006);
 *   4. PPML with exporter-time, importer-time and pair fixed effects (Baier & Bergstrand, 2007).
 *
 * Pair fixed effects absorb the unobserved affinity that makes some pairs both trade more and sign
 * an FTA; that endogeneity is a setting the learner controls. Everything is simulated: no row is real data.
 */

export const N = 8;
export const T = 6;
export const YEARS = [2000, 2004, 2008, 2012, 2016, 2020];
export const ECON = ["VN", "A", "B", "C", "D", "E", "F", "G"];

/** FTA pairs and the period index (0–5) from which each is in force. Symmetric. */
export const FTAS: Array<{ a: number; b: number; from: number }> = [
  { a: 0, b: 1, from: 2 },
  { a: 0, b: 2, from: 3 },
  { a: 0, b: 3, from: 4 },
  { a: 0, b: 4, from: 5 },
  { a: 1, b: 2, from: 1 },
  { a: 3, b: 5, from: 3 },
  { a: 4, b: 6, from: 4 },
  { a: 5, b: 7, from: 2 },
];

export type FtaSettings = {
  /** True FTA coefficient. */
  beta: number;
  /** Extra log affinity of the pairs that sign an FTA: the source of endogeneity. */
  endo: number;
  /** Share of international flows recorded as zero (the smallest ones). */
  zeros: number;
  /** Size of the multiplicative error; smaller flows are noisier (heteroskedasticity). 0 = no noise. */
  noise: number;
  seed: number;
  /** Extra coefficient on an FTA already in force in the previous period (four years earlier): phase-in. */
  lagBeta?: number;
};

export const DEFAULT_FTA: FtaSettings = { beta: 0.5, endo: 0.6, zeros: 0.1, noise: 0.8, seed: 7 };

/** True distance elasticity and border effect of the simulated world. */
export const TRUE_GAMMA = 1;
export const TRUE_BORDER = 1.5;

export type Obs = {
  i: number;
  j: number;
  t: number;
  trade: number;
  lnDist: number;
  border: 0 | 1;
  fta: 0 | 1;
  gdpI: number;
  gdpJ: number;
};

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

function normal(u: () => number): number {
  const a = Math.max(u(), 1e-12);
  return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * u());
}

export function ftaIn(i: number, j: number, t: number): 0 | 1 {
  return FTAS.some((f) => ((f.a === i && f.b === j) || (f.a === j && f.b === i)) && t >= f.from)
    ? 1
    : 0;
}

/** 1 if the FTA was already in force in the previous period (four years earlier). */
export function ftaLag(i: number, j: number, t: number): 0 | 1 {
  return t > 0 ? ftaIn(i, j, t - 1) : 0;
}

function ftaEver(i: number, j: number): boolean {
  return FTAS.some((f) => (f.a === i && f.b === j) || (f.a === j && f.b === i));
}

/** Simulate the panel: N × N pairs (domestic flows included) × T periods. */
export function simulate(s: FtaSettings): Obs[] {
  const u = rng(s.seed);
  // The world map and the economies do not depend on the policy settings, only on the seed.
  const pos = Array.from({ length: N }, () => [u() * 14000, u() * 7000] as const);
  const dist = (i: number, j: number) => {
    const d = Math.hypot(pos[i]![0] - pos[j]![0], pos[i]![1] - pos[j]![1]);
    return Math.max(400, d);
  };
  const D: number[][] = Array.from({ length: N }, (_, i) =>
    Array.from({ length: N }, (_, j) => (i === j ? 0 : dist(i, j))),
  );
  for (let i = 0; i < N; i++) D[i]![i] = 0.4 * Math.min(...D[i]!.filter((_, j) => j !== i));
  const y0 = Array.from({ length: N }, () => Math.exp(Math.log(300) + normal(u)));
  const g = Array.from({ length: N }, () => 0.08 + 0.22 * u());
  const Y = Array.from({ length: N }, (_, i) =>
    Array.from({ length: T }, (_, t) => y0[i]! * Math.exp(g[i]! * t + 0.03 * normal(u))),
  );
  const nu = Array.from({ length: N }, (_, i) =>
    Array.from({ length: N }, (_, j) => (i === j ? 0 : 0.3 * normal(u))),
  );
  const z = Array.from({ length: N * N * T }, () => normal(u));

  const out: Obs[] = [];
  const raw: number[] = [];
  for (let t = 0; t < T; t++) {
    const yt = Y.map((r) => r[t]!);
    const W = yt.reduce((a, b) => a + b, 0);
    const A = Array.from({ length: N }, (_, i) =>
      Array.from({ length: N }, (_, j) =>
        Math.exp(
          -TRUE_GAMMA * Math.log(D[i]![j]!) -
            (i === j ? 0 : TRUE_BORDER) +
            s.beta * ftaIn(i, j, t) +
            (s.lagBeta ?? 0) * ftaLag(i, j, t) +
            nu[i]![j]! +
            (i !== j && ftaEver(i, j) ? s.endo : 0),
        ),
      ),
    );
    // Multilateral resistance (both in 1−σ form), balanced trade, P of economy 0 normalised to 1.
    let Pi = new Array(N).fill(1);
    let P = new Array(N).fill(1);
    for (let it = 0; it < 500; it++) {
      const nPi = Pi.map((_, i) => A[i]!.reduce((s2, a, j) => s2 + (a * yt[j]!) / (P[j]! * W), 0));
      const nP = P.map((_, j) =>
        A.reduce((s2, row, i) => s2 + (row[j]! * yt[i]!) / (nPi[i]! * W), 0),
      );
      const k = nP[0]!;
      const p2 = nP.map((v) => v / k);
      const pi2 = nPi.map((v) => v * k);
      const diff = Math.max(...p2.map((v, j) => Math.abs(v - P[j]!)));
      Pi = pi2;
      P = p2;
      if (diff < 1e-12) break;
    }
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const x = ((yt[i]! * yt[j]!) / W) * (A[i]![j]! / (Pi[i]! * P[j]!));
        out.push({
          i,
          j,
          t,
          trade: x,
          lnDist: Math.log(D[i]![j]!),
          border: i === j ? 0 : 1,
          fta: ftaIn(i, j, t),
          gdpI: yt[i]!,
          gdpJ: yt[j]!,
        });
        raw.push(Math.log(x));
      }
  }
  // Multiplicative error with mean one; smaller flows are noisier, so the log error depends on the regressors.
  const m = raw.reduce((a, b) => a + b, 0) / raw.length;
  const sd = Math.sqrt(raw.reduce((a, b) => a + (b - m) ** 2, 0) / raw.length) || 1;
  out.forEach((o, k) => {
    const sz = Math.min(3, Math.max(0.1, 1 - 0.5 * ((raw[k]! - m) / sd)));
    const sig = s.noise * (0.2 + 0.6 * sz);
    o.trade *= Math.exp(sig * z[k]! - (sig * sig) / 2);
  });
  // The smallest international flows go unrecorded.
  const intl = out
    .filter((o) => o.border === 1)
    .map((o) => o.trade)
    .sort((a, b) => a - b);
  const cut = s.zeros > 0 ? intl[Math.floor(s.zeros * intl.length)]! : 0;
  for (const o of out) if (o.border === 1 && o.trade < cut) o.trade = 0;
  return out;
}

// ---- Sparse regression: each row is a few indicator columns plus a few continuous ones. ----

export type SRow = { idx: number[]; val: number[] };

function cholesky(M: number[][]): number[][] {
  const n = M.length;
  const L = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = M[i]![j]!;
      for (let k = 0; k < j; k++) s -= L[i]![k]! * L[j]![k]!;
      if (i === j) {
        if (s <= 1e-10 * Math.max(1, Math.abs(M[i]![i]!))) throw new Error("singular");
        L[i]![i] = Math.sqrt(s);
      } else L[i]![j] = s / L[j]![j]!;
    }
  }
  return L;
}

function cholSolve(L: number[][], b: number[]): number[] {
  const n = L.length;
  const y = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = b[i]!;
    for (let k = 0; k < i; k++) s -= L[i]![k]! * y[k]!;
    y[i] = s / L[i]![i]!;
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i]!;
    for (let k = i + 1; k < n; k++) s -= L[k]![i]! * x[k]!;
    x[i] = s / L[i]![i]!;
  }
  return x;
}

function normalEq(rows: SRow[], k: number, w: number[], z: number[]) {
  const M = Array.from({ length: k }, () => new Array(k).fill(0));
  const v = new Array(k).fill(0);
  rows.forEach((r, n) => {
    for (let a = 0; a < r.idx.length; a++) {
      const wa = w[n]! * r.val[a]!;
      v[r.idx[a]!] += wa * z[n]!;
      for (let b = 0; b < r.idx.length; b++) M[r.idx[a]!]![r.idx[b]!] += wa * r.val[b]!;
    }
  });
  return { M, v };
}

function dot(r: SRow, b: number[]): number {
  let s = 0;
  for (let a = 0; a < r.idx.length; a++) s += r.val[a]! * b[r.idx[a]!]!;
  return s;
}

/** Cluster-robust standard errors for the named columns. */
function clusterSE(
  rows: SRow[],
  L: number[][],
  k: number,
  e: number[],
  cluster: number[],
  cols: number[],
): number[] {
  const scores = new Map<number, number[]>();
  rows.forEach((r, n) => {
    let s = scores.get(cluster[n]!);
    if (!s) {
      s = new Array(k).fill(0);
      scores.set(cluster[n]!, s);
    }
    for (let a = 0; a < r.idx.length; a++) s[r.idx[a]!] += r.val[a]! * e[n]!;
  });
  const G = scores.size;
  return cols.map((c) => {
    const unit = new Array(k).fill(0);
    unit[c] = 1;
    const bc = cholSolve(L, unit);
    let v = 0;
    for (const s of scores.values()) {
      const p = s.reduce((acc, x, m) => acc + x * bc[m]!, 0);
      v += p * p;
    }
    return Math.sqrt((G / (G - 1)) * v);
  });
}

export type Est = { b: number[]; se: number[] };

export function olsSparse(
  rows: SRow[],
  k: number,
  y: number[],
  cluster: number[],
  cols: number[],
): Est {
  const w = y.map(() => 1);
  const { M, v } = normalEq(rows, k, w, y);
  const L = cholesky(M);
  const b = cholSolve(L, v);
  const e = y.map((yi, n) => yi - dot(rows[n]!, b));
  return { b: cols.map((c) => b[c]!), se: clusterSE(rows, L, k, e, cluster, cols) };
}

export function ppmlSparse(
  rows: SRow[],
  k: number,
  y: number[],
  cluster: number[],
  cols: number[],
): Est {
  const ybar = y.reduce((a, b) => a + b, 0) / y.length;
  let mu = y.map((v) => (v + ybar) / 2);
  let eta = mu.map(Math.log);
  let b = new Array(k).fill(0);
  let L: number[][] = [];
  let dev = Infinity;
  for (let it = 0; it < 100; it++) {
    const z = eta.map((e, n) => e + (y[n]! - mu[n]!) / mu[n]!);
    const ne = normalEq(rows, k, mu, z);
    L = cholesky(ne.M);
    b = cholSolve(L, ne.v);
    eta = rows.map((r) => dot(r, b));
    mu = eta.map((e) => Math.exp(Math.min(e, 700)));
    const d =
      2 * y.reduce((s, v, n) => s + (v > 0 ? v * Math.log(v / mu[n]!) : 0) - (v - mu[n]!), 0);
    if (Math.abs(d - dev) / (Math.abs(d) + 0.1) < 1e-10) break;
    dev = d;
  }
  L = cholesky(normalEq(rows, k, mu, mu).M);
  const e = y.map((v, n) => v - mu[n]!);
  return { b: cols.map((c) => b[c]!), se: clusterSE(rows, L, k, e, cluster, cols) };
}

export type SpecId = "naive" | "olsfe" | "ppmlfe" | "pair";

export type SpecResult = {
  id: SpecId;
  n: number;
  beta: number;
  se: number;
  /** Distance coefficient, where the specification estimates one. */
  gamma?: number;
};

/** Exporter-time (all) and importer-time (economy 0 left out) indicator columns: rank N·T + (N−1)·T. */
function timeEffects(o: Obs, base: number): number[] {
  const out = [base + o.i * T + o.t];
  if (o.j !== 0) out.push(base + N * T + (o.j - 1) * T + o.t);
  return out;
}

export function estimateAll(panel: Obs[]): SpecResult[] {
  const pos = panel.filter((o) => o.trade > 0);
  const pairOf = (o: Obs) => o.i * N + o.j;
  const res: SpecResult[] = [];

  // 1. Naive OLS: constant, ln GDP_i, ln GDP_j, ln D, border, FTA.
  {
    const rows = pos.map((o) => ({
      idx: [0, 1, 2, 3, 4, 5],
      val: [1, Math.log(o.gdpI), Math.log(o.gdpJ), o.lnDist, o.border, o.fta],
    }));
    const e = olsSparse(
      rows,
      6,
      pos.map((o) => Math.log(o.trade)),
      pos.map(pairOf),
      [5, 3],
    );
    res.push({ id: "naive", n: pos.length, beta: e.b[0]!, se: e.se[0]!, gamma: -e.b[1]! });
  }

  // 2 and 3. Exporter-time and importer-time effects, ln D, border, FTA.
  const kFe = N * T + (N - 1) * T;
  const feRows = (data: Obs[]) =>
    data.map((o) => {
      const idx = timeEffects(o, 0);
      return {
        idx: [...idx, kFe, kFe + 1, kFe + 2],
        val: [...idx.map(() => 1), o.lnDist, o.border, o.fta],
      };
    });
  {
    const e = olsSparse(
      feRows(pos),
      kFe + 3,
      pos.map((o) => Math.log(o.trade)),
      pos.map(pairOf),
      [kFe + 2, kFe],
    );
    res.push({ id: "olsfe", n: pos.length, beta: e.b[0]!, se: e.se[0]!, gamma: -e.b[1]! });
  }
  {
    const e = ppmlSparse(
      feRows(panel),
      kFe + 3,
      panel.map((o) => o.trade),
      panel.map(pairOf),
      [kFe + 2, kFe],
    );
    res.push({ id: "ppmlfe", n: panel.length, beta: e.b[0]!, se: e.se[0]!, gamma: -e.b[1]! });
  }

  // 4. Pair effects, exporter-time and importer-time effects, FTA.
  {
    const e = pairFE(panel, (o) => [o.fta]);
    res.push({ id: "pair", n: e.n, beta: e.b[0]!, se: e.se[0]! });
  }
  return res;
}

/**
 * PPML with pair effects (all N² pairs) and exporter-time and importer-time effects from the second
 * period on, plus the regressors `regs` returns for each observation. Pairs with no recorded trade
 * in any period carry no information and are left out, as ppmlhdfe does.
 */
export function pairFE(panel: Obs[], regs: (o: Obs) => number[]): Est & { n: number } {
  const pairOf = (o: Obs) => o.i * N + o.j;
  const kE = N * (T - 1);
  const kI = (N - 1) * (T - 1);
  const nx = regs(panel[0]!).length;
  const xcols = Array.from({ length: nx }, (_, m) => N * N + kE + kI + m);
  const rows = panel.map((o) => {
    const idx = [pairOf(o)];
    if (o.t > 0) {
      idx.push(N * N + o.i * (T - 1) + (o.t - 1));
      if (o.j !== 0) idx.push(N * N + kE + (o.j - 1) * (T - 1) + (o.t - 1));
    }
    return { idx: [...idx, ...xcols], val: [...idx.map(() => 1), ...regs(o)] };
  });
  const live = new Set(panel.filter((o) => o.trade > 0).map(pairOf));
  const keep = panel.map((o, n) => (live.has(pairOf(o)) ? n : -1)).filter((n) => n >= 0);
  const idMap = new Map<number, number>();
  const rr = keep.map((n) => {
    const r = rows[n]!;
    return {
      idx: r.idx.map((c) => {
        if (!idMap.has(c)) idMap.set(c, idMap.size);
        return idMap.get(c)!;
      }),
      val: r.val,
    };
  });
  const e = ppmlSparse(
    rr,
    idMap.size,
    keep.map((n) => panel[n]!.trade),
    keep.map((n) => pairOf(panel[n]!)),
    xcols.map((c) => idMap.get(c)!),
  );
  return { ...e, n: keep.length };
}

/** Percentage change in trade between members implied by a coefficient: (e^β − 1) × 100. */
export function ftaPct(beta: number): number {
  return (Math.exp(beta) - 1) * 100;
}

export function panelCSV(panel: Obs[], s: FtaSettings): string {
  const head = `# Gravity Lab: simulated panel, not real data. True FTA coefficient = ${s.beta}; seed = ${s.seed}`;
  const cols = "exporter,importer,year,trade,ln_dist,border,fta,gdp_exp,gdp_imp";
  const lines = panel.map((o) =>
    [
      ECON[o.i],
      ECON[o.j],
      YEARS[o.t],
      o.trade.toPrecision(6),
      o.lnDist.toFixed(4),
      o.border,
      o.fta,
      o.gdpI.toFixed(2),
      o.gdpJ.toFixed(2),
    ].join(","),
  );
  return [head, cols, ...lines].join("\n") + "\n";
}

export function panelDo(s: FtaSettings): string {
  return `* Gravity Lab: structural gravity and the effect of an FTA (simulated data)
* True FTA coefficient = ${s.beta}. Requires: ssc install ppmlhdfe (Correia, Guimaraes & Zylkin, 2020)
import delimited fta_panel.csv, clear rowrange(2)
egen exp_time = group(exporter year)
egen imp_time = group(importer year)
egen pair_id  = group(exporter importer)
gen ln_trade = ln(trade)
gen ln_gdp_exp = ln(gdp_exp)
gen ln_gdp_imp = ln(gdp_imp)

* 1. Naive OLS, zeros dropped
reg ln_trade ln_gdp_exp ln_gdp_imp ln_dist border fta, cluster(pair_id)
* 2. OLS with exporter-time and importer-time fixed effects
reghdfe ln_trade ln_dist border fta, absorb(exp_time imp_time) cluster(pair_id)
* 3. PPML with the same fixed effects, zeros kept
ppmlhdfe trade ln_dist border fta, absorb(exp_time imp_time) cluster(pair_id)
* 4. PPML with exporter-time, importer-time and pair fixed effects
ppmlhdfe trade fta, absorb(exp_time imp_time pair_id) cluster(pair_id)
display "Effect on members' trade: " (exp(_b[fta]) - 1) * 100 " %"
`;
}

export type McRow = { id: SpecId; mean: number; sd: number; values: number[] };

/** Re-draw the world `reps` times with the same settings and summarise each estimator. */
export function monteCarlo(s: FtaSettings, reps: number): McRow[] {
  const acc = new Map<SpecId, number[]>();
  for (let r = 0; r < reps; r++) {
    for (const e of estimateAll(simulate({ ...s, seed: 1000 + r }))) {
      const list = acc.get(e.id) ?? [];
      list.push(e.beta);
      acc.set(e.id, list);
    }
  }
  return [...acc.entries()].map(([id, values]) => {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const sd = Math.sqrt(
      values.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, values.length - 1),
    );
    return { id, mean, sd, values };
  });
}
