import { useMemo, useState } from "react";
import { countryName } from "@/sim/gravity-lab";
import {
  DEFAULT_WEIGHTS,
  DIM_KEYS,
  correlation,
  pairDistances,
  partnersOf,
  rankByResistance,
  spread,
  type DimKey,
  type Weights,
} from "@/sim/distances";
import { DATA_YEAR, DIST_ISO } from "@/sim/distances-data";
import { fmt, fmtInt, tr } from "@/lib/prefs";
import { usePrefs } from "@/lib/use-prefs";

const DIM_LABEL: Record<DimKey, [string, string]> = {
  geo: ["Địa lý", "Geographic"],
  cult: ["Văn hóa", "Cultural"],
  inst: ["Thể chế", "Institutional"],
  econ: ["Kinh tế", "Economic"],
  lang: ["Ngôn ngữ", "Linguistic"],
};

const DIM_SHORT: Record<DimKey, [string, string]> = {
  geo: ["ĐL", "Geo"],
  cult: ["VH", "Cult"],
  inst: ["TC", "Inst"],
  econ: ["KT", "Econ"],
  lang: ["NN", "Lang"],
};

const DIM_UNIT: Record<DimKey, [string, string]> = {
  geo: [
    "km giữa hai thủ đô; vào mô hình dưới dạng ln km",
    "km between capitals; enters the model as ln km",
  ],
  cult: ["Kogut–Singh, bốn chiều Hofstede", "Kogut–Singh, four Hofstede dimensions"],
  inst: [
    `Kogut–Singh, sáu chỉ số WGI ${DATA_YEAR}`,
    `Kogut–Singh, six WGI indicators ${DATA_YEAR}`,
  ],
  econ: [
    `|ln GDP/người (PPP) i − ln GDP/người j|, ${DATA_YEAR}`,
    `|ln GDP per capita (PPP) i − ln GDP per capita j|, ${DATA_YEAR}`,
  ],
  lang: [
    "1 − CSL: xác suất hai người bất kỳ không có ngôn ngữ nói chung",
    "1 − CSL: probability that two random people share no spoken language",
  ],
};

function dimName(k: DimKey): string {
  return tr(DIM_LABEL[k][0], DIM_LABEL[k][1]);
}

function nameOf(id: string): string {
  return id === "VNM" ? tr("Việt Nam", "Vietnam") : countryName(id);
}

export function useMultiDistState() {
  const [home, setHome] = useState("VNM");
  const [on, setOn] = useState<DimKey[]>(["geo", "cult", "inst", "lang"]);
  const [w, setW] = useState<Weights>(DEFAULT_WEIGHTS);
  const [x, setX] = useState<DimKey>("inst");
  const [y, setY] = useState<DimKey>("econ");
  const [pick, setPick] = useState("JPN");
  const toggle = (k: DimKey) =>
    setOn((cur) =>
      cur.includes(k)
        ? cur.filter((d) => d !== k)
        : DIM_KEYS.filter((d) => d === k || cur.includes(d)),
    );
  const setWeight = (k: DimKey, v: number) => setW((cur) => ({ ...cur, [k]: v }));
  const chooseHome = (h: string) => {
    setHome(h);
    if (h === pick) setPick(DIST_ISO.find((c) => c !== h)!);
  };
  return {
    home,
    setHome: chooseHome,
    on,
    toggle,
    w,
    setWeight,
    setW,
    x,
    setX,
    y,
    setY,
    pick,
    setPick,
  };
}

export type MultiDistState = ReturnType<typeof useMultiDistState>;

function cell(k: DimKey, v: number): string {
  if (!Number.isFinite(v)) return "—";
  return k === "geo" ? fmtInt(v) : fmt(v, 2);
}

