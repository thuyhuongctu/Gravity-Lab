import { useMemo, useState } from "react";
import { countryName, kmFromHanoi } from "@/sim/gravity-lab";
import {
  ALL_SIX,
  CULTURE,
  DIMS,
  ORIGINAL_FOUR,
  commonLanguage,
  cultureFactor,
  cultureOf,
  kogutSingh,
  rankShift,
  ranking,
  score,
  type DimId,
} from "@/sim/culture";
import { fmt, fmtInt, tr } from "@/lib/prefs";
import { usePrefs } from "@/lib/use-prefs";

const HOME = "VNM";

export function useCultureState() {
  const [dims, setDims] = useState<DimId[]>(ORIGINAL_FOUR);
  const [partner, setPartner] = useState("JPN");
  const [delta, setDelta] = useState(-0.2);
  const [lambda, setLambda] = useState(0.4);
  const toggle = (d: DimId) =>
    setDims((cur) =>
      cur.includes(d)
        ? cur.filter((x) => x !== d)
        : ALL_SIX.filter((x) => x === d || cur.includes(x)),
    );
  return {
    dims,
    setDims,
    toggle,
    partner,
    setPartner,
    delta,
    setDelta,
    lambda,
    setLambda,
  };
}

export type CultureState = ReturnType<typeof useCultureState>;

function dimName(d: DimId): string {
  const x = DIMS.find((y) => y.id === d)!;
  return tr(x.vi, x.en);
}

function nameOf(id: string): string {
  return id === HOME ? tr("Việt Nam", "Vietnam") : countryName(id);
}

