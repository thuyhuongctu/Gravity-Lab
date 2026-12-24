/**
 * Regional linkage on a simulated delta: eight provinces, a river, a road network.
 *
 * 1. Trade between provinces follows structural gravity with multilateral resistance
 *    (Anderson & van Wincoop, 2003) over the shortest road distance, not the straight line.
 *    Estimating the distance elasticity with PPML (Santos Silva & Tenreyro, 2006) shows how the
 *    choice of distance matters: road-network distance is what a GIS gives you.
 * 2. A project (a bridge, an upgraded road) shortens some shortest paths. Market access
 *    MA_i = Σ_j Y_j d_ij^(−γ) (Harris, 1954; Donaldson & Hornbeck, 2016) and real income in full
 *    general equilibrium (exact hat algebra, as in the FTA lesson) show who gains and who loses.
 * Every number is simulated: no province here is a real one.
 */
import { conditionalGE, fullGE } from "./fta-ge.ts";
import { ppmlSparse, type SRow } from "./fta.ts";

export type Province = { id: string; x: number; y: number; grdp: number; hub?: boolean };

/** Positions in km on a schematic map; GRDP in thousand billion VND a year. Hypothetical. */
export const PROVINCES: Province[] = [
  { id: "1", x: 40, y: 40, grdp: 60 },
  { id: "2", x: 130, y: 60, grdp: 140, hub: true },
  { id: "3", x: 215, y: 35, grdp: 70 },
  { id: "4", x: 295, y: 70, grdp: 50 },
  { id: "5", x: 45, y: 165, grdp: 55 },
  { id: "6", x: 140, y: 150, grdp: 90 },
  { id: "7", x: 230, y: 170, grdp: 65 },
  { id: "8", x: 120, y: 235, grdp: 40 },
];
export const NP = PROVINCES.length;

/** The river runs between the northern (1–4) and southern (5–8) provinces. */
export const RIVER_Y = 105;

export type Edge = { a: number; b: number; factor: number };

/** Existing roads; factor = road length ÷ straight-line length (winding roads > 1). */
export const ROADS: Edge[] = [
  { a: 0, b: 1, factor: 1.3 },
  { a: 1, b: 2, factor: 1.3 },
  { a: 2, b: 3, factor: 1.3 },
  { a: 4, b: 5, factor: 1.3 },
  { a: 5, b: 6, factor: 1.3 },
  { a: 5, b: 7, factor: 1.3 },
  { a: 4, b: 7, factor: 1.4 },
  { a: 6, b: 7, factor: 1.4 },
  { a: 1, b: 5, factor: 1.2 }, // the only bridge
];

export type ProjectId = "bridgeEast" | "bridgeWest" | "expressway";

export type Project = {
  id: ProjectId;
  vi: string;
  en: string;
  add: Edge[];
  upgrade: Edge[];
  /** Capital cost, thousand billion VND. Hypothetical. */
  cost: number;
};

export const PROJECTS: Project[] = [
  {
    id: "bridgeEast",
    vi: "Cầu phía đông (3 – 7)",
    en: "East bridge (3 – 7)",
    add: [{ a: 2, b: 6, factor: 1.15 }],
    upgrade: [],
    cost: 6,
  },
  {
    id: "bridgeWest",
    vi: "Cầu phía tây (1 – 5)",
    en: "West bridge (1 – 5)",
    add: [{ a: 0, b: 4, factor: 1.15 }],
    upgrade: [],
    cost: 6,
  },
  {
    id: "expressway",
    vi: "Cao tốc 2 – 3 – 4 (rút 25% đường đi)",
    en: "Expressway 2 – 3 – 4 (25% shorter)",
    add: [],
    upgrade: [
      { a: 1, b: 2, factor: 1.3 * 0.75 },
      { a: 2, b: 3, factor: 1.3 * 0.75 },
    ],
    cost: 20,
  },
];

export function straight(i: number, j: number): number {
  const p = PROVINCES[i]!;
  const q = PROVINCES[j]!;
  return Math.hypot(p.x - q.x, p.y - q.y);
}

