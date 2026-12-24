/**
 * Economic cost-benefit analysis of a hypothetical trade-corridor project, linked to the gravity model.
 *
 * The project cuts the effective distance (transport cost) along a corridor by a share d.
 * - Existing trade V saves transport costs τ·d·V a year.
 * - Gravity predicts new trade ΔV = V·((1 − d)^(−γ) − 1), with γ the distance elasticity
 *   (about 0.9 in the meta-analysis of Disdier & Head, 2008). New trade is valued with the
 *   rule of a half: ½·τ·d·ΔV (Boardman et al., 2018). The value of the new trade itself is not a
 *   benefit: counting it is double counting.
 * - Economic costs are financial costs times a conversion factor (taxes and transfers removed).
 * All money in billion VND (tỷ đồng); every number here is illustrative, not a real project.
 */

export type CbaSettings = {
  /** Capital cost, financial, billion VND. */
  capex: number;
  /** Years of delay on top of three years of construction; the capital is spread over all of them. */
  delay: number;
  /** Trade through the corridor in the first year of operation, billion VND a year. */
  v0: number;
  /** Growth of trade a year. */
  g: number;
  /** Transport cost as a share of the value of trade. */
  tau: number;
  /** Fall in effective distance (transport cost) brought by the project. */
  d: number;
  /** Distance elasticity of trade. */
  gamma: number;
  /** Operation and maintenance a year, as a share of capital cost. */
  om: number;
  /** Conversion factor from financial to economic costs. */
  cf: number;
  /** Real discount rate. */
  r: number;
  /** Years of operation. */
  life: number;
};

export const DEFAULT_CBA: CbaSettings = {
  capex: 10000,
  delay: 0,
  v0: 40000,
  g: 0.05,
  tau: 0.1,
  d: 0.2,
  gamma: 0.9,
  om: 0.015,
  cf: 0.85,
  r: 0.1,
  life: 25,
};

export const BUILD_YEARS = 3;
const BUILD_SPLIT = [0.3, 0.4, 0.3];

export type Flow = {
  /** Year from the start of construction, 0-based. */
  t: number;
  cost: number;
  saving: number;
  generated: number;
  benefit: number;
  net: number;
  df: number;
  pv: number;
  cumPv: number;
};

/** Share of trade created by a fall d in distance, from the gravity equation. */
export function tradeResponse(d: number, gamma: number): number {
  return Math.pow(1 - d, -gamma) - 1;
}

function capexShares(delay: number): number[] {
  if (delay <= 0) return BUILD_SPLIT;
  const n = BUILD_YEARS + delay;
  return Array.from({ length: n }, () => 1 / n);
}

export function cashFlows(s: CbaSettings, rate = s.r): Flow[] {
  const shares = capexShares(Math.round(s.delay));
  const build = shares.length;
  const resp = tradeResponse(s.d, s.gamma);
  const out: Flow[] = [];
  let cum = 0;
  for (let t = 0; t < build + s.life; t++) {
    const op = t - build; // year of operation, 0-based; negative while building
    const cost = s.cf * (op < 0 ? s.capex * shares[t]! : s.om * s.capex);
    const v = op < 0 ? 0 : s.v0 * Math.pow(1 + s.g, op);
    const saving = s.tau * s.d * v;
    const generated = 0.5 * s.tau * s.d * v * resp;
    const benefit = saving + generated;
    const net = benefit - cost;
    const df = Math.pow(1 + rate, -t);
    const pv = net * df;
    cum += pv;
    out.push({ t, cost, saving, generated, benefit, net, df, pv, cumPv: cum });
  }
  return out;
}

export type CbaResult = {
  npv: number;
  pvBenefit: number;
  pvCost: number;
  bcr: number;
  /** Economic internal rate of return; NaN if there is none in (−0.99, 1). */
  eirr: number;
  /** First year (from the start of construction) at which cumulative discounted net benefit turns positive. */
  payback: number | null;
  /** What NPV would be if the value of the new trade were wrongly added as a benefit. */
  npvDoubleCounted: number;
};

