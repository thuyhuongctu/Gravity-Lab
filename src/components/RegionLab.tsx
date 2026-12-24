import { useMemo, useState } from "react";
import {
  NP,
  PROJECTS,
  PROVINCES,
  RIVER_Y,
  ROADS,
  TRUE_GAMMA,
  fitGravity,
  flowsCSV,
  observedFlows,
  projectEffect,
  regionDo,
  roadDistances,
  straightDistances,
  type ProjectId,
} from "@/sim/region";
import { fmt, fmtInt, tr } from "@/lib/prefs";
import { usePrefs } from "@/lib/use-prefs";

export function useRegionState() {
  const [project, setProject] = useState<ProjectId>("bridgeEast");
  const [gamma, setGamma] = useState(TRUE_GAMMA);
  const [theta, setTheta] = useState(5);
  const [noise, setNoise] = useState(0.3);
  const [seed, setSeed] = useState(1);
  return { project, setProject, gamma, setGamma, theta, setTheta, noise, setNoise, seed, setSeed };
}

export type RegionState = ReturnType<typeof useRegionState>;

function pct(x: number, digits = 1): string {
  const v = Math.abs(x) < 0.5 * Math.pow(10, -digits - 2) ? 0 : x;
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${fmt(Math.abs(v) * 100, digits)}%`;
}

function name(i: number): string {
  return tr(`Tỉnh ${PROVINCES[i]!.id}`, `Province ${PROVINCES[i]!.id}`);
}

function RegionMap({ project, welfare }: { project: ProjectId; welfare: number[] }) {
  const pr = PROJECTS.find((p) => p.id === project)!;
  const W = 340;
  const H = 270;
  const maxW = Math.max(...welfare.map(Math.abs), 1e-9);
  const P = PROVINCES;
  const changed = new Set([...pr.add, ...pr.upgrade].map((e) => `${e.a}-${e.b}`));
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      role="img"
      aria-label={tr("Bản đồ vùng mô phỏng", "Map of the simulated region")}
    >
      <path
        d={`M0 ${RIVER_Y - 4} C 90 ${RIVER_Y + 14}, 200 ${RIVER_Y - 16}, ${W} ${RIVER_Y + 4}`}
        stroke="currentColor"
        className="text-teal-2"
        strokeWidth={10}
        opacity={0.25}
        fill="none"
      />
      <text
        x={W - 6}
        y={RIVER_Y - 10}
        textAnchor="end"
        fontSize={10}
        fill="currentColor"
        className="text-mist"
      >
        {tr("sông", "river")}
      </text>
      {ROADS.filter((e) => !changed.has(`${e.a}-${e.b}`)).map((e, k) => (
        <line
          key={k}
          x1={P[e.a]!.x}
          y1={P[e.a]!.y}
          x2={P[e.b]!.x}
          y2={P[e.b]!.y}
          stroke="currentColor"
          className="text-mist"
          strokeWidth={2}
          opacity={0.6}
        />
      ))}
      {[...pr.add, ...pr.upgrade].map((e, k) => (
        <line
          key={`p${k}`}
          x1={P[e.a]!.x}
          y1={P[e.a]!.y}
          x2={P[e.b]!.x}
          y2={P[e.b]!.y}
          stroke="currentColor"
          className="text-amber-2"
          strokeWidth={4}
          strokeDasharray={pr.add.length ? "7 4" : undefined}
        />
      ))}
      {P.map((p, i) => {
        const w = welfare[i]!;
        const r = 7 + Math.sqrt(p.grdp) * 0.9;
        const cls = w > 1e-9 ? "text-teal-2" : w < -1e-9 ? "text-clay" : "text-mist";
        return (
          <g key={p.id}>
            <circle
              cx={p.x}
              cy={p.y}
              r={r}
              fill="currentColor"
              className={cls}
              opacity={0.2 + 0.7 * Math.min(1, Math.abs(w) / maxW)}
            />
            <circle
              cx={p.x}
              cy={p.y}
              r={r}
              fill="none"
              stroke="currentColor"
              className={cls}
              strokeWidth={p.hub ? 2.5 : 1}
            />
            <text
              x={p.x}
              y={p.y + 4}
              textAnchor="middle"
              fontSize={12}
              fontWeight={600}
              fill="currentColor"
              className="text-paper"
            >
              {p.id}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function RegionStage({ g }: { g: RegionState }) {
  usePrefs();
  const fits = useMemo(() => {
    const X = observedFlows(g.noise, g.seed);
    return { road: fitGravity(X, roadDistances()), straight: fitGravity(X, straightDistances()) };
  }, [g.noise, g.seed]);
  const all = useMemo(
    () => PROJECTS.map((p) => ({ p, e: projectEffect(p.id, g.gamma, g.theta) })),
    [g.gamma, g.theta],
  );
  const cur = all.find((a) => a.p.id === g.project)!;
  const e = cur.e;
  const hub = PROVINCES.findIndex((p) => p.hub);

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div>
        <p className="kicker text-amber-2">
          {tr(
            "Liên kết vùng · GIS · Chính sách · KT793",
            "Regional linkage · GIS · Policy · KT793",
          )}
        </p>
        <h3 className="mt-1 font-serif text-xl text-paper">
          {tr(
            "Xây cầu hay làm cao tốc: tỉnh nào được?",
            "A bridge or an expressway: which provinces gain?",
          )}
        </h3>
        <p className="mt-2 text-sm text-mist">
          {tr(
            "Một vùng châu thổ mô phỏng gồm 8 tỉnh, bị một con sông chia đôi, chỉ có một cây cầu. Thương mại giữa các tỉnh theo mô hình trọng lực cấu trúc: GRDP ở tử số, khoảng cách đường bộ ngắn nhất ở mẫu số, cộng rào cản ranh giới tỉnh. Một dự án làm ngắn một số đường đi; tiếp cận thị trường và thu nhập thực của từng tỉnh thay đổi theo.",
            "A simulated delta of 8 provinces, split by a river with a single bridge. Trade between provinces follows structural gravity: GRDP in the numerator, the shortest road distance in the denominator, plus a provincial border barrier. A project shortens some routes, and each province's market access and real income change with it.",
          )}
        </p>
      </div>

      <div className="noir-card rounded-[22px] px-4 py-3 text-sm text-paper">
        {tr(
          "Số liệu mô phỏng: các tỉnh, GRDP (nghìn tỷ đồng), đường và dự án đều giả định, không phải tỉnh thật. Khi có số liệu thật của Tổng cục Thống kê và khoảng cách đường bộ, chỉ cần thay vào.",
          "Simulated data: provinces, GRDP (thousand billion VND), roads and projects are all hypothetical, not real provinces. With official GRDP and real road distances, the same steps apply.",
        )}
      </div>

      <div className="noir-card rounded-[22px] px-4 py-3.5">
        <p className="text-sm font-medium text-paper">
          {tr(
            "1. Khoảng cách nào: đường chim bay hay đường bộ?",
            "1. Which distance: straight line or road?",
          )}
        </p>
        <p className="mt-1 text-xs text-mist">
          {tr(
            `Ước lượng PPML với hiệu ứng cố định tỉnh xuất và tỉnh nhập, trên 64 dòng thương mại mô phỏng. Giá trị thật γ = ${fmt(TRUE_GAMMA, 1)}.`,
            `PPML with exporter and importer fixed effects on 64 simulated flows. The true γ = ${fmt(TRUE_GAMMA, 1)}.`,
          )}
        </p>
        <table className="mt-2 w-full text-sm tabular-nums">
          <thead>
            <tr className="text-xs text-mist">
              <th className="py-1 text-left font-normal">{tr("Khoảng cách", "Distance")}</th>
              <th className="text-right font-normal">{tr("γ ước lượng", "Estimated γ")}</th>
              <th className="text-right font-normal">{tr("Sai số chuẩn", "SE")}</th>
              <th className="text-right font-normal">{tr("Rào cản ranh giới", "Border")}</th>
            </tr>
          </thead>
          <tbody>
            {[
              [tr("Đường bộ ngắn nhất (GIS)", "Shortest road (GIS)"), fits.road],
              [tr("Đường chim bay", "Straight line"), fits.straight],
            ].map(([label, f]) => {
              const fit = f as typeof fits.road;
              return (
                <tr key={label as string}>
                  <td className="py-0.5 pe-2 text-mist">{label as string}</td>
                  <td className="text-right text-paper">{fmt(fit.gamma, 2)}</td>
                  <td className="text-right text-mist">{fmt(fit.se, 2)}</td>
                  <td className="text-right text-paper">{fmt(fit.border, 2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-mist">
          {tr(
            "Đường chim bay đo sai chi phí đi lại của những cặp tỉnh phải vòng qua cầu, nên hệ số khoảng cách bị lệch. Đây là việc của GIS trong mô hình trọng lực vùng: tính khoảng cách trên mạng lưới đường thật, và tính lại khi mạng lưới thay đổi.",
            "The straight line mismeasures travel costs for pairs that must detour via the bridge, which biases the distance coefficient. This is what GIS does for regional gravity: compute distances on the real network, and recompute them when the network changes.",
          )}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_1.2fr]">
        <div className="noir-card rounded-[22px] px-3 py-3">
          <p className="px-1 text-sm font-medium text-paper">
            {tr("2. ", "2. ")}
            {tr(cur.p.vi, cur.p.en)}
          </p>
          <RegionMap project={g.project} welfare={e.welfare} />
          <p className="px-1 text-xs text-mist">
            {tr(
              `Vòng tròn theo GRDP; viền đậm: tỉnh ${PROVINCES[hub]!.id} là trung tâm vùng. Xanh: thu nhập thực tăng; đỏ: giảm; vàng: dự án.`,
              `Circles scale with GRDP; thick outline: province ${PROVINCES[hub]!.id}, the regional hub. Teal: real income rises; red: falls; amber: the project.`,
            )}
          </p>
        </div>
        <div className="noir-card rounded-[22px] px-4 py-3.5">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="text-xs text-mist">
                <th className="py-1 text-left font-normal">{tr("Tỉnh", "Province")}</th>
                <th className="text-right font-normal">
                  {tr(`Km đến ${PROVINCES[hub]!.id}`, `Km to ${PROVINCES[hub]!.id}`)}
                </th>
                <th className="text-right font-normal">{tr("Tiếp cận TT", "Market access")}</th>
                <th className="text-right font-normal">{tr("Thu nhập thực", "Real income")}</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: NP }, (_, i) => {
                const w = e.welfare[i]!;
                const b = e.kmHubBefore[i]!;
                const a = e.kmHubAfter[i]!;
                return (
                  <tr key={i}>
                    <td className="py-0.5 pe-2 text-mist">{name(i)}</td>
                    <td className="text-right text-paper">
                      {i === hub ? "—" : a < b - 0.5 ? `${fmtInt(b)} → ${fmtInt(a)}` : fmtInt(b)}
                    </td>
                    <td className="text-right text-paper">{pct(e.maChange[i]!)}</td>
                    <td
                      className={
                        "text-right " +
                        (w > 1e-9 ? "text-teal-2" : w < -1e-9 ? "text-clay" : "text-mist")
                      }
                    >
                      {pct(w, 2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-mist">
            {tr(
              "Tiếp cận thị trường MA = Σ GRDP_j · d_ij^−γ (Harris, 1954; Donaldson & Hornbeck, 2016): tổng quy mô các thị trường, giảm dần theo khoảng cách đường bộ. Thu nhập thực tính bằng cân bằng tổng thể như bài FTA: tỉnh không có đường mới vẫn có thể mất một chút vì các tỉnh khác chuyển sang mua bán với nhau.",
              "Market access MA = Σ GRDP_j · d_ij^−γ (Harris, 1954; Donaldson & Hornbeck, 2016): the size of all markets, discounted by road distance. Real income is solved in general equilibrium as in the FTA lesson: a province with no new road can lose slightly as others redirect their trade to each other.",
            )}
          </p>
        </div>
      </div>

      <div className="noir-card rounded-[22px] px-4 py-3.5">
        <p className="text-sm font-medium text-paper">
          {tr("3. So sánh các dự án", "3. Comparing projects")}
        </p>
        <table className="mt-2 w-full text-sm tabular-nums">
          <thead>
            <tr className="text-xs text-mist">
              <th className="py-1 text-left font-normal">{tr("Dự án", "Project")}</th>
              <th className="text-right font-normal">
                {tr("Lợi ích cả vùng / năm", "Regional gain / year")}
              </th>
              <th className="text-right font-normal">{tr("Vốn", "Capital")}</th>
              <th className="text-right font-normal">{tr("Lợi ích / vốn", "Gain / capital")}</th>
              <th className="text-right font-normal">{tr("Số tỉnh thiệt", "Losers")}</th>
            </tr>
          </thead>
          <tbody>
            {all.map(({ p, e: x }) => (
              <tr key={p.id} className={p.id === g.project ? "text-paper" : "text-mist"}>
                <td className="py-0.5 pe-2">{tr(p.vi, p.en)}</td>
                <td className="text-right">{fmt(x.regionGain, 2)}</td>
                <td className="text-right">{fmtInt(p.cost)}</td>
                <td className="text-right">{pct(x.regionGain / p.cost, 1)}</td>
                <td className={"text-right " + (x.losers ? "text-clay" : "")}>{x.losers}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-mist">
          {tr(
            "Nghìn tỷ đồng. Lợi ích cả vùng = Σ thay đổi thu nhập thực × GRDP. Cao tốc qua trung tâm vùng đem lại nhiều nhất và không tỉnh nào thiệt, nhưng tốn vốn gấp ba; hai cây cầu rẻ hơn, lợi ích tập trung ở hai đầu cầu. Muốn kết luận phải đưa lợi ích hằng năm vào bài Chi phí–lợi ích: chiết khấu, rủi ro, ai trả.",
            "Thousand billion VND. Regional gain = Σ change in real income × GRDP. The expressway through the hub gains most and leaves no province worse off, but costs three times as much; the two bridges are cheaper and their gains concentrate at either end. A decision needs the annual gains carried into the Cost–benefit lesson: discounting, risk, who pays.",
          )}
        </p>
      </div>
    </div>
  );
}

function Slider({
  label,
  value,
  shown,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  shown: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex justify-between text-sm">
        <span>{label}</span>
        <span className="tabular-nums font-medium">{shown}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        aria-valuetext={shown}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

const btn = "noir-raise min-h-10 rounded-full px-3.5 text-sm";

export function RegionDock({
  g,
  save,
}: {
  g: RegionState;
  save: (name: string, data: string, type: string) => void;
}) {
  usePrefs();
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label={tr("Dự án", "Project")}>
        {PROJECTS.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={g.project === p.id}
            className={
              "min-h-10 rounded-full px-3.5 text-sm " +
              (g.project === p.id ? "pill-on" : "noir-raise text-ink")
            }
            onClick={() => g.setProject(p.id)}
          >
            {tr(p.vi, p.en)}
          </button>
        ))}
      </div>
      <Slider
        label={tr("Độ co giãn theo khoảng cách γ", "Distance elasticity γ")}
        value={g.gamma}
        shown={fmt(g.gamma, 1)}
        min={0.6}
        max={2}
        step={0.1}
        onChange={g.setGamma}
      />
      <Slider
        label={tr(
          "Độ co giãn thương mại θ (cân bằng tổng thể)",
          "Trade elasticity θ (general equilibrium)",
        )}
        value={g.theta}
        shown={fmt(g.theta, 0)}
        min={2}
        max={10}
        step={1}
        onChange={g.setTheta}
      />
      <Slider
        label={tr("Nhiễu của dữ liệu thương mại", "Noise in the trade data")}
        value={g.noise}
        shown={fmt(g.noise, 2)}
        min={0}
        max={0.8}
        step={0.05}
        onChange={g.setNoise}
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={() => g.setSeed(g.seed + 1)}>
          {tr("Rút lại dữ liệu", "Redraw the data")}
        </button>
        <button
          type="button"
          className={btn}
          onClick={() =>
            save("region_flows.csv", flowsCSV(observedFlows(g.noise, g.seed)), "text/csv")
          }
        >
          {tr("Tải dữ liệu .csv", "Download data .csv")}
        </button>
        <button
          type="button"
          className={btn}
          onClick={() => save("region_gravity.do", regionDo(), "text/plain")}
        >
          {tr("Tải lệnh Stata .do", "Download Stata .do")}
        </button>
      </div>
      <p className="text-xs text-muted">
        {tr(
          "γ dùng cho tiếp cận thị trường và cho mức thay đổi chi phí thương mại khi đường ngắn lại; θ quyết định giá và thu nhập điều chỉnh mạnh đến đâu. Rào cản ranh giới tỉnh giữ nguyên trong mọi dự án.",
          "γ drives market access and how much trade costs fall when routes shorten; θ governs how strongly prices and incomes adjust. The provincial border barrier is the same under every project.",
        )}
      </p>
    </div>
  );
}
