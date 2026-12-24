import { useMemo, useState } from "react";
import { ECON, ftaPct, simulate } from "@/sim/fta";
import {
  DEFAULT_LAG,
  baselineFlows,
  fitLags,
  generalEquilibrium,
  lagDo,
  lagMonteCarlo,
  lagWorld,
  meanSd,
  members,
  scenarioPairs,
  newPartners,
  type LagMc,
  type LagSettings,
  type Scenario,
} from "@/sim/fta-ge";
import { fmt, tr } from "@/lib/prefs";
import { usePrefs } from "@/lib/use-prefs";

const REPS = 50;

export function useFtaGeState() {
  const [s, setS] = useState<LagSettings>(DEFAULT_LAG);
  const [mc, setMc] = useState<{ key: string; r: LagMc } | null>(null);
  const [busy, setBusy] = useState(false);
  const [sc, setSc] = useState<Scenario>({ kind: "new", partner: newPartners()[0]! });
  const [theta, setTheta] = useState(5);
  const key = JSON.stringify({ ...s, seed: 0 });
  const set = (p: Partial<LagSettings>) => setS((cur) => ({ ...cur, ...p }));
  const runMc = () => {
    setBusy(true);
    setTimeout(() => {
      setMc({ key, r: lagMonteCarlo(s, REPS) });
      setBusy(false);
    }, 30);
  };
  return {
    s,
    set,
    mc: mc && mc.key === key ? mc.r : null,
    busy,
    runMc,
    sc,
    setSc,
    theta,
    setTheta,
  };
}

export type FtaGeState = ReturnType<typeof useFtaGeState>;

function pct(x: number, digits = 1): string {
  const v = x * 100;
  const r = Number(Math.abs(v).toFixed(digits));
  if (r === 0) return `${fmt(0, digits)}%`;
  return `${v > 0 ? "+" : "−"}${fmt(r, digits)}%`;
}

function econName(i: number): string {
  return i === 0 ? tr("Việt Nam", "Vietnam") : ECON[i]!;
}

