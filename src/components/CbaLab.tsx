import { useMemo, useState } from "react";
import {
  BUILD_YEARS,
  DEFAULT_CBA,
  SENS_KEYS,
  cashFlows,
  evaluate,
  flowsCSV,
  switchingValue,
  tornado,
  tradeResponse,
  type CbaSettings,
  type SensKey,
} from "@/sim/cba";
import { fmt, fmtInt, tr } from "@/lib/prefs";
import { usePrefs } from "@/lib/use-prefs";
import { CbaRiskDock, CbaRiskStage } from "@/components/CbaRiskLab";
import { DEFAULT_DIST, DEFAULT_RISK, type DistSettings, type RiskSettings } from "@/sim/cba-risk";

export function useCbaState() {
  const [s, setS] = useState<CbaSettings>(DEFAULT_CBA);
  const set = (p: Partial<CbaSettings>) => setS((cur) => ({ ...cur, ...p }));
  const [risk, setRiskS] = useState<RiskSettings>(DEFAULT_RISK);
  const setRisk = (p: Partial<RiskSettings>) => setRiskS((cur) => ({ ...cur, ...p }));
  const [dist, setDistS] = useState<DistSettings>(DEFAULT_DIST);
  const setDist = (p: Partial<DistSettings>) => setDistS((cur) => ({ ...cur, ...p }));
  return { s, set, risk, setRisk, dist, setDist };
}

export type CbaState = ReturnType<typeof useCbaState>;

const SENS_LABEL: Record<SensKey, [string, string]> = {
  capex: ["Vốn đầu tư", "Capital cost"],
  v0: ["Lưu lượng thương mại năm đầu", "First-year trade"],
  d: ["Mức giảm khoảng cách hiệu dụng", "Fall in effective distance"],
  r: ["Suất chiết khấu", "Discount rate"],
  g: ["Tăng trưởng thương mại", "Trade growth"],
  gamma: ["Độ co giãn theo khoảng cách γ", "Distance elasticity γ"],
};

function sensName(k: SensKey): string {
  return tr(SENS_LABEL[k][0], SENS_LABEL[k][1]);
}

function pct(x: number, digits = 1): string {
  return `${fmt(x * 100, digits)}%`;
}

function Kpi({
  label,
  value,
  note,
  bad,
}: {
  label: string;
  value: string;
  note: string;
  bad?: boolean;
}) {
  return (
    <div className="noir-card rounded-[22px] px-4 py-3">
      <p className="text-xs text-mist">{label}</p>
      <p className={"mt-1 font-serif text-2xl tabular-nums " + (bad ? "text-clay" : "text-teal-2")}>
        {value}
      </p>
      <p className="mt-0.5 text-xs text-mist">{note}</p>
    </div>
  );
}