export function MultiDistStage({ m }: { m: MultiDistState }) {
  usePrefs();
  const rows = useMemo(() => partnersOf(m.home), [m.home]);
  const { ranked, missing } = useMemo(
    () => rankByResistance(m.home, m.on, m.w),
    [m.home, m.on, m.w],
  );
  const geoRank = useMemo(
    () => rankByResistance(m.home, ["geo"], m.w).ranked.map((r) => r.id),
    [m.home, m.w],
  );
  const order = [...ranked.map((r) => r.id), ...missing];
  const flat = DIM_KEYS.filter((k) => spread(m.home, k) < 0.01);
  const corr = (a: DimKey, b: DimKey) =>
    flat.includes(a) || flat.includes(b) ? NaN : correlation(m.home, a, b);
  const ie = corr("inst", "econ");

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div>
        <p className="kicker text-amber-2">
          {tr(
            "Nhiều chiều khoảng cách · Ngôn ngữ, thể chế, kinh tế",
            "Many dimensions of distance · Language, institutions, economy",
          )}
        </p>
        <h3 className="mt-1 font-serif text-xl text-paper">
          {tr(
            "Tử số là quy mô, mẫu số có năm chiều khoảng cách",
            "Size in the numerator, five dimensions of distance in the denominator",
          )}
        </h3>
        <p className="mt-2 text-sm text-mist">
          {tr(
            "ln Tᵢⱼ = β₁ ln Yᵢ + β₂ ln Yⱼ − γ ln Dᵢⱼ − κ_VH·VHᵢⱼ − κ_TC·TCᵢⱼ − κ_KT·KTᵢⱼ − κ_NN·NNᵢⱼ + …  Mỗi chiều đo một loại chi phí khác: vận chuyển, hiểu nhau, luật lệ, mức thu nhập, giao tiếp. Bật, tắt từng chiều ở bảng bên để xem thứ hạng «lực hút» của các đối tác đổi thế nào.",
            "ln Tᵢⱼ = β₁ ln Yᵢ + β₂ ln Yⱼ − γ ln Dᵢⱼ − κ_C·CDᵢⱼ − κ_I·IDᵢⱼ − κ_E·EDᵢⱼ − κ_L·LDᵢⱼ + …  Each dimension measures a different cost: transport, mutual understanding, rules, income level, communication. Switch dimensions on and off in the side panel to see how the partners' «pull» ranking changes.",
          )}
        </p>
        <ul className="mt-2 flex flex-col gap-0.5 text-xs text-mist">
          {DIM_KEYS.map((k) => (
            <li key={k}>
              <span className="text-paper">{dimName(k)}</span>: {tr(DIM_UNIT[k][0], DIM_UNIT[k][1])}
            </li>
          ))}
        </ul>
      </div>

      <div className="noir-card overflow-x-auto rounded-[22px] px-4 py-3.5">
        <p className="text-xs text-mist">
          {tr(
            `Đối tác của ${nameOf(m.home)}, xếp từ lực hút mạnh nhất (cản trở tổng hợp nhỏ nhất) theo các chiều đang bật. Mũi tên: thứ hạng đổi so với chỉ xét km.`,
            `${nameOf(m.home)}'s partners, ranked from the strongest pull (least combined resistance) on the dimensions switched on. Arrows: rank change against km alone.`,
          )}
        </p>
        <table className="mt-2 w-full min-w-[34rem] text-sm tabular-nums">
          <thead className="text-xs text-mist">
            <tr>
              <th className="py-1 text-left font-medium">#</th>
              <th className="text-left font-medium">{tr("Đối tác", "Partner")}</th>
              {DIM_KEYS.map((k) => (
                <th
                  key={k}
                  className={"text-right font-medium " + (m.on.includes(k) ? "text-paper" : "")}
                >
                  {dimName(k)}
                </th>
              ))}
              <th className="text-right font-medium">±</th>
            </tr>
          </thead>
          <tbody>
            {order.map((id, i) => {
              const p = rows.find((r) => r.id === id)!;
              const miss = missing.includes(id);
              const moved = miss ? 0 : geoRank.indexOf(id) - i;
              return (
                <tr
                  key={id}
                  onClick={() => m.setPick(id)}
                  className={
                    "cursor-pointer " +
                    (m.pick === id ? "text-clay" : miss ? "text-mist" : "text-paper")
                  }
                >
                  <td className="py-0.5">{miss ? "—" : i + 1}</td>
                  <td>
                    {nameOf(id)}
                    {p.col === 1 ? <span className="ms-1 text-xs text-teal-2">●</span> : null}
                  </td>
                  {DIM_KEYS.map((k) => (
                    <td key={k} className={"text-right " + (m.on.includes(k) ? "" : "opacity-50")}>
                      {cell(k, p[k])}
                    </td>
                  ))}
                  <td className="text-right text-xs">
                    {miss ? "" : moved > 0 ? `▲${moved}` : moved < 0 ? `▼${-moved}` : "·"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-mist">
          {tr(
            "● chung ngôn ngữ chính thức. — không có số liệu (WDI không có Đài Loan); nước thiếu số liệu ở một chiều đang bật được để riêng, không xếp hạng.",
            "● shared official language. — no data (WDI does not cover Taiwan); a country missing a dimension that is switched on is set apart, not ranked.",
          )}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="noir-card overflow-x-auto rounded-[22px] px-4 py-3.5">
          <p className="text-xs text-mist">
            {tr(
              `Tương quan giữa các chiều, qua các đối tác của ${nameOf(m.home)}`,
              `Correlation between dimensions across ${nameOf(m.home)}'s partners`,
            )}
          </p>
          <table className="mt-2 w-full text-xs tabular-nums">
            <thead>
              <tr>
                <th />
                {DIM_KEYS.map((k) => (
                  <th key={k} className="px-1 text-right font-medium text-mist" title={dimName(k)}>
                    {tr(DIM_SHORT[k][0], DIM_SHORT[k][1])}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DIM_KEYS.map((a) => (
                <tr key={a}>
                  <th className="pe-1 text-left font-medium text-mist">
                    {dimName(a)}{" "}
                    <span className="opacity-70">({tr(DIM_SHORT[a][0], DIM_SHORT[a][1])})</span>
                  </th>
                  {DIM_KEYS.map((b) => {
                    const r = corr(a, b);
                    const hot = Number.isFinite(r) && a !== b && Math.abs(r) >= 0.7;
                    return (
                      <td
                        key={b}
                        className={
                          "px-1 py-0.5 text-right " +
                          (hot ? "font-semibold text-clay" : "text-paper")
                        }
                      >
                        {Number.isFinite(r) ? fmt(r, 2) : "·"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="noir-card rounded-[22px] px-4 py-3.5 text-sm text-mist">
          <p className="text-xs">{tr("Đọc ma trận", "Reading the matrix")}</p>
          <p className="mt-1">
            {Number.isFinite(ie) && Math.abs(ie) >= 0.7
              ? tr(
                  `Thể chế và kinh tế tương quan ${fmt(ie, 2)}: hai biến đi cùng nhau (đa cộng tuyến), nên hồi quy khó tách tác động riêng của từng biến. Đó có thể là một lý do hệ số khoảng cách thể chế trong Phan và Do (2019, Bảng 6) giảm từ 0,13 (có ý nghĩa) xuống 0,07 (không có ý nghĩa) khi thêm khoảng cách kinh tế.`,
                  `Institutions and economy correlate at ${fmt(ie, 2)}: the two move together (multicollinearity), so a regression struggles to separate their effects. That may be one reason the institutional distance coefficient in Phan and Do (2019, Table 6) falls from a significant 0.13 to an insignificant 0.07 once economic distance is added.`,
                )
              : tr(
                  "Tương quan thấp nghĩa là các chiều đo những thứ khác nhau, nên mô hình cần nhiều chiều; tương quan từ 0,7 trở lên (tô đỏ) báo nguy cơ đa cộng tuyến.",
                  "Low correlations mean the dimensions measure different things, so the model needs several; correlations of 0.7 or more (in red) warn of multicollinearity.",
                )}
          </p>
          {flat.length ? (
            <p className="mt-2">
              {tr(
                `${flat.map(dimName).join(", ")} gần như không đổi giữa các đối tác của ${nameOf(m.home)} (dấu ·): trong mẫu chỉ có ${nameOf(m.home)}, không thể ước lượng tác động của chiều này. Đổi nước gốc sang Hoa Kỳ để thấy ngôn ngữ phân biệt rõ.`,
                `${flat.map(dimName).join(", ")} hardly varies across ${nameOf(m.home)}'s partners (marked ·): in a sample of ${nameOf(m.home)} alone, its effect cannot be estimated. Switch the home country to the United States to see language vary clearly.`,
              )}
            </p>
          ) : null}
        </div>
      </div>

      <Scatter m={m} />
    </div>
  );
}

function Scatter({ m }: { m: MultiDistState }) {
  const W = 600;
  const H = 280;
  const L = 48;
  const R = 40;
  const T = 14;
  const B = 40;
  const val = (id: string, k: DimKey) => pairDistances(m.home, id)[k];
  const pts = partnersOf(m.home)
    .map((p) => ({ id: p.id, x: p[m.x], y: p[m.y] }))
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  const ext = (k: "x" | "y") => {
    const vs = pts.map((p) => p[k]);
    const lo = Math.min(0, ...vs);
    const hi = Math.max(...vs, lo + 1e-6);
    return [lo, hi + (hi - lo) * 0.05] as const;
  };
  const [x0, x1] = ext("x");
  const [y0, y1] = ext("y");
  const sx = (v: number) => L + ((v - x0) / (x1 - x0)) * (W - L - R);
  const sy = (v: number) => H - B - ((v - y0) / (y1 - y0)) * (H - T - B);
  const sel = pts.find((p) => p.id === m.pick);
  return (
    <div className="noir-card rounded-[22px] px-4 py-3.5">
      <p className="text-xs text-mist">
        {tr(
          `${dimName(m.x)} (ngang) và ${dimName(m.y)} (dọc). Đổi trục ở bảng bên; chạm một chấm để chọn đối tác.`,
          `${dimName(m.x)} (across) and ${dimName(m.y)} (up). Change the axes in the side panel; tap a dot to pick a partner.`,
        )}
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-2 w-full"
        role="img"
        aria-label={`${dimName(m.x)} × ${dimName(m.y)}`}
      >
        <line
          x1={L}
          x2={W - R}
          y1={H - B}
          y2={H - B}
          stroke="currentColor"
          className="text-mist"
          strokeOpacity={0.4}
        />
        <line
          x1={L}
          x2={L}
          y1={T}
          y2={H - B}
          stroke="currentColor"
          className="text-mist"
          strokeOpacity={0.4}
        />
        <text
          x={(L + W - R) / 2}
          y={H - 8}
          textAnchor="middle"
          fontSize={11}
          className="text-mist"
          fill="currentColor"
        >
          {dimName(m.x)}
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
          {dimName(m.y)}
        </text>
        {[x0, x1].map((v, i) => (
          <text
            key={`x${i}`}
            x={sx(v)}
            y={H - B + 14}
            textAnchor="middle"
            fontSize={10}
            className="text-mist"
            fill="currentColor"
          >
            {m.x === "geo" ? fmtInt(v) : fmt(v, 1)}
          </text>
        ))}
        {[y0, y1].map((v, i) => (
          <text
            key={`y${i}`}
            x={L - 6}
            y={sy(v) + 4}
            textAnchor="end"
            fontSize={10}
            className="text-mist"
            fill="currentColor"
          >
            {m.y === "geo" ? fmtInt(v) : fmt(v, 1)}
          </text>
        ))}
        {pts.map((p) => {
          const on = p.id === m.pick;
          return (
            <g
              key={p.id}
              className={on ? "text-clay" : "text-teal-2"}
              onClick={() => m.setPick(p.id)}
              style={{ cursor: "pointer" }}
            >
              <title>{`${nameOf(p.id)} · ${cell(m.x, val(p.id, m.x))} · ${cell(m.y, val(p.id, m.y))}`}</title>
              <circle cx={sx(p.x)} cy={sy(p.y)} r={on ? 7 : 5} fill="currentColor" />
              <text x={sx(p.x) + 8} y={sy(p.y) - 6} fontSize={10} fill="currentColor">
                {p.id}
              </text>
            </g>
          );
        })}
      </svg>
      {sel ? (
        <p className="mt-1 text-sm text-mist">
          {nameOf(sel.id)}: {dimName(m.x)} {cell(m.x, sel.x)}, {dimName(m.y)} {cell(m.y, sel.y)}.
        </p>
      ) : null}
    </div>
  );
}

function Slider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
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
        min={-1}
        max={1.5}
        step={0.05}
        value={value}
        aria-label={label}
        aria-valuetext={fmt(value, 2)}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function MultiDistDock({ m }: { m: MultiDistState }) {
  usePrefs();
  return (
    <div className="flex flex-col gap-3">
      <label className="block text-sm">
        <span className="mb-1 block font-medium">{tr("Nước gốc", "Home country")}</span>
        <select
          className="noir-track min-h-11 w-full rounded-full px-4 text-ink"
          value={m.home}
          aria-label={tr("Nước gốc", "Home country")}
          onChange={(e) => m.setHome(e.target.value)}
        >
          {DIST_ISO.map((c) => (
            <option key={c} value={c}>
              {nameOf(c)}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-sm font-medium">
          {tr("Chiều khoảng cách đưa vào", "Dimensions to include")}
        </legend>
        {DIM_KEYS.map((k) => (
          <label key={k} className="flex min-h-10 items-center gap-2 text-sm">
            <input type="checkbox" checked={m.on.includes(k)} onChange={() => m.toggle(k)} />
            {dimName(k)}
          </label>
        ))}
      </fieldset>
      {DIM_KEYS.filter((k) => m.on.includes(k)).map((k) => (
        <Slider
          key={k}
          label={
            k === "geo"
              ? tr("γ: hệ số ln km", "γ: coefficient on ln km")
              : tr(`κ ${dimName(k).toLowerCase()}`, `κ ${dimName(k).toLowerCase()}`)
          }
          value={m.w[k]}
          onChange={(v) => m.setWeight(k, v)}
        />
      ))}
      <button
        type="button"
        className="noir-raise min-h-10 self-start rounded-full px-3.5 text-sm"
        onClick={() => m.setW(DEFAULT_WEIGHTS)}
      >
        {tr("Hệ số mặc định", "Default coefficients")}
      </button>
      <div className="grid grid-cols-2 gap-2">
        {(["x", "y"] as const).map((ax) => (
          <label key={ax} className="block text-sm">
            <span className="mb-1 block font-medium">
              {ax === "x" ? tr("Trục ngang", "X axis") : tr("Trục dọc", "Y axis")}
            </span>
            <select
              className="noir-track min-h-11 w-full rounded-full px-3 text-ink"
              value={ax === "x" ? m.x : m.y}
              aria-label={ax === "x" ? tr("Trục ngang", "X axis") : tr("Trục dọc", "Y axis")}
              onChange={(e) => (ax === "x" ? m.setX : m.setY)(e.target.value as DimKey)}
            >
              {DIM_KEYS.map((k) => (
                <option key={k} value={k}>
                  {dimName(k)}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <p className="text-xs text-muted">
        {tr(
          `Hệ số γ, κ là tham số giảng dạy để thử, không phải ước lượng. Dấu của khoảng cách kinh tế tùy lý thuyết: thương mại theo Linder (1961) giảm khi thu nhập chênh lệch (κ dương); FDI theo chiều dọc lại tìm nơi chi phí khác biệt, và Phan và Do (2019, Bảng 6, mô hình 5) ước lượng hệ số dương 0,33 cho FDI vào Việt Nam (κ âm). Số liệu: World Bank WDI và WGI ${DATA_YEAR}; CEPII Language (Melitz & Toubal, 2014), giấy phép Etalab 2.0; Hofstede (bảng dữ liệu 2015).`,
          `γ and κ are teaching parameters to experiment with, not estimates. The sign of economic distance depends on the theory: trade à la Linder (1961) falls as incomes diverge (positive κ); vertical FDI seeks cost differences, and Phan and Do (2019, Table 6, model 5) estimate a positive 0.33 for FDI into Vietnam (negative κ). Data: World Bank WDI and WGI ${DATA_YEAR}; CEPII Language (Melitz & Toubal, 2014), Etalab 2.0 licence; Hofstede (2015 data matrix).`,
        )}
      </p>
    </div>
  );
}
