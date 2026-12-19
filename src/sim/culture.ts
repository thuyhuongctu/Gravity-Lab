/**
 * Cultural distance for the gravity model: Hofstede's dimensions and the Kogut–Singh index.
 *
 * CD_ij = (1/n) · Σ_k (I_ki − I_kj)² / V_k  (Kogut & Singh, 1988),
 * where I_ki is country i's score on dimension k and V_k is the variance of dimension k
 * across the countries in the sample. Dividing by V_k puts every dimension on the same scale,
 * so the index changes when the learner adds or drops a dimension: the point of the lesson.
 *
 * Scores are the six-dimension values published with Hofstede, Hofstede and Minkov (2010)
 * for the seventeen countries of the FDI room (Vietnam and its sixteen partners in Phan & Do, 2019).
 * They are teaching values: check them against the source before using them in research.
 */

export type DimId = "pdi" | "idv" | "mas" | "uai" | "lto" | "ivr";

export const DIMS: Array<{ id: DimId; vi: string; en: string; hint: [string, string] }> = [
  {
    id: "pdi",
    vi: "Khoảng cách quyền lực",
    en: "Power distance",
    hint: [
      "Mức người ít quyền chấp nhận quyền lực phân bố không đều.",
      "How far the less powerful accept that power is unequally distributed.",
    ],
  },
  {
    id: "idv",
    vi: "Chủ nghĩa cá nhân",
    en: "Individualism",
    hint: [
      "Cá nhân hay nhóm là đơn vị chính của xã hội.",
      "Whether the individual or the group comes first.",
    ],
  },
  {
    id: "mas",
    vi: "Nam tính",
    en: "Masculinity",
    hint: [
      "Đề cao cạnh tranh, thành tích hay sự quan tâm, chất lượng sống.",
      "Competition and achievement versus caring and quality of life.",
    ],
  },
  {
    id: "uai",
    vi: "Né tránh bất định",
    en: "Uncertainty avoidance",
    hint: [
      "Mức khó chịu trước tình huống mơ hồ, chưa biết.",
      "How uncomfortable people are with ambiguity and the unknown.",
    ],
  },
  {
    id: "lto",
    vi: "Định hướng dài hạn",
    en: "Long-term orientation",
    hint: ["Thêm vào năm 1991; dữ liệu theo Minkov.", "Added in 1991; data from Minkov."],
  },
  {
    id: "ivr",
    vi: "Thỏa mãn – kiềm chế",
    en: "Indulgence",
    hint: ["Thêm vào năm 2010.", "Added in 2010."],
  },
];

export type CultureCountry = {
  id: string;
  /** PDI, IDV, MAS, UAI, LTO, IVR. */
  s: [number, number, number, number, number, number];
  /** Official languages (ISO 639-1). */
  lang: string[];
};

export const CULTURE: CultureCountry[] = [
  { id: "VNM", s: [70, 20, 40, 30, 57, 35], lang: ["vi"] },
  { id: "KOR", s: [60, 18, 39, 85, 100, 29], lang: ["ko"] },
  { id: "TWN", s: [58, 17, 45, 69, 93, 49], lang: ["zh"] },
  { id: "HKG", s: [68, 25, 57, 29, 61, 17], lang: ["zh", "en"] },
  { id: "MYS", s: [100, 26, 50, 36, 41, 57], lang: ["ms"] },
  { id: "CHN", s: [80, 20, 66, 30, 87, 24], lang: ["zh"] },
  { id: "SGP", s: [74, 20, 48, 8, 72, 46], lang: ["en", "ms", "zh", "ta"] },
  { id: "JPN", s: [54, 46, 95, 92, 88, 42], lang: ["ja"] },
  { id: "THA", s: [64, 20, 34, 64, 32, 45], lang: ["th"] },
  { id: "DEU", s: [35, 67, 66, 65, 83, 40], lang: ["de"] },
  { id: "FRA", s: [68, 71, 43, 86, 63, 48], lang: ["fr"] },
  { id: "NLD", s: [38, 80, 14, 53, 67, 68], lang: ["nl"] },
  { id: "RUS", s: [93, 39, 36, 95, 81, 20], lang: ["ru"] },
  { id: "GBR", s: [35, 89, 66, 35, 51, 69], lang: ["en"] },
  { id: "USA", s: [40, 91, 62, 46, 26, 68], lang: ["en"] },
  { id: "CAN", s: [39, 80, 52, 48, 36, 68], lang: ["en", "fr"] },
  { id: "AUS", s: [36, 90, 61, 51, 21, 71], lang: ["en"] },
];