export function CbaStage({ c }: { c: CbaState }) {
  usePrefs();
  const { s } = c;
  const res = useMemo(() => evaluate(s), [s]);
  const flows = useMemo(() => cashFlows(s), [s]);
  const torn = useMemo(() => tornado(s), [s]);
  const sw = useMemo(() => SENS_KEYS.map((k) => ({ k, v: switchingValue(s, k) })), [s]);
  const resp = tradeResponse(s.d, s.gamma);
  const ok = res.npv > 0;

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div>
        <p className="kicker text-amber-2">
          {tr(
            "Phân tích chi phí–lợi ích · Chính sách · KT793",
            "Cost-benefit analysis · Policy · KT793",
          )}
        </p>
        <h3 className="mt-1 font-serif text-xl text-paper">
          {tr(
            "Có nên xây tuyến hành lang thương mại này không?",
            "Should this trade corridor be built?",
          )}
        </h3>
        <p className="mt-2 text-sm text-mist">
          {tr(
            `Dự án rút ngắn khoảng cách hiệu dụng (chi phí vận chuyển) ${pct(s.d, 0)}. Hai loại lợi ích: thương mại có sẵn tiết kiệm chi phí τ·d·V; mô hình trọng lực dự báo thương mại tăng thêm ΔV = V·((1 − d)^−γ − 1) = ${pct(resp)} và phần này được tính theo «quy tắc một nửa» ½·τ·d·ΔV. Chi phí kinh tế = chi phí tài chính × hệ số chuyển đổi (bỏ thuế, khoản chuyển giao). Chiết khấu về năm khởi công rồi so sánh.`,
            `The project cuts effective distance (transport cost) by ${pct(s.d, 0)}. Two kinds of benefit: existing trade saves τ·d·V in costs; the gravity model predicts new trade ΔV = V·((1 − d)^−γ − 1) = ${pct(resp)}, valued with the «rule of a half» ½·τ·d·ΔV. Economic cost = financial cost × conversion factor (taxes and transfers removed). Discount everything to the year construction starts and compare.`,
          )}
        </p>
      </div>

      <div className="noir-card rounded-[22px] px-4 py-3 text-sm text-paper">
        {tr(
          "Dự án giả định, số liệu minh họa (tỷ đồng, giá kinh tế), không phải đánh giá một công trình thật.",
          "A hypothetical project with illustrative numbers (billion VND, economic prices), not an appraisal of a real one.",
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi
          label={tr("NPV kinh tế", "Economic NPV")}
          value={fmtInt(res.npv)}
          note={tr(`tỷ đồng, chiết khấu ${pct(s.r, 0)}`, `billion VND at ${pct(s.r, 0)}`)}
          bad={!ok}
        />
        <Kpi
          label="EIRR"
          value={Number.isFinite(res.eirr) ? pct(res.eirr) : "—"}
          note={tr(`so với ${pct(s.r, 0)}`, `against ${pct(s.r, 0)}`)}
          bad={!(res.eirr > s.r)}
        />
        <Kpi
          label={tr("Tỷ số B/C", "B/C ratio")}
          value={fmt(res.bcr, 2)}
          note={tr("lợi ích ÷ chi phí, hiện giá", "PV benefits ÷ PV costs")}
          bad={!(res.bcr > 1)}
        />
        <Kpi
          label={tr("Hoàn vốn có chiết khấu", "Discounted payback")}
          value={res.payback === null ? "—" : tr(`năm ${res.payback}`, `year ${res.payback}`)}
          note={tr("tính từ năm khởi công", "from the start of construction")}
          bad={res.payback === null}
        />
      </div>

      <FlowChart flows={flows} build={BUILD_YEARS + Math.round(s.delay)} />

      <div className="grid gap-3 sm:grid-cols-2">
        <Tornado items={torn} base={res.npv} />
        <div className="noir-card rounded-[22px] px-4 py-3.5">
          <p className="text-xs text-mist">
            {tr(
              "Giá trị chuyển đổi: mỗi biến phải xấu đi bao nhiêu (các biến khác giữ nguyên) thì NPV về 0",
              "Switching values: how far each variable must worsen (others held) to bring NPV to zero",
            )}
          </p>
          <table className="mt-2 w-full text-sm tabular-nums">
            <tbody>
              {sw.map(({ k, v }) => (
                <tr key={k}>
                  <td className="py-0.5 pe-2 text-mist">{sensName(k)}</td>
                  <td className="text-right text-paper">
                    {!ok
                      ? "—"
                      : v === null
                        ? tr("không đổi dấu", "never")
                        : k === "r"
                          ? `${pct(s.r * (1 + v))} (= EIRR)`
                          : `${v > 0 ? "+" : "−"}${fmt(Math.abs(v) * 100, 0)}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-mist">
            {ok
              ? tr(
                  "Biến có giá trị chuyển đổi nhỏ là rủi ro chính: cần dự báo kỹ và theo dõi. τ tác động y như lưu lượng thương mại, hệ số chuyển đổi y như vốn đầu tư.",
                  "Variables with small switching values are the main risks: forecast them carefully and monitor them. τ acts exactly like trade volume, the conversion factor exactly like capital cost.",
                )
              : tr(
                  "NPV đang âm nên không còn giá trị chuyển đổi.",
                  "NPV is already negative, so there are no switching values.",
                )}
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="noir-card rounded-[22px] px-4 py-3.5 text-sm text-mist">
          <p className="text-xs">
            {tr("Sai lầm thường gặp: tính trùng", "A common mistake: double counting")}
          </p>
          <p className="mt-1">
            {tr(
              `Nếu cộng cả giá trị thương mại tăng thêm vào lợi ích, NPV thành ${fmtInt(res.npvDoubleCounted)} tỷ đồng thay vì ${fmtInt(res.npv)}. Giá trị hàng hóa không phải lợi ích ròng: hàng đó cũng tốn nguồn lực để làm ra. Lợi ích là phần chi phí thương mại tiết kiệm được, và thặng dư của thương mại mới (quy tắc một nửa).`,
              `Adding the value of new trade as a benefit would make NPV ${fmtInt(res.npvDoubleCounted)} billion VND instead of ${fmtInt(res.npv)}. The value of goods is not a net benefit: producing them uses resources too. The benefit is the trade cost saved, plus the surplus on new trade (rule of a half).`,
            )}
          </p>
        </div>
        <div className="noir-card rounded-[22px] px-4 py-3.5 text-sm text-mist">
          <p className="text-xs">{tr("Từ con số đến chính sách", "From the numbers to policy")}</p>
          <p className="mt-1">
            {tr(
              "NPV > 0 ở giá kinh tế là điều kiện cần, chưa đủ. Còn phải hỏi: ai được, ai mất (phân phối giữa các tỉnh); có lợi ích lan tỏa ngoài hành lang không (Donaldson, 2018); chọn suất chiết khấu nào cho các thế hệ sau (Arrow và cộng sự, 2013).",
              "NPV > 0 at economic prices is necessary, not sufficient. Still to ask: who gains and who loses (distribution across provinces); are there benefits beyond the corridor (Donaldson, 2018); what discount rate to use for future generations (Arrow et al., 2013).",
            )}
          </p>
        </div>
      </div>

      <CbaRiskStage s={s} risk={c.risk} setRisk={c.setRisk} dist={c.dist} setDist={c.setDist} />

      <details className="noir-card rounded-[22px] px-4 py-3.5 text-sm text-mist">
        <summary className="cursor-pointer text-paper">
          {tr("Làm lại bằng Excel", "Redo it in Excel")}
        </summary>
        <ol className="mt-2 list-decimal space-y-1 ps-5">
          <li>
            {tr(
              "Tải tệp .csv ở bảng bên, mở bằng Excel. Cột net là lợi ích ròng từng năm, năm 0 là năm khởi công.",
              "Download the .csv from the side panel and open it in Excel. Column net is the net benefit each year; year 0 is when construction starts.",
            )}
          </li>
          <li>
            {tr(
              "NPV: =F4+NPV(10%;F5:F31). Hàm NPV của Excel chiết khấu ô đầu tiên một năm, nên năm 0 phải cộng riêng. (Excel tiếng Anh dùng dấu phẩy thay dấu chấm phẩy.)",
              "NPV: =F4+NPV(10%,F5:F31). Excel's NPV discounts its first cell by one year, so year 0 is added separately.",
            )}
          </li>
          <li>{tr("EIRR: =IRR(F4:F31).", "EIRR: =IRR(F4:F31).")}</li>
          <li>
            {tr(
              "Độ nhạy: Data → What-If Analysis → Data Table, hoặc Goal Seek để tìm giá trị chuyển đổi (đặt NPV = 0 bằng cách đổi vốn đầu tư).",
              "Sensitivity: Data → What-If Analysis → Data Table, or Goal Seek for switching values (set NPV to 0 by changing capital cost).",
            )}
          </li>
        </ol>
        <p className="mt-2">
          {tr(
            "Dòng tiêu đề của tệp nằm ở hàng 3 nên số liệu bắt đầu ở hàng 4; kiểm lại địa chỉ ô nếu đổi số năm vận hành.",
            "The file's header is on row 3 so the data start on row 4; check the cell range if the years of operation change.",
          )}
        </p>
      </details>
    </div>
  );
}

function FlowChart({ flows, build }: { flows: ReturnType<typeof cashFlows>; build: number }) {
  const W = 600;
  const H = 240;
  const L = 52;
  const R = 12;
  const T = 12;
  const B = 28;
  const maxB = Math.max(...flows.map((f) => f.benefit), 1);
  const maxC = Math.max(...flows.map((f) => f.cost), 1);
  const cum = flows.map((f) => f.cumPv);
  const hi = Math.max(maxB, ...cum, 0);
  const lo = Math.min(-maxC, ...cum, 0);
  const sy = (v: number) => T + ((hi - v) / (hi - lo)) * (H - T - B);
  const bw = (W - L - R) / flows.length;
  const sx = (t: number) => L + t * bw;
  const path = flows.map((f, i) => `${i ? "L" : "M"}${sx(f.t) + bw / 2},${sy(f.cumPv)}`).join(" ");
  return (
    <div className="noir-card rounded-[22px] px-4 py-3.5">
      <p className="text-xs text-mist">
        {tr(
          "Dòng tiền kinh tế theo năm (tỷ đồng): cột lên là lợi ích, cột xuống là chi phí; đường là NPV cộng dồn có chiết khấu. Vùng tô: thời gian xây dựng.",
          "Economic flows by year (billion VND): bars up are benefits, bars down are costs; the line is cumulative discounted NPV. Shaded: construction.",
        )}
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-2 w-full"
        role="img"
        aria-label={tr("Dòng tiền theo năm", "Flows by year")}
      >
        <rect
          x={L}
          y={T}
          width={build * bw}
          height={H - T - B}
          fill="currentColor"
          className="text-mist"
          opacity={0.08}
        />
        <line
          x1={L}
          x2={W - R}
          y1={sy(0)}
          y2={sy(0)}
          stroke="currentColor"
          className="text-mist"
          strokeOpacity={0.5}
        />
        {flows.map((f) => (
          <g key={f.t}>
            {f.benefit > 0 ? (
              <rect
                x={sx(f.t) + 1}
                y={sy(f.benefit)}
                width={Math.max(1, bw - 2)}
                height={sy(0) - sy(f.benefit)}
                fill="currentColor"
                className="text-teal-2"
                opacity={0.7}
              />
            ) : null}
            <rect
              x={sx(f.t) + 1}
              y={sy(0)}
              width={Math.max(1, bw - 2)}
              height={sy(-f.cost) - sy(0)}
              fill="currentColor"
              className="text-clay"
              opacity={0.7}
            />
          </g>
        ))}
        <path d={path} fill="none" stroke="currentColor" className="text-amber-2" strokeWidth={2} />
        {[hi, 0, lo].map((v, i) => (
          <text
            key={i}
            x={L - 6}
            y={sy(v) + 4}
            textAnchor="end"
            fontSize={10}
            fill="currentColor"
            className="text-mist"
          >
            {fmtInt(v)}
          </text>
        ))}
        {flows
          .filter((f) => f.t % 5 === 0)
          .map((f) => (
            <text
              key={f.t}
              x={sx(f.t) + bw / 2}
              y={H - 10}
              textAnchor="middle"
              fontSize={10}
              fill="currentColor"
              className="text-mist"
            >
              {f.t}
            </text>
          ))}
      </svg>
    </div>
  );
}

function Tornado({
  items,
  base,
}: {
  items: Array<{ k: SensKey; lo: number; hi: number }>;
  base: number;
}) {
  const all = items.flatMap((x) => [x.lo, x.hi]).concat(base, 0);
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const sx = (v: number) => ((v - lo) / (hi - lo || 1)) * 100;
  return (
    <div className="noir-card rounded-[22px] px-4 py-3.5">
      <p className="text-xs text-mist">
        {tr(
          "Biểu đồ lốc xoáy: NPV khi mỗi biến thấp hơn hoặc cao hơn 20%. Vạch: NPV gốc; vạch đứt: NPV = 0.",
          "Tornado chart: NPV when each variable is 20% lower or higher. Line: base NPV; dashed: NPV = 0.",
        )}
      </p>
      <div className="mt-2 flex flex-col gap-2">
        {items.map((x) => {
          const a = Math.min(x.lo, x.hi);
          const b = Math.max(x.lo, x.hi);
          return (
            <div key={x.k}>
              <p className="flex flex-wrap justify-between gap-x-3 text-xs text-paper">
                <span>{sensName(x.k)}</span>
                <span className="tabular-nums text-mist">
                  −20%: {fmtInt(x.lo)} · +20%: {fmtInt(x.hi)}
                </span>
              </p>
              <div className="relative mt-0.5 h-3 rounded-full noir-track">
                {a < 0 ? (
                  <div
                    className="absolute inset-y-0 rounded-full bg-clay/70"
                    style={{
                      left: `${sx(a)}%`,
                      width: `${Math.max(0.5, sx(Math.min(b, 0)) - sx(a))}%`,
                    }}
                  />
                ) : null}
                {b > 0 ? (
                  <div
                    className="absolute inset-y-0 rounded-full bg-teal-2/70"
                    style={{
                      left: `${sx(Math.max(a, 0))}%`,
                      width: `${Math.max(0.5, sx(b) - sx(Math.max(a, 0)))}%`,
                    }}
                  />
                ) : null}
                <div
                  className="absolute inset-y-[-2px] w-px bg-paper"
                  style={{ left: `${sx(base)}%` }}
                />
                <div
                  className="absolute inset-y-[-2px] w-px border-l border-dashed border-mist"
                  style={{ left: `${sx(0)}%` }}
                />
              </div>
            </div>
          );
        })}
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

export function CbaDock({
  c,
  save,
}: {
  c: CbaState;
  save: (name: string, data: string, type: string) => void;
}) {
  usePrefs();
  const { s, set } = c;
  return (
    <div className="flex flex-col gap-3">
      <Slider
        label={tr("Vốn đầu tư (tỷ đồng)", "Capital cost (billion VND)")}
        value={s.capex}
        shown={fmtInt(s.capex)}
        min={4000}
        max={20000}
        step={500}
        onChange={(capex) => set({ capex })}
      />
      <Slider
        label={tr("Chậm tiến độ (năm)", "Construction delay (years)")}
        value={s.delay}
        shown={fmtInt(s.delay)}
        min={0}
        max={4}
        step={1}
        onChange={(delay) => set({ delay })}
      />
      <Slider
        label={tr(
          "Thương mại qua hành lang năm đầu (tỷ đồng)",
          "First-year trade on the corridor (billion VND)",
        )}
        value={s.v0}
        shown={fmtInt(s.v0)}
        min={10000}
        max={100000}
        step={5000}
        onChange={(v0) => set({ v0 })}
      />
      <Slider
        label={tr("Tăng trưởng thương mại / năm", "Trade growth a year")}
        value={s.g}
        shown={pct(s.g, 0)}
        min={0}
        max={0.1}
        step={0.01}
        onChange={(g) => set({ g })}
      />
      <Slider
        label={tr("τ: chi phí vận chuyển / giá trị hàng", "τ: transport cost / value of goods")}
        value={s.tau}
        shown={pct(s.tau, 0)}
        min={0.02}
        max={0.2}
        step={0.01}
        onChange={(tau) => set({ tau })}
      />
      <Slider
        label={tr("d: mức giảm khoảng cách hiệu dụng", "d: fall in effective distance")}
        value={s.d}
        shown={pct(s.d, 0)}
        min={0.05}
        max={0.4}
        step={0.01}
        onChange={(d) => set({ d })}
      />
      <Slider
        label={tr("γ: độ co giãn theo khoảng cách", "γ: distance elasticity")}
        value={s.gamma}
        shown={fmt(s.gamma, 2)}
        min={0.5}
        max={1.5}
        step={0.05}
        onChange={(gamma) => set({ gamma })}
      />
      <Slider
        label={tr("Hệ số chuyển đổi chi phí", "Cost conversion factor")}
        value={s.cf}
        shown={fmt(s.cf, 2)}
        min={0.6}
        max={1}
        step={0.05}
        onChange={(cf) => set({ cf })}
      />
      <Slider
        label={tr("Suất chiết khấu thực", "Real discount rate")}
        value={s.r}
        shown={pct(s.r, 0)}
        min={0.03}
        max={0.15}
        step={0.01}
        onChange={(r) => set({ r })}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="noir-raise min-h-10 rounded-full px-3.5 text-sm"
          onClick={() => set(DEFAULT_CBA)}
        >
          {tr("Mặc định", "Defaults")}
        </button>
        <button
          type="button"
          className="noir-raise min-h-10 rounded-full px-3.5 text-sm"
          onClick={() => save("cba_flows.csv", flowsCSV(s), "text/csv")}
        >
          {tr("Tải dòng tiền .csv", "Download flows .csv")}
        </button>
      </div>
      <p className="text-xs text-muted">
        {tr(
          `Dự án giả định. Xây ${BUILD_YEARS} năm (30/40/30% vốn; chậm tiến độ thì chia đều), vận hành ${s.life} năm, bảo trì ${pct(s.om, 1)} vốn mỗi năm, không tính giá trị còn lại. γ quanh 0,9 theo phân tích tổng hợp của Disdier và Head (2008). Suất chiết khấu là lựa chọn chính sách: thử nhiều mức.`,
          `Hypothetical project. ${BUILD_YEARS} years of construction (30/40/30% of capital; spread evenly if delayed), ${s.life} years of operation, maintenance ${pct(s.om, 1)} of capital a year, no residual value. γ around 0.9 follows the meta-analysis of Disdier and Head (2008). The discount rate is a policy choice: try several.`,
        )}
      </p>
      <CbaRiskDock s={s} risk={c.risk} setRisk={c.setRisk} dist={c.dist} setDist={c.setDist} />
    </div>
  );
}