export function CultureStage({ c }: { c: CultureState }) {
  usePrefs();
  const rank = useMemo(() => ranking(HOME, c.dims), [c.dims]);
  const base = useMemo(() => ranking(HOME, ORIGINAL_FOUR), []);
  const rho = rankShift(base, rank);
  const max = Math.max(1, ...rank.map((r) => r.cd));
  const basePos = new Map(base.map((r, i) => [r.id, i]));
  const pair = kogutSingh(HOME, c.partner, c.dims);
  const lang = commonLanguage(HOME, c.partner);
  const factor = cultureFactor(pair.cd, lang, c.delta, c.lambda);
  const vn = cultureOf(HOME)!;
  const pc = cultureOf(c.partner)!;
  const none = c.dims.length === 0;

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div>
        <p className="kicker text-amber-2">
          {tr(
            "Khoảng cách văn hóa · Hofstede và Kogut–Singh",
            "Cultural distance · Hofstede and Kogut–Singh",
          )}
        </p>
        <h3 className="mt-1 font-serif text-xl text-paper">
          {tr(
            "Đổi các chiều văn hóa, khoảng cách đổi theo, và lực hút của mô hình cũng đổi",
            "Change the cultural dimensions and the distance changes, and so does the pull of the model",
          )}
        </h3>
        <p className="mt-2 text-sm text-mist">
          {tr(
            "Tử số là quy mô (GDP), mẫu số là khoảng cách. Khoảng cách không chỉ là km: Kogut và Singh (1988) gộp chênh lệch điểm Hofstede của hai nước thành một chỉ số, CDᵢⱼ = (1/n)·Σₖ (Iₖᵢ − Iₖⱼ)² / Vₖ, với Vₖ là phương sai của chiều k trong mẫu. Chỉ số này vào phương trình trọng lực như một khoảng cách nữa: ln Tᵢⱼ = … − γ ln Dᵢⱼ + δ·CDᵢⱼ + λ·Ngôn ngữ chungᵢⱼ.",
            "Size (GDP) is in the numerator and distance in the denominator. Distance is not only kilometres: Kogut and Singh (1988) fold the gaps in two countries' Hofstede scores into one index, CDᵢⱼ = (1/n)·Σₖ (Iₖᵢ − Iₖⱼ)² / Vₖ, where Vₖ is the variance of dimension k in the sample. The index enters the gravity equation as one more distance: ln Tᵢⱼ = … − γ ln Dᵢⱼ + δ·CDᵢⱼ + λ·CommonLanguageᵢⱼ.",
          )}
        </p>
      </div>

      {none ? (
        <p className="text-sm text-clay">
          {tr(
            "Chọn ít nhất một chiều văn hóa ở bảng bên.",
            "Choose at least one cultural dimension in the side panel.",
          )}
        </p>
      ) : (
        <>
          <div className="noir-card rounded-[22px] px-4 py-3.5">
            <p className="text-xs text-mist">
              {tr(
                `Khoảng cách văn hóa tới Việt Nam, ${c.dims.length} chiều. Mũi tên: thứ hạng đổi so với bốn chiều gốc (1980).`,
                `Cultural distance from Vietnam over ${c.dims.length} dimensions. Arrows: rank change against the four original dimensions (1980).`,
              )}
            </p>
            <ul
              className="mt-3 flex flex-col gap-1.5"
              aria-label={tr("Xếp hạng khoảng cách văn hóa", "Cultural distance ranking")}
            >
              {rank.map((r, i) => {
                const moved = (basePos.get(r.id) ?? i) - i;
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => c.setPartner(r.id)}
                      aria-pressed={c.partner === r.id}
                      className={
                        "grid w-full grid-cols-[8.5rem_1fr_3.2rem_2rem] items-center gap-2 rounded-lg px-1 text-left text-sm " +
                        (c.partner === r.id ? "text-paper" : "text-mist")
                      }
                    >
                      <span className="truncate">{nameOf(r.id)}</span>
                      <span className="noir-track relative h-2.5 rounded-full">
                        <span
                          className={
                            "absolute inset-y-0 left-0 rounded-full " +
                            (c.partner === r.id ? "bg-clay" : "bg-teal-2")
                          }
                          style={{ width: `${(r.cd / max) * 100}%` }}
                        />
                      </span>
                      <span className="text-right tabular-nums">{fmt(r.cd, 2)}</span>
                      <span
                        className="text-right text-xs tabular-nums"
                        aria-label={tr("thứ hạng đổi", "rank change")}
                      >
                        {moved > 0 ? `▲${moved}` : moved < 0 ? `▼${-moved}` : "·"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs text-mist">
              {tr(
                `Tương quan hạng Spearman với bốn chiều gốc: ${fmt(rho, 2)}. Càng xa 1, cách chọn chiều càng quyết định ai «gần» Việt Nam.`,
                `Spearman rank correlation with the four original dimensions: ${fmt(rho, 2)}. The farther from 1, the more the choice of dimensions decides who is «close» to Vietnam.`,
              )}
            </p>
          </div>

          <div className="noir-card rounded-[22px] px-3 py-3.5 sm:px-4">
            <p className="text-xs text-mist">
              {tr(
                `Tính tay: Việt Nam và ${nameOf(c.partner)}`,
                `By hand: Vietnam and ${nameOf(c.partner)}`,
              )}
            </p>
            <table className="mt-2 w-full text-xs tabular-nums sm:text-sm">
              <thead className="text-xs text-mist">
                <tr>
                  <th className="py-1 text-left font-medium">{tr("Chiều", "Dimension")}</th>
                  <th className="ps-2 text-right font-medium whitespace-nowrap">VN</th>
                  <th className="ps-2 text-right font-medium whitespace-nowrap">{c.partner}</th>
                  <th className="ps-2 text-right font-medium whitespace-nowrap">
                    {tr("Chênh", "Gap")}
                  </th>
                  <th className="ps-2 text-right font-medium whitespace-nowrap">Vₖ</th>
                  <th className="ps-2 text-right font-medium whitespace-nowrap">
                    <span className="hidden sm:inline">{tr("Chênh²/Vₖ", "Gap²/Vₖ")}</span>
                    <span className="sm:hidden">²/Vₖ</span>
                  </th>
                </tr>
              </thead>
              <tbody className="text-paper">
                {pair.terms.map((t) => (
                  <tr key={t.dim}>
                    <td className="py-1 pe-1 leading-snug">{dimName(t.dim)}</td>
                    <td className="ps-2 text-right whitespace-nowrap">{score(vn, t.dim)}</td>
                    <td className="ps-2 text-right whitespace-nowrap">{score(pc, t.dim)}</td>
                    <td className="ps-2 text-right whitespace-nowrap">{t.gap}</td>
                    <td className="ps-2 text-right whitespace-nowrap">{fmt(t.v, 1)}</td>
                    <td className="ps-2 text-right whitespace-nowrap">{fmt(t.term, 3)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="text-paper">
                  <td colSpan={5} className="pt-2 text-right text-xs text-mist">
                    {tr(
                      `Trung bình trên ${c.dims.length} chiều = CD`,
                      `Mean over ${c.dims.length} dimensions = CD`,
                    )}
                  </td>
                  <td className="pt-2 text-right font-medium">{fmt(pair.cd, 3)}</td>
                </tr>
              </tfoot>
            </table>
            {c.dims.length < 6 ? (
              <p className="mt-2 text-xs text-mist">
                {tr(
                  `Đang tính trên ${c.dims.length} chiều. Kogut và Singh (1988) dùng bốn chiều gốc; Hofstede có sáu chiều: bật thêm «Định hướng dài hạn» và «Thỏa mãn – kiềm chế» ở khung chọn chiều.`,
                  `Computed on ${c.dims.length} dimensions. Kogut and Singh (1988) used the original four; Hofstede has six: add «Long-term orientation» and «Indulgence» in the dimension picker.`,
                )}
              </p>
            ) : null}
          </div>

          <TwoDistances rank={rank} partner={c.partner} onPick={c.setPartner} />

          <div className="grid gap-3">
            <div className="noir-card rounded-[22px] px-4 py-3.5">
              <p className="text-xs text-mist">
                {tr(
                  "Hệ số văn hóa và ngôn ngữ nhân vào dòng chảy",
                  "Culture and language multiply the flow by",
                )}
              </p>
              <p
                className={
                  "mt-1 font-serif text-3xl " +
                  (factor >= 1 ? "glow-teal text-teal-2" : "glow-clay text-clay")
                }
              >
                ×{fmt(factor, 2)}
              </p>
              <p className="mt-1 text-sm text-mist">
                {tr(
                  `exp(${fmt(c.delta, 2)} × ${fmt(pair.cd, 2)}${lang ? ` + ${fmt(c.lambda, 2)}` : ""}), so với một đối tác không cách biệt văn hóa và không chung ngôn ngữ. ${lang ? "Có chung ngôn ngữ chính thức." : "Không chung ngôn ngữ chính thức."}`,
                  `exp(${fmt(c.delta, 2)} × ${fmt(pair.cd, 2)}${lang ? ` + ${fmt(c.lambda, 2)}` : ""}), against a partner with no cultural gap and no shared language. ${lang ? "They share an official language." : "No shared official language."}`,
                )}
              </p>
            </div>
          </div>
        </>
      )}

      <details className="noir-card rounded-[22px] px-4 py-3.5 text-sm text-mist">
        <summary className="min-h-11 cursor-pointer font-medium text-paper">
          {tr("Hướng dẫn tự tính trong Excel hoặc Stata", "Compute it yourself in Excel or Stata")}
        </summary>
        <ol className="mt-2 flex list-decimal flex-col gap-1.5 ps-5">
          <li>
            {tr(
              "Lấy điểm sáu chiều của các nước trong mẫu (Hofstede và cộng sự, 2010). Ghi rõ phiên bản dữ liệu.",
              "Collect the six dimension scores for every country in your sample (Hofstede et al., 2010). Record the data version.",
            )}
          </li>
          <li>
            {tr(
              "Tính phương sai Vₖ của từng chiều trên cả mẫu, không chỉ trên cặp đang xét. Excel: =VAR.S(cột).",
              "Compute the variance Vₖ of each dimension over the whole sample, not only the pair. Excel: =VAR.S(column).",
            )}
          </li>
          <li>
            {tr(
              "Với mỗi đối tác j: (Iₖⱼ − Iₖ,VN)² / Vₖ cho từng chiều, rồi lấy trung bình. Stata: egen sd_k = sd(k); gen t_k = ((k − k_vn)/sd_k)^2; egen cd = rowmean(t_*).",
              "For each partner j: (Iₖⱼ − Iₖ,VN)² / Vₖ for each dimension, then take the mean. Stata: egen sd_k = sd(k); gen t_k = ((k − k_vn)/sd_k)^2; egen cd = rowmean(t_*).",
            )}
          </li>
          <li>
            {tr(
              "Đưa CD vào hồi quy cùng ln khoảng cách. Vì CD không đổi theo thời gian, hiệu ứng cố định cặp nước sẽ hấp thụ nó: hãy ước lượng ở bước hai hoặc dùng hiệu ứng cố định nước xuất khẩu–năm và nhập khẩu–năm (Yotov và cộng sự, 2016).",
              "Add CD to the regression next to log distance. CD does not vary over time, so pair fixed effects absorb it: estimate it in a second step, or use exporter-year and importer-year fixed effects (Yotov et al., 2016).",
            )}
          </li>
          <li>
            {tr(
              "Kiểm độ vững: bốn chiều so với sáu chiều, khoảng cách Euclid thay cho Kogut–Singh, và đọc phê bình của Shenkar (2001) về giả định đối xứng và ổn định của chỉ số.",
              "Check robustness: four versus six dimensions, Euclidean distance instead of Kogut–Singh, and read Shenkar's (2001) critique of the index's symmetry and stability assumptions.",
            )}
          </li>
        </ol>
      </details>
    </div>
  );
}

/** Geographic and cultural distance on two separate axes: they are different dimensions, not one in disguise. */
function TwoDistances({
  rank,
  partner,
  onPick,
}: {
  rank: Array<{ id: string; cd: number }>;
  partner: string;
  onPick: (id: string) => void;
}) {
  const W = 600;
  const H = 300;
  const L = 48;
  const R = 40;
  const T = 16;
  const B = 40;
  const pts = rank.map((r) => ({ ...r, km: kmFromHanoi(r.id) }));
  const maxKm = Math.ceil(Math.max(...pts.map((p) => p.km)) / 2000) * 2000;
  const maxCd = Math.max(1, Math.ceil(Math.max(...pts.map((p) => p.cd))));
  const x = (km: number) => L + (km / maxKm) * (W - L - R);
  const y = (cd: number) => H - B - (cd / maxCd) * (H - T - B);
  const xTicks = Array.from({ length: maxKm / 2000 + 1 }, (_, i) => i * 2000);
  const yTicks = Array.from({ length: maxCd + 1 }, (_, i) => i);
  const sel = pts.find((p) => p.id === partner);
  // Place each label right, left, above or below its dot, whichever overlaps nothing; else leave it to the tooltip.
  const boxes: Array<[number, number, number, number]> = pts.map((p) => [
    x(p.km) - 6,
    y(p.cd) - 6,
    x(p.km) + 6,
    y(p.cd) + 6,
  ]);
  const hit = (b: [number, number, number, number]) =>
    b[3] > H - B - 2 ||
    b[2] > W - 2 ||
    b[0] < L + 2 ||
    boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  const labels = new Map<string, { x: number; y: number; anchor: "start" | "end" | "middle" }>();
  const order = [...pts].sort((a, b) =>
    a.id === partner ? -1 : b.id === partner ? 1 : b.cd - a.cd,
  );
  for (const p of order) {
    const cx = x(p.km);
    const cy = y(p.cd);
    const w = 26;
    const tries: Array<{
      x: number;
      y: number;
      anchor: "start" | "end" | "middle";
      b: [number, number, number, number];
    }> = [
      { x: cx + 9, y: cy + 4, anchor: "start", b: [cx + 8, cy - 6, cx + 9 + w, cy + 6] },
      { x: cx - 9, y: cy + 4, anchor: "end", b: [cx - 9 - w, cy - 6, cx - 8, cy + 6] },
      { x: cx, y: cy - 10, anchor: "middle", b: [cx - w / 2, cy - 20, cx + w / 2, cy - 8] },
      { x: cx, y: cy + 18, anchor: "middle", b: [cx - w / 2, cy + 8, cx + w / 2, cy + 20] },
    ];
    const ok = tries.find((t) => !hit(t.b));
    if (ok) {
      labels.set(p.id, { x: ok.x, y: ok.y, anchor: ok.anchor });
      boxes.push(ok.b);
    }
  }
  return (
    <div className="noir-card rounded-[22px] px-4 py-3.5">
      <p className="text-xs text-mist">
        {tr(
          "Hai khoảng cách, hai trục: km tới Hà Nội (ngang) và chỉ số văn hóa Kogut–Singh (dọc). Chấm nào cũng chọn được.",
          "Two distances, two axes: km to Hanoi (across) and the Kogut–Singh cultural index (up). Every dot can be picked.",
        )}
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-2 w-full"
        role="img"
        aria-label={tr(
          "Biểu đồ khoảng cách địa lý và khoảng cách văn hóa của các đối tác",
          "Chart of partners' geographic and cultural distance",
        )}
      >
        {yTicks.map((t) => (
          <g key={`y${t}`} className="text-mist">
            <line
              x1={L}
              x2={W - R}
              y1={y(t)}
              y2={y(t)}
              stroke="currentColor"
              strokeOpacity={0.15}
            />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill="currentColor">
              {fmt(t, 0)}
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <text
            key={`x${t}`}
            x={x(t)}
            y={H - B + 16}
            textAnchor="middle"
            fontSize={11}
            className="text-mist"
            fill="currentColor"
          >
            {fmtInt(t)}
          </text>
        ))}
        <text
          x={(L + W - R) / 2}
          y={H - 6}
          textAnchor="middle"
          fontSize={11}
          className="text-mist"
          fill="currentColor"
        >
          {tr("Khoảng cách địa lý (km)", "Geographic distance (km)")}
        </text>
        <text
          x={12}
          y={(T + H - B) / 2}
          textAnchor="middle"
          fontSize={11}
          className="text-mist"
          fill="currentColor"
          transform={`rotate(-90 12 ${(T + H - B) / 2})`}
        >
          {tr("Khoảng cách văn hóa", "Cultural distance")}
        </text>
        {pts.map((p) => {
          const on = p.id === partner;
          return (
            <g
              key={p.id}
              className={on ? "text-clay" : "text-teal-2"}
              onClick={() => onPick(p.id)}
              style={{ cursor: "pointer" }}
            >
              <circle cx={x(p.km)} cy={y(p.cd)} r={on ? 7 : 5} fill="currentColor" />
              <title>{`${nameOf(p.id)} · ${fmtInt(p.km)} km · CD ${fmt(p.cd, 2)}`}</title>
              {labels.has(p.id) ? (
                <text
                  x={labels.get(p.id)!.x}
                  y={labels.get(p.id)!.y}
                  textAnchor={labels.get(p.id)!.anchor}
                  fontSize={11}
                  fill="currentColor"
                >
                  {p.id}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      {sel ? (
        <p className="mt-2 text-sm text-mist">
          {tr(
            `${nameOf(sel.id)}: ${fmtInt(sel.km)} km, chỉ số văn hóa ${fmt(sel.cd, 2)}. Nhật Bản gần Việt Nam hơn Hoa Kỳ gần bốn lần về km, nhưng với bốn chiều gốc hay đủ sáu chiều lại xa hơn Hoa Kỳ về văn hóa; Xin-ga-po và Hồng Kông gần cả hai mặt. Vì hai trục không trùng nhau, mô hình cần cả hai biến, và cũng vì thế không quy được văn hóa ra km.`,
            `${nameOf(sel.id)}: ${fmtInt(sel.km)} km, cultural index ${fmt(sel.cd, 2)}. Japan is nearly four times closer to Vietnam than the United States in km, yet on the four original or all six dimensions it is culturally farther; Singapore and Hong Kong are close on both. Because the two axes do not line up, the model needs both variables, which is also why culture cannot be converted into kilometres.`,
          )}
        </p>
      ) : null}
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex justify-between text-sm">
        <span>{label}</span>
        <span className="tabular-nums font-medium">{fmt(value, 2)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        aria-valuetext={fmt(value, 2)}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function CultureDock({ c }: { c: CultureState }) {
  usePrefs();
  return (
    <div className="flex flex-col gap-3">
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-sm font-medium">
          {tr("Các chiều văn hóa đưa vào", "Dimensions to include")}
        </legend>
        {DIMS.map((d) => (
          <label key={d.id} className="flex min-h-11 items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={c.dims.includes(d.id)}
              onChange={() => c.toggle(d.id)}
            />
            <span>
              {tr(d.vi, d.en)}
              <span className="block text-xs text-muted">{tr(d.hint[0], d.hint[1])}</span>
            </span>
          </label>
        ))}
        <div className="mt-1 flex flex-wrap gap-2">
          <button
            type="button"
            className="noir-raise min-h-10 rounded-full px-3.5 text-sm"
            onClick={() => c.setDims(ORIGINAL_FOUR)}
          >
            {tr("Bốn chiều gốc", "Original four")}
          </button>
          <button
            type="button"
            className="noir-raise min-h-10 rounded-full px-3.5 text-sm"
            onClick={() => c.setDims(ALL_SIX)}
          >
            {tr("Đủ sáu chiều", "All six")}
          </button>
        </div>
      </fieldset>
      <label className="block text-sm">
        <span className="mb-1 block font-medium">{tr("Đối tác", "Partner")}</span>
        <select
          className="noir-track min-h-11 w-full rounded-full px-4 text-ink"
          value={c.partner}
          aria-label={tr("Đối tác", "Partner")}
          onChange={(e) => c.setPartner(e.target.value)}
        >
          {CULTURE.filter((x) => x.id !== HOME).map((x) => (
            <option key={x.id} value={x.id}>
              {nameOf(x.id)}
            </option>
          ))}
        </select>
      </label>
      <Slider
        label={tr("δ: hệ số khoảng cách văn hóa", "δ: cultural distance coefficient")}
        value={c.delta}
        min={-0.6}
        max={0.2}
        step={0.05}
        onChange={c.setDelta}
      />
      <Slider
        label={tr("λ: hệ số chung ngôn ngữ", "λ: common language coefficient")}
        value={c.lambda}
        min={0}
        max={1}
        step={0.05}
        onChange={c.setLambda}
      />
      <p className="text-xs text-muted">
        {tr(
          "δ và λ là tham số giảng dạy để thử, không phải ước lượng cho Việt Nam. Trong Phan và Do (2019), khoảng cách văn hóa không có ý nghĩa thống kê với FDI; Guiso và cộng sự (2009) và Melitz và Toubal (2014) tìm thấy tác động rõ với thương mại. Điểm Hofstede lấy từ bảng dữ liệu sáu chiều trên geerthofstede.com (bản 2015, dữ liệu của Hofstede và cộng sự, 2010); nhà nghiên cứu được dùng không cần xin phép.",
          "δ and λ are teaching parameters to experiment with, not estimates for Vietnam. In Phan and Do (2019) cultural distance is not significant for FDI; Guiso et al. (2009) and Melitz and Toubal (2014) find clear effects on trade. Hofstede scores from the six-dimension data matrix on geerthofstede.com (2015 version, the data of Hofstede et al., 2010); researchers may use them without asking permission.",
        )}
      </p>
    </div>
  );
}