export function npvAt(s: CbaSettings, rate: number): number {
  return cashFlows(s, rate).reduce((a, f) => a + f.pv, 0);
}

export function irr(s: CbaSettings): number {
  let lo = -0.99;
  let hi = 1;
  let flo = npvAt(s, lo);
  const fhi = npvAt(s, hi);
  if (!(flo > 0 && fhi < 0)) return NaN;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    const fm = npvAt(s, mid);
    if (fm > 0) {
      lo = mid;
      flo = fm;
    } else hi = mid;
  }
  return (lo + hi) / 2;
}

export function evaluate(s: CbaSettings): CbaResult {
  const fl = cashFlows(s);
  const pvBenefit = fl.reduce((a, f) => a + f.benefit * f.df, 0);
  const pvCost = fl.reduce((a, f) => a + f.cost * f.df, 0);
  const npv = pvBenefit - pvCost;
  const resp = tradeResponse(s.d, s.gamma);
  const build = capexShares(Math.round(s.delay)).length;
  const pvNewTrade = fl.reduce(
    (a, f) => a + (f.t >= build ? s.v0 * Math.pow(1 + s.g, f.t - build) * resp * f.df : 0),
    0,
  );
  const pb = fl.find((f) => f.cumPv > 0);
  return {
    npv,
    pvBenefit,
    pvCost,
    bcr: pvCost > 0 ? pvBenefit / pvCost : NaN,
    eirr: irr(s),
    payback: pb ? pb.t : null,
    npvDoubleCounted: npv + pvNewTrade,
  };
}

/** τ moves NPV exactly as V0 does, and the conversion factor exactly as capital cost, so they are left out. */
export type SensKey = "capex" | "v0" | "d" | "gamma" | "g" | "r";
export const SENS_KEYS: SensKey[] = ["capex", "v0", "d", "r", "g", "gamma"];

/** NPV when one variable is moved by a relative change (e.g. −0.2 = 20 % lower). */
export function npvShift(s: CbaSettings, k: SensKey, rel: number): number {
  return evaluate({ ...s, [k]: s[k] * (1 + rel) }).npv;
}

/** Tornado: NPV at −p and +p on each variable, sorted by swing. */
export function tornado(s: CbaSettings, p = 0.2): Array<{ k: SensKey; lo: number; hi: number }> {
  return SENS_KEYS.map((k) => ({ k, lo: npvShift(s, k, -p), hi: npvShift(s, k, p) })).sort(
    (a, b) => Math.abs(b.hi - b.lo) - Math.abs(a.hi - a.lo),
  );
}

/**
 * Switching value: the relative change in one variable that brings NPV to zero, searched in the
 * direction that lowers NPV, up to ±max. null if NPV does not cross zero there (or is already ≤ 0).
 */
export function switchingValue(s: CbaSettings, k: SensKey, max = 3): number | null {
  const base = evaluate(s).npv;
  if (!(base > 0)) return null;
  const up = npvShift(s, k, 0.01) < base;
  const sign = up ? 1 : -1;
  const lim = up ? max : 0.99;
  if (npvShift(s, k, sign * lim) > 0) return null;
  let lo = 0;
  let hi = lim;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (npvShift(s, k, sign * mid) > 0) lo = mid;
    else hi = mid;
  }
  return (sign * (lo + hi)) / 2;
}

export function flowsCSV(s: CbaSettings): string {
  const fl = cashFlows(s);
  const head = [
    "# Illustrative project, not a real one. Billion VND, economic prices.",
    `# capex=${s.capex}, delay=${s.delay}, v0=${s.v0}, g=${s.g}, tau=${s.tau}, d=${s.d}, gamma=${s.gamma}, om=${s.om}, cf=${s.cf}, r=${s.r}, life=${s.life}`,
    "year,cost,saving_existing_trade,benefit_new_trade,benefit,net,discount_factor,pv_net",
  ];
  const rows = fl.map((f) =>
    [f.t, f.cost, f.saving, f.generated, f.benefit, f.net, f.df, f.pv]
      .map((x, i) => (i === 0 ? String(x) : x.toFixed(4)))
      .join(","),
  );
  return head.concat(rows).join("\n") + "\n";
}
