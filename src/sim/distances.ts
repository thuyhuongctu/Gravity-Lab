/**
 * Many dimensions of distance for the gravity model: geographic, cultural, institutional,
 * economic and linguistic, between any two of the seventeen economies of the FDI room.
 *
 * - Geographic: great-circle km between capitals.
 * - Cultural: Kogut–Singh index over Hofstede's four original dimensions (see culture.ts).
 * - Institutional: the same Kogut–Singh form over the six Worldwide Governance Indicators, 2024.
 * - Economic: |ln GDPpcᵢ − ln GDPpcⱼ|, GDP per capita at PPP, 2024 (Linder, 1961, for trade;
 *   vertical FDI looks for the opposite).
 * - Linguistic: 1 − CSL, the probability that two random people do NOT share a spoken language
 *   (Melitz & Toubal, 2014).
 */
import { CULTURE, ORIGINAL_FOUR, kogutSingh } from "./culture.ts";
import { CNL, COL, CSL, DIST_ISO, GDPPC, WGI } from "./distances-data.ts";

export type DimKey = "geo" | "cult" | "inst" | "econ" | "lang";
export const DIM_KEYS: DimKey[] = ["geo", "cult", "inst", "econ", "lang"];

/** Capitals (lat, lon) for the great-circle distance. */
const CAPITAL: Record<string, [number, number]> = {
  VNM: [21.0285, 105.8542],
  KOR: [37.5665, 126.978],
  TWN: [25.033, 121.5654],
  HKG: [22.3193, 114.1694],
  MYS: [3.139, 101.6869],
  CHN: [39.9042, 116.4074],
  SGP: [1.3521, 103.8198],
  JPN: [35.6762, 139.6503],
  THA: [13.7563, 100.5018],
  DEU: [52.52, 13.405],
  FRA: [48.8566, 2.3522],
  NLD: [52.3676, 4.9041],
  RUS: [55.7558, 37.6173],
  GBR: [51.5074, -0.1278],
  USA: [38.9072, -77.0369],
  CAN: [45.4215, -75.6972],
  AUS: [-35.2809, 149.13],
};

export function km(a: string, b: string): number {
  const p = CAPITAL[a];
  const q = CAPITAL[b];
  if (!p || !q) return NaN;
  const R = 6371.0088;
  const rad = Math.PI / 180;
  const dLat = (q[0] - p[0]) * rad;
  const dLon = (q[1] - p[1]) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(p[0] * rad) * Math.cos(q[0] * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

const WGI_VAR = [0, 1, 2, 3, 4, 5].map((k) => {
  const xs = DIST_ISO.map((c) => WGI[c]![k]!);
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1);
});

/** Kogut–Singh index over the six WGI estimates, variances over the seventeen economies. */
export function institutional(a: string, b: string): number {
  const p = WGI[a];
  const q = WGI[b];
  if (!p || !q) return NaN;
  return p.reduce((s, x, k) => s + (x - q[k]!) ** 2 / WGI_VAR[k]!, 0) / 6;
}

/** Absolute gap in log GDP per capita (PPP); NaN where the data are missing. */
export function economic(a: string, b: string): number {
  const p = GDPPC[a];
  const q = GDPPC[b];
  if (p === undefined || q === undefined) return NaN;
  return Math.abs(Math.log(p) - Math.log(q));
}

function idx(c: string): number {
  return (DIST_ISO as readonly string[]).indexOf(c);
}

export function language(a: string, b: string): { col: number; csl: number; cnl: number } {
  const i = idx(a);
  const j = idx(b);
  if (i < 0 || j < 0) return { col: NaN, csl: NaN, cnl: NaN };
  return { col: COL[i]![j]!, csl: CSL[i]![j]!, cnl: CNL[i]![j]! };
}

export type PairDistances = Record<DimKey, number> & { id: string; col: number; csl: number };

export function pairDistances(home: string, partner: string): PairDistances {
  const l = language(home, partner);
  return {
    id: partner,
    geo: km(home, partner),
    cult: CULTURE.some((c) => c.id === home) ? kogutSingh(home, partner, ORIGINAL_FOUR).cd : NaN,
    inst: institutional(home, partner),
    econ: economic(home, partner),
    lang: 1 - l.csl,
    col: l.col,
    csl: l.csl,
  };
}

export function partnersOf(home: string): PairDistances[] {
  return DIST_ISO.filter((c) => c !== home).map((c) => pairDistances(home, c));
}

/** Resistance coefficients: the log flow falls by κ per unit of each distance (γ per unit of ln km). */
export type Weights = Record<DimKey, number>;

export const DEFAULT_WEIGHTS: Weights = { geo: 0.9, cult: 0.2, inst: 0.3, econ: 0, lang: 0.5 };

/** Log resistance of a pair over the switched-on dimensions; NaN if a switched-on one is missing. */
export function resistance(p: PairDistances, on: DimKey[], w: Weights): number {
  return on.reduce((s, k) => s + w[k] * (k === "geo" ? Math.log(p[k]) : p[k]), 0);
}

/** Partners ranked from least to most resisted (strongest to weakest pull), missing data left out. */
export function rankByResistance(
  home: string,
  on: DimKey[],
  w: Weights,
): { ranked: Array<{ id: string; r: number }>; missing: string[] } {
  const all = partnersOf(home).map((p) => ({ id: p.id, r: resistance(p, on, w) }));
  return {
    ranked: all.filter((x) => Number.isFinite(x.r)).sort((a, b) => a.r - b.r),
    missing: all.filter((x) => !Number.isFinite(x.r)).map((x) => x.id),
  };
}

/** Pearson correlation of two dimensions across the partners of `home` (log km for geography). */
export function correlation(home: string, a: DimKey, b: DimKey): number {
  const v = (p: PairDistances, k: DimKey) => (k === "geo" ? Math.log(p[k]) : p[k]);
  const rows = partnersOf(home).filter((p) => Number.isFinite(v(p, a)) && Number.isFinite(v(p, b)));
  const n = rows.length;
  if (n < 3) return NaN;
  const xa = rows.map((p) => v(p, a));
  const xb = rows.map((p) => v(p, b));
  const ma = xa.reduce((s, x) => s + x, 0) / n;
  const mb = xb.reduce((s, x) => s + x, 0) / n;
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  for (let i = 0; i < n; i++) {
    sab += (xa[i]! - ma) * (xb[i]! - mb);
    saa += (xa[i]! - ma) ** 2;
    sbb += (xb[i]! - mb) ** 2;
  }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : NaN;
}

/** Standard deviation of a dimension across the partners of `home`: zero means it cannot be estimated there. */
export function spread(home: string, k: DimKey): number {
  const xs = partnersOf(home)
    .map((p) => (k === "geo" ? Math.log(p[k]) : p[k]))
    .filter(Number.isFinite);
  const m = xs.reduce((s, x) => s + x, 0) / xs.length;
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, xs.length - 1));
}