/** Distance within a province (trade with itself). */
export const INTERNAL_KM = 20;

/** Shortest road distances (Floyd–Warshall) over the network, with an optional project. */
export function roadDistances(project?: ProjectId): number[][] {
  const pr = PROJECTS.find((p) => p.id === project);
  const edges = new Map<string, number>();
  const put = (e: Edge) =>
    edges.set(`${Math.min(e.a, e.b)}-${Math.max(e.a, e.b)}`, straight(e.a, e.b) * e.factor);
  ROADS.forEach(put);
  pr?.add.forEach(put);
  pr?.upgrade.forEach(put);
  const D = Array.from({ length: NP }, (_, i) =>
    Array.from({ length: NP }, (_, j) => (i === j ? 0 : Infinity)),
  );
  for (const [k, len] of edges) {
    const [a, b] = k.split("-").map(Number) as [number, number];
    D[a]![b] = Math.min(D[a]![b]!, len);
    D[b]![a] = Math.min(D[b]![a]!, len);
  }
  for (let k = 0; k < NP; k++)
    for (let i = 0; i < NP; i++)
      for (let j = 0; j < NP; j++)
        if (D[i]![k]! + D[k]![j]! < D[i]![j]!) D[i]![j] = D[i]![k]! + D[k]![j]!;
  for (let i = 0; i < NP; i++) D[i]![i] = INTERNAL_KM;
  return D;
}

export function straightDistances(): number[][] {
  return Array.from({ length: NP }, (_, i) =>
    Array.from({ length: NP }, (_, j) => (i === j ? INTERNAL_KM : straight(i, j))),
  );
}

export const TRUE_GAMMA = 1.2;
export const TRUE_BORDER = 0.8;

/** Noise-free baseline flows X[i][j] (thousand billion VND), balanced: rows and columns sum to GRDP. */
export function baselineFlows(
  gamma = TRUE_GAMMA,
  border = TRUE_BORDER,
  D = roadDistances(),
): number[][] {
  const Y = PROVINCES.map((p) => p.grdp);
  const W = Y.reduce((a, b) => a + b, 0);
  const A = D.map((r, i) =>
    r.map((d, j) => Math.pow(d, -gamma) * (i === j ? 1 : Math.exp(-border))),
  );
  let Pi = new Array<number>(NP).fill(1);
  let P = new Array<number>(NP).fill(1);
  for (let it = 0; it < 5000; it++) {
    const nPi = Pi.map((_, i) => A[i]!.reduce((s, a, j) => s + (a * Y[j]!) / (P[j]! * W), 0));
    const nP = P.map((_, j) => A.reduce((s, row, i) => s + (row[j]! * Y[i]!) / (nPi[i]! * W), 0));
    const k = nP[0]!;
    const p2 = nP.map((v) => v / k);
    const pi2 = nPi.map((v) => v * k);
    const diff = Math.max(...p2.map((v, j) => Math.abs(v - P[j]!)));
    Pi = pi2;
    P = p2;
    if (diff < 1e-13) break;
  }
  return A.map((r, i) => r.map((a, j) => ((Y[i]! * Y[j]!) / W) * (a / (Pi[i]! * P[j]!))));
}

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

/** "Observed" flows: the baseline times a mean-one lognormal error. */
export function observedFlows(noise: number, seed: number): number[][] {
  const u = rng(seed);
  const z = () => Math.sqrt(-2 * Math.log(Math.max(u(), 1e-12))) * Math.cos(2 * Math.PI * u());
  return baselineFlows().map((r) => r.map((x) => x * Math.exp(noise * z() - (noise * noise) / 2)));
}

export type GravityFit = { gamma: number; se: number; border: number };

