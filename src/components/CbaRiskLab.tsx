import { useMemo } from "react";
import { evaluate, type CbaSettings } from "@/sim/cba";
import {
  DEFAULT_DIST,
  DEFAULT_RISK,
  PROVINCES,
  distribution,
  histogram,
  monteCarloNpv,
  type DistSettings,
  type RiskSettings,
} from "@/sim/cba-risk";
import { fmt, fmtInt, tr } from "@/lib/prefs";
import { usePrefs } from "@/lib/use-prefs";

export type RiskProps = {
  s: CbaSettings;
  risk: RiskSettings;
  setRisk: (p: Partial<RiskSettings>) => void;
  dist: DistSettings;
  setDist: (p: Partial<DistSettings>) => void;
};

function pct(x: number, digits = 0): string {
  return `${fmt(x * 100, digits)}%`;
}

function provName(key: string): string {
  return key === "central"
    ? tr("Ngân sách trung ương", "Central budget")
    : tr(`Tỉnh ${key}`, `Province ${key}`);
}

export function CbaRiskStage({ s, risk, dist }: RiskProps) {
  usePrefs();
  const res = useMemo(() => monteCarloNpv(s, risk), [s, risk]);
  const forecast = useMemo(() => evaluate(s).npv, [s]);
  const rows = useMemo(() => distribution(s, dist), [s, dist]);
  const h = useMemo(() => histogram(res.npvs, 30), [res]);
  const W = 600;
  const H = 200;
  const L = 12;
  const R = 12;
  const T = 10;
  const B = 34;
  const maxC = Math.max(...h.counts, 1);
  const lo = Math.min(h.lo, forecast, 0);
  const hi = Math.max(h.hi, forecast, 0);
  const sx = (v: number) => L + ((v - lo) / (hi - lo || 1)) * (W - L - R);
  const bw = (h.hi - h.lo) / h.counts.length;
  const maxNet = Math.max(...rows.map((r) => Math.abs(r.net)), 1);

  return (
    <>
      <div className="noir-card rounded-[22px] px-4 py-3.5">
        <p className="text-sm font-medium text-paper">
          {tr("Rủi ro: chạy 2.000 kịch bản", "Risk: 2,000 scenarios")}
        </p>
        <p className="mt-1 text-xs text-mist">
          {tr(
            "Vốn, lưu lượng thương mại, mức giảm khoảng cách và tiến độ được rút ngẫu nhiên từ phân phối tam giác lệch về phía xấu: chi phí thực tế hay vượt dự toán, lưu lượng hay thấp hơn dự báo (Flyvbjerg và cộng sự, 2002, 2005). Đỏ: NPV âm. Vạch: NPV dự báo điểm; vạch đứt: NPV = 0.",
            "Capital, trade, the fall in distance and timing are drawn from triangular distributions skewed to the bad side: outturn costs tend to exceed budgets, and traffic to fall short of forecasts (Flyvbjerg et al., 2002, 2005). Red: negative NPV. Line: point forecast; dashed: NPV = 0.",
          )}
        </p>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="mt-2 w-full"
          role="img"
          aria-label={tr("Phân phối NPV", "Distribution of NPV")}
        >
          {h.counts.map((c, k) => {
            const x0 = h.lo + k * bw;
            const neg = x0 + bw / 2 < 0;
            const y = T + (1 - c / maxC) * (H - T - B);
            return (
              <rect
                key={k}
                x={sx(x0) + 0.5}
                y={y}
                width={Math.max(1, sx(x0 + bw) - sx(x0) - 1)}
                height={H - B - y}
                fill="currentColor"
                className={neg ? "text-clay" : "text-teal-2"}
                opacity={0.75}
              />
            );
          })}
          <line
            x1={sx(0)}
            x2={sx(0)}
            y1={T}
            y2={H - B}
            stroke="currentColor"
            className="text-mist"
            strokeDasharray="4 3"
          />
          <line
            x1={sx(forecast)}
            x2={sx(forecast)}
            y1={T}
            y2={H - B}
            stroke="currentColor"
            className="text-amber-2"
            strokeWidth={2}
          />
          <text
            x={sx(forecast)}
            y={H - B + 14}
            textAnchor="middle"
            fontSize={10}
            fill="currentColor"
            className="text-amber-2"
          >
            {tr("dự báo", "forecast")}
          </text>
          {[lo, hi].map((v, i) => (
            <text
              key={i}
              x={sx(v)}
              y={H - 6}
              textAnchor={i ? "end" : "start"}
              fontSize={10}
              fill="currentColor"
              className="text-mist"
            >
              {fmtInt(v)}
            </text>
          ))}
        </svg>
        <div className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          {[
            [tr("NPV dự báo điểm", "Point forecast NPV"), fmtInt(forecast), forecast < 0],
            [tr("NPV kỳ vọng", "Expected NPV"), fmtInt(res.mean), res.mean < 0],
            [tr("Xác suất NPV < 0", "Probability NPV < 0"), pct(res.probNeg), res.probNeg >= 0.5],
            [
              "P10 · P50 · P90",
              `${fmtInt(res.p10)} · ${fmtInt(res.p50)} · ${fmtInt(res.p90)}`,
              false,
            ],
          ].map(([label, value, bad]) => (
            <div key={label as string}>
              <p className="text-xs text-mist">{label}</p>
              <p className={"tabular-nums " + (bad ? "text-clay" : "text-paper")}>{value}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-sm text-mist">
          {res.mean < forecast
            ? tr(
                `NPV kỳ vọng thấp hơn dự báo điểm ${fmtInt(forecast - res.mean)} tỷ đồng vì rủi ro lệch một phía: đội vốn và thiếu lưu lượng nhiều hơn khả năng ngược lại. Một dự án «có NPV dương» trên giấy vẫn có thể lỗ trong phần lớn các kịch bản. Thẩm định tốt báo cả phân phối, không chỉ một con số.`,
                `Expected NPV is ${fmtInt(forecast - res.mean)} billion VND below the point forecast because the risks are one-sided: overruns and shortfalls are likelier than the reverse. A project with a «positive NPV» on paper can still lose in most scenarios. Good appraisal reports the whole distribution, not one number.`,
              )
            : tr(
                "Với các giả định rủi ro này, NPV kỳ vọng không thấp hơn dự báo điểm.",
                "Under these risk assumptions, expected NPV is not below the point forecast.",
              )}
        </p>
      </div>

      <div className="noir-card overflow-x-auto rounded-[22px] px-4 py-3.5">
        <p className="text-sm font-medium text-paper">
          {tr("Ai được, ai mất", "Who gains, who pays")}
        </p>
        <p className="mt-1 text-xs text-mist">
          {tr(
            `Hiện giá theo giá kinh tế (tỷ đồng). Lợi ích chia theo tỷ trọng thương mại qua hành lang của doanh nghiệp từng tỉnh; các tỉnh trả ${pct(dist.localShare)} chi phí, chia đều; trung ương trả phần còn lại.`,
            `Present values at economic prices (billion VND). Benefits split by each province's firms' share of the corridor's trade; provinces pay ${pct(dist.localShare)} of costs, split equally; the centre pays the rest.`,
          )}
        </p>
        <table className="mt-2 w-full min-w-[30rem] text-sm tabular-nums">
          <thead className="text-xs text-mist">
            <tr>
              <th className="py-1 text-left font-medium">{tr("Bên liên quan", "Stakeholder")}</th>
              <th className="text-right font-medium">{tr("Lợi ích", "Benefit")}</th>
              <th className="text-right font-medium">{tr("Chi trả", "Pays")}</th>
              <th className="text-right font-medium">{tr("Ròng", "Net")}</th>
              <th className="w-[30%] ps-3" />
            </tr>
          </thead>
          <tbody className="text-paper">
            {rows.map((r) => (
              <tr key={r.key}>
                <td className="py-1">{provName(r.key)}</td>
                <td className="text-right">{fmtInt(r.benefit)}</td>
                <td className="text-right">{fmtInt(r.cost)}</td>
                <td className={"text-right " + (r.net < 0 ? "text-clay" : "text-teal-2")}>
                  {fmtInt(r.net)}
                </td>
                <td className="ps-3">
                  <div className="relative h-2.5 rounded-full noir-track">
                    <div className="absolute inset-y-0 left-1/2 w-px bg-mist" />
                    <div
                      className={
                        "absolute inset-y-0 rounded-full " +
                        (r.net < 0 ? "bg-clay/70" : "bg-teal-2/70")
                      }
                      style={
                        r.net < 0
                          ? { right: "50%", width: `${(Math.abs(r.net) / maxNet) * 50}%` }
                          : { left: "50%", width: `${(r.net / maxNet) * 50}%` }
                      }
                    />
                  </div>
                </td>
              </tr>
            ))}
            <tr className="border-t border-mist/30 font-semibold">
              <td className="py-1">{tr("Cả nước (NPV kinh tế)", "Nation (economic NPV)")}</td>
              <td className="text-right">{fmtInt(rows.reduce((a, r) => a + r.benefit, 0))}</td>
              <td className="text-right">{fmtInt(rows.reduce((a, r) => a + r.cost, 0))}</td>
              <td className="text-right">{fmtInt(rows.reduce((a, r) => a + r.net, 0))}</td>
              <td />
            </tr>
          </tbody>
        </table>
        <p className="mt-2 text-sm text-mist">
          {tr(
            "Đổi cách chia không đổi NPV cả nước, nhưng đổi ai ủng hộ dự án. Tỉnh hưởng ít mà phải góp vốn ngang tỉnh hưởng nhiều sẽ khó đồng thuận; trung ương gánh phần lớn chi phí nên cần cơ chế thu hồi (phí, thuế) hoặc lý do vùng. Ngoài ra, phần thương mại «mới» có thể chỉ chuyển từ tỉnh ngoài tuyến sang, như thương mại chuyển hướng ở bài cân bằng tổng thể: tỉnh đó mất hoạt động dù không trả đồng nào.",
            "Changing the split does not change the nation's NPV, but it changes who supports the project. A province that gains little yet pays as much as one that gains a lot will resist; the centre bears most costs and needs cost recovery (tolls, taxes) or a regional rationale. Also, some «new» trade may just move from a province off the corridor, like trade diversion in the general-equilibrium lesson: that province loses activity without paying anything.",
          )}
        </p>
      </div>
    </>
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

export function CbaRiskDock({ risk, setRisk, dist, setDist }: RiskProps) {
  usePrefs();
  const shareSum = dist.shares.reduce((a, b) => a + b, 0) || 1;
  return (
    <div className="flex flex-col gap-3">
      <p className="mt-2 text-sm font-medium">{tr("Rủi ro", "Risk")}</p>
      <Slider
        label={tr("Đội vốn: khả năng cao nhất", "Overrun: most likely")}
        value={risk.overrunMode}
        shown={`+${pct(risk.overrunMode)}`}
        min={0}
        max={0.5}
        step={0.05}
        onChange={(overrunMode) =>
          setRisk({ overrunMode, overrunMax: Math.max(overrunMode, risk.overrunMax) })
        }
      />
      <Slider
        label={tr("Đội vốn: xấu nhất", "Overrun: worst case")}
        value={risk.overrunMax}
        shown={`+${pct(risk.overrunMax)}`}
        min={0}
        max={1}
        step={0.05}
        onChange={(overrunMax) =>
          setRisk({ overrunMax, overrunMode: Math.min(risk.overrunMode, overrunMax) })
        }
      />
      <Slider
        label={tr("Thiếu lưu lượng: khả năng cao nhất", "Trade shortfall: most likely")}
        value={risk.shortfallMode}
        shown={`−${pct(risk.shortfallMode)}`}
        min={0}
        max={0.5}
        step={0.05}
        onChange={(shortfallMode) =>
          setRisk({ shortfallMode, shortfallMax: Math.max(shortfallMode, risk.shortfallMax) })
        }
      />
      <Slider
        label={tr("Thiếu lưu lượng: xấu nhất", "Trade shortfall: worst case")}
        value={risk.shortfallMax}
        shown={`−${pct(risk.shortfallMax)}`}
        min={0}
        max={0.7}
        step={0.05}
        onChange={(shortfallMax) =>
          setRisk({ shortfallMax, shortfallMode: Math.min(risk.shortfallMode, shortfallMax) })
        }
      />
      <Slider
        label={tr("Xác suất chậm tiến độ", "Probability of delay")}
        value={risk.delayProb}
        shown={pct(risk.delayProb)}
        min={0}
        max={1}
        step={0.05}
        onChange={(delayProb) => setRisk({ delayProb })}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="noir-raise min-h-10 rounded-full px-3.5 text-sm"
          onClick={() => setRisk({ seed: risk.seed + 1 })}
        >
          {tr("Rút lại 2.000 kịch bản", "Redraw 2,000 scenarios")}
        </button>
        <button
          type="button"
          className="noir-raise min-h-10 rounded-full px-3.5 text-sm"
          onClick={() => setRisk(DEFAULT_RISK)}
        >
          {tr("Rủi ro mặc định", "Default risks")}
        </button>
      </div>
      <p className="mt-2 text-sm font-medium">{tr("Ai được, ai mất", "Who gains, who pays")}</p>
      {PROVINCES.map((p, k) => (
        <Slider
          key={p}
          label={tr(`Tỷ trọng thương mại của tỉnh ${p}`, `Province ${p}'s share of trade`)}
          value={dist.shares[k]!}
          shown={pct(dist.shares[k]! / shareSum)}
          min={0}
          max={1}
          step={0.05}
          onChange={(v) => {
            const shares = [...dist.shares] as [number, number, number];
            shares[k] = v;
            setDist({ shares });
          }}
        />
      ))}
      <Slider
        label={tr("Phần chi phí các tỉnh trả", "Share of costs paid by provinces")}
        value={dist.localShare}
        shown={pct(dist.localShare)}
        min={0}
        max={1}
        step={0.05}
        onChange={(localShare) => setDist({ localShare })}
      />
      <button
        type="button"
        className="noir-raise min-h-10 self-start rounded-full px-3.5 text-sm"
        onClick={() => setDist(DEFAULT_DIST)}
      >
        {tr("Cách chia mặc định", "Default split")}
      </button>
      <p className="text-xs text-muted">
        {tr(
          "Phân phối tam giác: đội vốn từ −10% đến mức xấu nhất; lưu lượng từ +20% đến mức thiếu xấu nhất; mức giảm khoảng cách từ −25% đến +10% so với dự báo; nếu chậm, chậm 1 năm (2/3) hoặc 2 năm (1/3). Các tham số rủi ro là để thử, không lấy từ một dự án thật. Tỷ trọng ba tỉnh tự chuẩn hóa về 100%.",
          "Triangular distributions: overrun from −10% to the worst case; trade from +20% to the worst shortfall; fall in distance from −25% to +10% of forecast; if delayed, by one year (2/3) or two (1/3). The risk parameters are for experimenting, not from a real project. The three provinces' shares are rescaled to 100%.",
        )}
      </p>
    </div>
  );
}