export function FtaGeStage({ g }: { g: FtaGeState }) {
  usePrefs();
  const { s } = g;
  const fit = useMemo(() => fitLags(simulate(lagWorld(s))), [s]);
  const X = useMemo(() => baselineFlows(), []);
  const beta = fit.withLag.total;
  const ge = useMemo(() => generalEquilibrium(X, g.sc, beta, g.theta), [X, g.sc, beta, g.theta]);
  const mem = members(g.sc);
  const truth = s.b0 + s.b1;
  const mcOnly = g.mc ? meanSd(g.mc.only) : null;
  const mcTot = g.mc ? meanSd(g.mc.total) : null;
  const scName =
    g.sc.kind === "new"
      ? tr(
          `Việt Nam ký FTA mới với ${econName(g.sc.partner)}`,
          `Vietnam signs a new FTA with ${econName(g.sc.partner)}`,
        )
      : tr("Việt Nam rút khỏi mọi FTA đang có", "Vietnam leaves all its FTAs");

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div>
        <p className="kicker text-amber-2">
          {tr(
            "Gravity cấu trúc · Trễ và cân bằng tổng thể · KT793",
            "Structural gravity · Lags and general equilibrium · KT793",
          )}
        </p>
        <h3 className="mt-1 font-serif text-xl text-paper">
          {tr(
            "FTA tác động bao lâu, và tới những ai?",
            "How long does an FTA take to work, and whom does it reach?",
          )}
        </h3>
        <p className="mt-2 text-sm text-mist">
          {tr(
            "Hệ số FTA trong mô hình 4 mới là tác động trực tiếp lên thương mại giữa hai thành viên. Chính sách cần biết thêm hai điều: thuế cắt dần theo lộ trình nên tác động đến dần; và khi hai nước buôn bán với nhau nhiều hơn, thương mại với các nước khác, giá cả và thu nhập cũng đổi theo.",
            "The FTA coefficient in model 4 is only the direct effect on trade between the two members. Policy needs two more things: tariffs are cut on a schedule, so the effect builds up; and when two countries trade more with each other, their trade with others, prices and incomes move too.",
          )}
        </p>
      </div>

      <div className="noir-card rounded-[22px] px-4 py-3 text-sm text-paper">
        {tr(
          "Dữ liệu mô phỏng, cùng thế giới 8 nền kinh tế của phần «Đánh giá FTA»; các nền kinh tế A–G là giả định.",
          "Simulated data, the same eight-economy world as «Evaluating FTAs»; economies A–G are fictional.",
        )}
      </div>

      <div className="noir-card overflow-x-auto rounded-[22px] px-4 py-3.5">
        <p className="text-sm font-medium text-paper">
          {tr("1. Tác động đến dần: biến trễ", "1. Phase-in: lags")}
        </p>
        <p className="mt-1 text-xs text-mist">
          {tr(
            `Thật: ${fmt(s.b0, 2)} khi FTA có hiệu lực, thêm ${fmt(s.b1, 2)} sau 4 năm; dài hạn ${fmt(truth, 2)} (thương mại giữa hai thành viên ${pct(ftaPct(truth) / 100, 0)}). PPML với hiệu ứng cố định xuất–năm, nhập–năm và cặp nước; sai số chuẩn cụm theo cặp.`,
            `True: ${fmt(s.b0, 2)} on entry, ${fmt(s.b1, 2)} more four years later; long run ${fmt(truth, 2)} (members' trade ${pct(ftaPct(truth) / 100, 0)}). PPML with exporter-time, importer-time and pair effects; SEs clustered by pair.`,
          )}
        </p>
        <table className="mt-2 w-full min-w-[30rem] text-sm tabular-nums">
          <thead className="text-xs text-mist">
            <tr>
              <th className="py-1 text-left font-medium">{tr("Mô hình", "Model")}</th>
              <th className="text-right font-medium">{tr("Khi có hiệu lực", "On entry")}</th>
              <th className="text-right font-medium">{tr("Sau 4 năm", "After 4 years")}</th>
              <th className="text-right font-medium">{tr("Dài hạn", "Long run")}</th>
              <th className="text-right font-medium">{tr(`TB ${REPS} lần`, `Mean of ${REPS}`)}</th>
            </tr>
          </thead>
          <tbody className="text-paper">
            <tr>
              <td className="py-1">{tr("Chỉ FTA cùng kỳ", "Current FTA only")}</td>
              <td className="text-right">—</td>
              <td className="text-right">—</td>
              <td className="text-right text-clay">
                {fmt(fit.only.b, 2)} ({fmt(fit.only.se, 2)})
              </td>
              <td className="text-right">{mcOnly ? fmt(mcOnly.mean, 2) : "·"}</td>
            </tr>
            <tr>
              <td className="py-1">{tr("FTA + trễ 4 năm", "FTA + 4-year lag")}</td>
              <td className="text-right">
                {fmt(fit.withLag.b0, 2)} ({fmt(fit.withLag.se0, 2)})
              </td>
              <td className="text-right">
                {fmt(fit.withLag.b1, 2)} ({fmt(fit.withLag.se1, 2)})
              </td>
              <td className="text-right text-teal-2">
                {fmt(fit.withLag.total, 2)} ({fmt(fit.withLag.seTotal, 2)})
              </td>
              <td className="text-right">{mcTot ? fmt(mcTot.mean, 2) : "·"}</td>
            </tr>
            <tr className="text-mist">
              <td className="py-1">{tr("Giá trị thật", "True value")}</td>
              <td className="text-right">{fmt(s.b0, 2)}</td>
              <td className="text-right">{fmt(s.b1, 2)}</td>
              <td className="text-right">{fmt(truth, 2)}</td>
              <td className="text-right">{fmt(truth, 2)}</td>
            </tr>
          </tbody>
        </table>
        <p className="mt-2 text-sm text-mist">
          {tr(
            "Chỉ có biến cùng kỳ thì hệ số là một trung bình lẫn giữa tác động ban đầu và tác động đầy đủ, nên thường thấp hơn tác động dài hạn. Thêm biến trễ rồi cộng hai hệ số (lincom trong Stata) để có tác động dài hạn kèm sai số chuẩn. Bấm «Chạy 50 lần» để thấy độ lệch có hệ thống, không phải do một bộ dữ liệu.",
            "With the current dummy only, the coefficient mixes the initial and the full effect, so it usually falls short of the long run. Add the lag, then sum the two (lincom in Stata) for the long-run effect with its standard error. Press «Run 50 times» to see the bias is systematic, not one dataset's luck.",
          )}
        </p>
      </div>

      <div className="noir-card overflow-x-auto rounded-[22px] px-4 py-3.5">
        <p className="text-sm font-medium text-paper">
          {tr("2. Ba bậc tác động: ", "2. Three levels of effect: ")}
          {scName}
        </p>
        <p className="mt-1 text-xs text-mist">
          {tr(
            `Dùng hệ số dài hạn vừa ước lượng (${fmt(beta, 2)}) và θ = ${fmt(g.theta, 1)}. Thay đổi xuất khẩu ra nước ngoài của từng nền kinh tế; thu nhập thực ở cân bằng tổng thể đầy đủ. Tô đậm: thành viên của các FTA thay đổi.`,
            `Uses the long-run coefficient just estimated (${fmt(beta, 2)}) and θ = ${fmt(g.theta, 1)}. Change in each economy's exports abroad; real income in full general equilibrium. Bold: members of the FTAs that change.`,
          )}
        </p>
        {(() => {
          const pr = scenarioPairs(g.sc)[0]!;
          const a = pr.a;
          const b = pr.b;
          return (
            <p className="mt-2 text-sm text-paper">
              {tr(
                `Dòng xuất khẩu ${econName(a)} → ${econName(b)}: `,
                `Exports ${econName(a)} → ${econName(b)}: `,
              )}
              {tr("trực tiếp", "direct")}{" "}
              <span className="tabular-nums">{pct(Math.exp(pr.d * beta) - 1, 0)}</span>
              {" · "}
              {tr("có điều kiện", "conditional")}{" "}
              <span className="tabular-nums">{pct(ge.xhatCond[a]![b]! - 1, 0)}</span>
              {" · "}
              {tr("đầy đủ", "full")}{" "}
              <span className="tabular-nums">{pct(ge.xhatFull[a]![b]! - 1, 0)}</span>
              {g.sc.kind === "remove"
                ? tr(" (một trong bốn FTA)", " (one of four FTAs)")
                : ""}.{" "}
              <span className="text-mist">
                {tr(
                  "Bảng dưới là tổng xuất khẩu ra nước ngoài, nên nhỏ hơn nhiều khi đối tác chỉ chiếm một phần nhỏ.",
                  "The table below is total exports abroad, so it is much smaller when the partner takes only a small share.",
                )}
              </span>
            </p>
          );
        })()}
        <table className="mt-2 w-full min-w-[34rem] text-sm tabular-nums">
          <thead className="text-xs text-mist">
            <tr>
              <th className="py-1 text-left font-medium">{tr("Nền kinh tế", "Economy")}</th>
              <th className="text-right font-medium">{tr("Trực tiếp", "Direct")}</th>
              <th className="text-right font-medium">
                {tr("CBTT có điều kiện", "Conditional GE")}
              </th>
              <th className="text-right font-medium">{tr("CBTT đầy đủ", "Full GE")}</th>
              <th className="text-right font-medium">{tr("Thu nhập thực", "Real income")}</th>
            </tr>
          </thead>
          <tbody>
            {ECON.map((_, i) => (
              <tr key={i} className={mem.has(i) ? "font-semibold text-paper" : "text-mist"}>
                <td className="py-0.5">{econName(i)}</td>
                <td className="text-right">{pct(ge.exportsPartial[i]!, 2)}</td>
                <td className="text-right">{pct(ge.exportsCond[i]!, 2)}</td>
                <td className="text-right">{pct(ge.exportsFull[i]!, 2)}</td>
                <td
                  className={
                    "text-right " +
                    (ge.welfare[i]! > 0 ? "text-teal-2" : ge.welfare[i]! < 0 ? "text-clay" : "")
                  }
                >
                  {pct(ge.welfare[i]!, 2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="noir-card rounded-[22px] px-4 py-3.5 text-sm text-mist">
          <p className="text-xs">{tr("Trực tiếp", "Direct")}</p>
          <p className="mt-1">
            {tr(
              "Chỉ dòng thương mại giữa các thành viên đổi, đúng bằng e^β − 1. Nước ngoài hiệp định đứng yên. Đây là con số hay được trích, nhưng chưa phải tác động thật.",
              "Only trade between members changes, by exactly e^β − 1. Non-members stand still. This is the number usually quoted, but not yet the real effect.",
            )}
          </p>
        </div>
        <div className="noir-card rounded-[22px] px-4 py-3.5 text-sm text-mist">
          <p className="text-xs">{tr("CBTT có điều kiện", "Conditional GE")}</p>
          <p className="mt-1">
            {tr(
              "Giữ nguyên sản lượng, giải lại sức cản đa phương. Thành viên mua của nhau nhiều hơn nên mua của người khác ít đi: thương mại bị chuyển hướng, nước ngoài hiệp định mất thị phần, và tác động lên thành viên nhỏ hơn mức trực tiếp. Rút khỏi FTA thì ngược lại: nước ngoài hiệp định được lợi.",
              "Outputs held, multilateral resistances re-solved. Members buy more from each other and so less from others: trade is diverted, non-members lose market share, and the effect on members is smaller than the direct one. Leaving an FTA works the other way: non-members gain.",
            )}
          </p>
        </div>
        <div className="noir-card rounded-[22px] px-4 py-3.5 text-sm text-mist">
          <p className="text-xs">{tr("CBTT đầy đủ", "Full GE")}</p>
          <p className="mt-1">
            {tr(
              "Giá xuất xưởng và thu nhập cũng điều chỉnh. Thu nhập thực đổi theo λ̂^(−1/θ), với λ là tỷ trọng chi tiêu cho hàng trong nước (Arkolakis và cộng sự, 2012): mở cửa hơn thì giàu hơn, nhưng mức lợi thường nhỏ so với mức tăng thương mại.",
              "Factory-gate prices and incomes adjust too. Real income changes by λ̂^(−1/θ), λ being the share spent on home goods (Arkolakis et al., 2012): more openness, more income, but the gain is usually small next to the rise in trade.",
            )}
          </p>
        </div>
      </div>

      <details className="noir-card rounded-[22px] px-4 py-3.5 text-sm text-mist">
        <summary className="cursor-pointer text-paper">
          {tr("Làm với số liệu thật", "With real data")}
        </summary>
        <ol className="mt-2 list-decimal space-y-1 ps-5">
          <li>
            {tr(
              "Dùng bảng dữ liệu cách 4 năm như phần «Đánh giá FTA». Tạo biến trễ: sort pair_id year, rồi by pair_id: gen fta_lag4 = fta[_n-1]. Tệp .do ở bảng bên chạy được trên dữ liệu tải từ phần đó.",
              "Use a panel four years apart, as in «Evaluating FTAs». Make the lag: sort pair_id year, then by pair_id: gen fta_lag4 = fta[_n-1]. The .do file in the side panel runs on the data downloaded there.",
            )}
          </li>
          <li>
            {tr(
              "ppmlhdfe trade fta fta_lag4, absorb(exp_time imp_time pair_id) cluster(pair_id), rồi lincom fta + fta_lag4 cho tác động dài hạn. Có thể thêm trễ 8 năm và kiểm tra «tác động trước» (biến FTA của kỳ sau) để xem có nội sinh không.",
              "ppmlhdfe trade fta fta_lag4, absorb(exp_time imp_time pair_id) cluster(pair_id), then lincom fta + fta_lag4 for the long run. You can add an eight-year lag and a lead (next period's FTA) to test for anticipation or endogeneity.",
            )}
          </li>
          <li>
            {tr(
              "Phần cân bằng tổng thể cần dòng thương mại trong nước (sản lượng trừ xuất khẩu), như ITPD-E cung cấp. Yotov và cộng sự (2016, chương 2) hướng dẫn từng bước bằng Stata; θ (độ co giãn thương mại) là tham số phải chọn và nên thử nhiều mức.",
              "The general-equilibrium part needs domestic trade flows (output minus exports), as ITPD-E provides. Yotov et al. (2016, ch. 2) walk through it in Stata; θ (the trade elasticity) is a parameter to choose, so try several values.",
            )}
          </li>
        </ol>
      </details>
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

export function FtaGeDock({
  g,
  save,
}: {
  g: FtaGeState;
  save: (name: string, data: string, type: string) => void;
}) {
  usePrefs();
  const scValue = g.sc.kind === "new" ? `new-${g.sc.partner}` : "remove";
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium">{tr("1. Biến trễ", "1. Lags")}</p>
      <Slider
        label={tr("Tác động khi có hiệu lực", "Effect on entry")}
        value={g.s.b0}
        min={0}
        max={0.8}
        step={0.05}
        onChange={(b0) => g.set({ b0 })}
      />
      <Slider
        label={tr("Thêm sau 4 năm", "Extra after 4 years")}
        value={g.s.b1}
        min={0}
        max={0.8}
        step={0.05}
        onChange={(b1) => g.set({ b1 })}
      />
      <Slider
        label={tr("Độ nhiễu", "Noise")}
        value={g.s.noise}
        min={0}
        max={1.5}
        step={0.1}
        onChange={(noise) => g.set({ noise })}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="noir-raise min-h-10 rounded-full px-3.5 text-sm"
          onClick={() => g.set({ seed: g.s.seed + 1 })}
        >
          {tr("Bộ dữ liệu khác", "Another dataset")}
        </button>
        <button
          type="button"
          className="noir-raise min-h-10 rounded-full px-3.5 text-sm"
          disabled={g.busy}
          onClick={g.runMc}
        >
          {g.busy ? tr("Đang chạy…", "Running…") : tr("Chạy 50 lần", "Run 50 times")}
        </button>
        <button
          type="button"
          className="noir-raise min-h-10 rounded-full px-3.5 text-sm"
          onClick={() => save("fta_lags.do", lagDo(g.s), "text/plain")}
        >
          {tr("Tải mã Stata .do", "Download Stata .do")}
        </button>
      </div>
      <p className="mt-2 text-sm font-medium">
        {tr("2. Kịch bản chính sách", "2. Policy scenario")}
      </p>
      <label className="block text-sm">
        <span className="sr-only">{tr("Kịch bản", "Scenario")}</span>
        <select
          className="noir-track min-h-11 w-full rounded-full px-4 text-ink"
          value={scValue}
          aria-label={tr("Kịch bản", "Scenario")}
          onChange={(e) => {
            const v = e.target.value;
            g.setSc(
              v === "remove" ? { kind: "remove" } : { kind: "new", partner: Number(v.slice(4)) },
            );
          }}
        >
          {newPartners().map((p) => (
            <option key={p} value={`new-${p}`}>
              {tr(`FTA mới: Việt Nam – ${econName(p)}`, `New FTA: Vietnam – ${econName(p)}`)}
            </option>
          ))}
          <option value="remove">
            {tr("Việt Nam rút khỏi mọi FTA", "Vietnam leaves all its FTAs")}
          </option>
        </select>
      </label>
      <Slider
        label={tr("θ: độ co giãn thương mại", "θ: trade elasticity")}
        value={g.theta}
        min={2}
        max={10}
        step={0.5}
        onChange={(t) => g.setTheta(t)}
      />
      <p className="text-xs text-muted">
        {tr(
          "θ là tham số giảng dạy, không phải ước lượng: θ lớn thì cùng một mức tăng thương mại ứng với mức lợi thu nhập nhỏ hơn. Cân bằng tổng thể giải bằng đại số «hat» (Dekle, Eaton & Kortum, 2007) trên thế giới mô phỏng ở kỳ cuối, thương mại cân bằng.",
          "θ is a teaching parameter, not an estimate: with a larger θ the same rise in trade means a smaller income gain. General equilibrium is solved by exact hat algebra (Dekle, Eaton & Kortum, 2007) on the simulated world in its last period, with balanced trade.",
        )}
      </p>
    </div>
  );
}