/** PPML with exporter and importer effects, ln distance and a border dummy, on one cross-section. */
export function fitGravity(X: number[][], D: number[][]): GravityFit {
  const rows: SRow[] = [];
  const y: number[] = [];
  const cl: number[] = [];
  const kFe = NP + (NP - 1);
  for (let i = 0; i < NP; i++)
    for (let j = 0; j < NP; j++) {
      const idx = [i];
      if (j > 0) idx.push(NP + j - 1);
      rows.push({
        idx: [...idx, kFe, kFe + 1],
        val: [...idx.map(() => 1), Math.log(D[i]![j]!), i === j ? 0 : 1],
      });
      y.push(X[i]![j]!);
      cl.push(Math.min(i, j) * NP + Math.max(i, j));
    }
  const e = ppmlSparse(rows, kFe + 2, y, cl, [kFe, kFe + 1]);
  return { gamma: -e.b[0]!, se: e.se[0]!, border: -e.b[1]! };
}

/** Harris market access Σ_j Y_j d_ij^(−γ), own province included. */
export function marketAccess(D: number[][], gamma: number): number[] {
  return D.map((r) => r.reduce((s, d, j) => s + PROVINCES[j]!.grdp * Math.pow(d, -gamma), 0));
}

export type ProjectEffect = {
  id: ProjectId;
  /** Road km to the hub before and after. */
  kmHubBefore: number[];
  kmHubAfter: number[];
  maChange: number[];
  /** Change in trade with other provinces, conditional GE. */
  tradeCond: number[];
  welfare: number[];
  /** Σ welfare change × GRDP, thousand billion VND a year. */
  regionGain: number;
  losers: number;
};

export function projectEffect(id: ProjectId, gamma: number, theta: number): ProjectEffect {
  const D0 = roadDistances();
  const D1 = roadDistances(id);
  const X = baselineFlows();
  const ahat = D0.map((r, i) => r.map((d, j) => Math.pow(D1[i]![j]! / d, -gamma)));
  const ge = fullGE(X, ahat, theta);
  const cond = conditionalGE(X, ahat);
  const ma0 = marketAccess(D0, gamma);
  const ma1 = marketAccess(D1, gamma);
  const hub = PROVINCES.findIndex((p) => p.hub);
  const tradeCond = X.map((row, i) => {
    let b = 0;
    let c = 0;
    row.forEach((x, j) => {
      if (j === i) return;
      b += x;
      c += x * cond[i]![j]!;
    });
    return c / b - 1;
  });
  return {
    id,
    kmHubBefore: D0.map((r, i) => (i === hub ? 0 : r[hub]!)),
    kmHubAfter: D1.map((r, i) => (i === hub ? 0 : r[hub]!)),
    maChange: ma1.map((v, i) => v / ma0[i]! - 1),
    tradeCond,
    welfare: ge.welfare,
    regionGain: ge.welfare.reduce((s, w, i) => s + w * PROVINCES[i]!.grdp, 0),
    losers: ge.welfare.filter((w) => w < -1e-9).length,
  };
}

export function flowsCSV(X: number[][]): string {
  const D = roadDistances();
  const S = straightDistances();
  const lines = [
    "# Gravity Lab: simulated provinces, not real data. Thousand billion VND.",
    "exporter,importer,trade,road_km,straight_km,border",
  ];
  for (let i = 0; i < NP; i++)
    for (let j = 0; j < NP; j++)
      lines.push(
        [
          `P${PROVINCES[i]!.id}`,
          `P${PROVINCES[j]!.id}`,
          X[i]![j]!.toFixed(4),
          D[i]![j]!.toFixed(1),
          S[i]![j]!.toFixed(1),
          i === j ? 0 : 1,
        ].join(","),
      );
  return lines.join("\n") + "\n";
}

export function regionDo(): string {
  return `* Gravity Lab: gravity between provinces (simulated data)
* Requires: ssc install ppmlhdfe
import delimited region_flows.csv, clear rowrange(2)
gen ln_road = ln(road_km)
gen ln_straight = ln(straight_km)
* Road-network distance (what a GIS gives)
ppmlhdfe trade ln_road border, absorb(exporter importer) vce(robust)
* Straight-line distance
ppmlhdfe trade ln_straight border, absorb(exporter importer) vce(robust)
`;
}