const IDX: Record<DimId, number> = { pdi: 0, idv: 1, mas: 2, uai: 3, lto: 4, ivr: 5 };

/** The four original dimensions (Hofstede, 1980), as Kogut and Singh (1988) used them. */
export const ORIGINAL_FOUR: DimId[] = ["pdi", "idv", "mas", "uai"];
export const ALL_SIX: DimId[] = DIMS.map((d) => d.id);

export function score(c: CultureCountry, d: DimId): number {
  return c.s[IDX[d]];
}

export function cultureOf(id: string): CultureCountry | undefined {
  return CULTURE.find((c) => c.id === id);
}

/** Sample variance (n − 1) of one dimension across the given countries. */
export function variance(d: DimId, sample: CultureCountry[] = CULTURE): number {
  const xs = sample.map((c) => score(c, d));
  const n = xs.length;
  if (n < 2) return 0;
  const m = xs.reduce((a, b) => a + b, 0) / n;
  return xs.reduce((a, x) => a + (x - m) ** 2, 0) / (n - 1);
}

export type KsTerm = { dim: DimId; gap: number; v: number; term: number };

/** Kogut–Singh index between countries a and b over the chosen dimensions, with each term shown. */
export function kogutSingh(
  a: string,
  b: string,
  dims: DimId[],
  sample: CultureCountry[] = CULTURE,
): { cd: number; terms: KsTerm[] } {
  const ca = cultureOf(a);
  const cb = cultureOf(b);
  if (!ca || !cb || dims.length === 0) return { cd: 0, terms: [] };
  const terms = dims.map((dim) => {
    const gap = score(ca, dim) - score(cb, dim);
    const v = variance(dim, sample);
    return { dim, gap, v, term: v > 0 ? (gap * gap) / v : 0 };
  });
  const cd = terms.reduce((s, t) => s + t.term, 0) / dims.length;
  return { cd, terms };
}

/** 1 when the two countries share an official language (Melitz & Toubal, 2014, use finer measures). */
export function commonLanguage(a: string, b: string): 0 | 1 {
  const la = cultureOf(a)?.lang ?? [];
  const lb = cultureOf(b)?.lang ?? [];
  return la.some((l) => lb.includes(l)) ? 1 : 0;
}

/**
 * The gravity term for the pair, relative to a partner with no cultural distance and no shared language:
 * exp(δ·CD + λ·Lang). δ and λ are teaching parameters the learner sets.
 */
export function cultureFactor(cd: number, lang: 0 | 1, delta: number, lambda: number): number {
  return Math.exp(delta * cd + lambda * lang);
}

/**
 * How much farther away (as a multiple of geographic distance) the partner would have to be
 * for distance alone to cut the flow as much as the cultural term does: k with k^(−γ) = exp(δ·CD).
 */
export function distanceEquivalent(cd: number, delta: number, gamma: number): number {
  if (gamma <= 0) return 1;
  return Math.exp((-delta * cd) / gamma);
}

/** Rank partners of `home` by cultural distance under the chosen dimensions. */
export function ranking(home: string, dims: DimId[]): Array<{ id: string; cd: number }> {
  return CULTURE.filter((c) => c.id !== home)
    .map((c) => ({ id: c.id, cd: kogutSingh(home, c.id, dims).cd }))
    .sort((x, y) => x.cd - y.cd);
}

/** Spearman rank correlation between two orderings of the same ids: how much the ranking moved. */
export function rankShift(a: Array<{ id: string }>, b: Array<{ id: string }>): number {
  const n = a.length;
  if (n < 2) return 1;
  const pos = new Map(b.map((x, i) => [x.id, i]));
  const d2 = a.reduce((s, x, i) => s + (i - (pos.get(x.id) ?? i)) ** 2, 0);
  return 1 - (6 * d2) / (n * (n * n - 1));
}
