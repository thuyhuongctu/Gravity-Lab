import { useMemo, useState } from "react";
import {
  DEFAULT_FTA,
  ECON,
  FTAS,
  N,
  T,
  TRUE_GAMMA,
  YEARS,
  estimateAll,
  ftaPct,
  monteCarlo,
  panelCSV,
  panelDo,
  simulate,
  type FtaSettings,
  type McRow,
  type SpecId,
} from "@/sim/fta";
import { fmt, tr } from "@/lib/prefs";
import { usePrefs } from "@/lib/use-prefs";

export function useFtaState() {
  const [s, setS] = useState<FtaSettings>(DEFAULT_FTA);
  const [mc, setMc] = useState<{ key: string; rows: McRow[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<FtaSettings>) => setS((cur) => ({ ...cur, ...patch }));
  const key = `${s.beta}|${s.endo}|${s.zeros}|${s.noise}`;
  const runMc = () => {
    setBusy(true);
    // Let the button repaint before the fifty re-estimations.
    window.setTimeout(() => {
      setMc({ key, rows: monteCarlo(s, 50) });
      setBusy(false);
    }, 30);
  };
  return { s, set, mc: mc && mc.key === key ? mc.rows : null, runMc, busy };
}

export type FtaState = ReturnType<typeof useFtaState>;

const SPECS: Array<{
  id: SpecId;
  vi: string;
  en: string;
  /** Multilateral resistance, zeros kept, endogeneity handled. */
  has: [boolean, boolean, boolean];
}> = [
  {
    id: "naive",
    vi: "OLS ngây thơ: ln GDP, ln D, FTA",
    en: "Naive OLS: ln GDP, ln D, FTA",
    has: [false, false, false],
  },
  {
    id: "olsfe",
    vi: "OLS + hiệu ứng cố định xuất–năm, nhập–năm",
    en: "OLS + exporter-time, importer-time effects",
    has: [true, false, false],
  },
  {
    id: "ppmlfe",
    vi: "PPML + hiệu ứng cố định xuất–năm, nhập–năm",
    en: "PPML + exporter-time, importer-time effects",
    has: [true, true, false],
  },
  {
    id: "pair",
    vi: "PPML + xuất–năm, nhập–năm và cặp nước",
    en: "PPML + exporter-time, importer-time and pair effects",
    has: [true, true, true],
  },
];

const FEATURES: Array<[string, string]> = [
  ["Sức cản đa phương", "Multilateral resistance"],
  ["Giữ số 0", "Keeps zeros"],
  ["Xử lý nội sinh", "Handles endogeneity"],
];

function pct(n: number): string {
  return `${n > 0 ? "+" : ""}${fmt(n, 0)}%`;
}

export function FtaStage({ f }: { f: FtaState }) {
  usePrefs();
  const panel = useMemo(() => simulate(f.s), [f.s]);
  const res = useMemo(() => estimateAll(panel), [panel]);
  const zeros = panel.filter((o) => o.trade === 0).length;
  const lo = Math.min(
    0,
    f.s.beta,
    ...res.map((r) => r.beta - 1.96 * r.se),
    ...(f.mc ?? []).map((m) => m.mean - m.sd),
  );
  const hi = Math.max(
    f.s.beta,
    ...res.map((r) => r.beta + 1.96 * r.se),
    ...(f.mc ?? []).map((m) => m.mean + m.sd),
  );
  const span = hi - lo || 1;
  const X = (v: number) => `${((v - lo) / span) * 100}%`;
  const pair = res.find((r) => r.id === "pair")!;

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div>
        <p className="kicker text-amber-2">
          {tr(
            "Gravity cấu trúc · Đánh giá FTA · KT793",
            "Structural gravity · Evaluating an FTA · KT793",
          )}
        </p>
        <h3 className="mt-1 font-serif text-xl text-paper">
          {tr(
            "Cách ước lượng nào tìm lại được tác động thật của một FTA?",
            "Which estimator recovers the true effect of an FTA?",
          )}
        </h3>
        <p className="mt-2 text-sm text-mist">
          {tr(
            "Phương trình gravity cấu trúc: Xᵢⱼₜ = exp(πᵢₜ + χⱼₜ + μᵢⱼ + β·FTAᵢⱼₜ)·εᵢⱼₜ. πᵢₜ và χⱼₜ là hiệu ứng cố định nước xuất khẩu–năm và nước nhập khẩu–năm, gánh quy mô GDP và sức cản đa phương; μᵢⱼ là hiệu ứng cố định cặp nước, gánh khoảng cách, biên giới và mọi «ái lực» không quan sát được giữa hai nước. Ở đây dữ liệu được mô phỏng nên β thật đã biết: hãy xem cách nào tìm lại được nó.",
            "The structural gravity equation: Xᵢⱼₜ = exp(πᵢₜ + χⱼₜ + μᵢⱼ + β·FTAᵢⱼₜ)·εᵢⱼₜ. πᵢₜ and χⱼₜ are exporter-time and importer-time fixed effects that absorb GDP and multilateral resistance; μᵢⱼ is a pair fixed effect that absorbs distance, borders and every unobserved «affinity» between two countries. The data here are simulated, so the true β is known: see which method recovers it.",
          )}
        </p>
      </div>

      <p className="noir-card rounded-[22px] px-4 py-3 text-sm text-paper">
        {tr(
          `Dữ liệu mô phỏng, không phải số liệu thật: ${N} nền kinh tế (VN và A–G), ${T} kỳ ${YEARS[0]}–${YEARS[T - 1]}, ${FTAS.length} FTA ký vào các kỳ khác nhau, ${zeros} dòng bằng 0. β thật = ${fmt(f.s.beta, 2)}, tức FTA làm thương mại giữa hai thành viên ${pct(ftaPct(f.s.beta))}.`,
          `Simulated data, not real figures: ${N} economies (VN and A–G), ${T} periods ${YEARS[0]}–${YEARS[T - 1]}, ${FTAS.length} FTAs signed in different periods, ${zeros} zero flows. True β = ${fmt(f.s.beta, 2)}, so the FTA changes trade between members by ${pct(ftaPct(f.s.beta))}.`,
        )}
      </p>

      <div className="noir-card rounded-[22px] px-4 py-3.5">
        <p className="text-xs text-mist">
          {tr(
            "Hệ số FTA ước lượng, khoảng tin cậy 95% (sai số chuẩn cụm theo cặp nước). Vạch đứt: β thật.",
            "Estimated FTA coefficient, 95% confidence interval (standard errors clustered by pair). Dashed line: true β.",
          )}
          {f.mc
            ? tr(
                " Thanh mờ: trung bình ± độ lệch chuẩn qua 50 bộ dữ liệu.",
                " Shaded bar: mean ± standard deviation over 50 datasets.",
              )
            : ""}
        </p>
        <ul className="mt-3 flex flex-col gap-4">
          {SPECS.map((sp, n) => {
            const r = res.find((x) => x.id === sp.id)!;
            const m = f.mc?.find((x) => x.id === sp.id);
            return (
              <li key={sp.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm text-paper">
                  <span>
                    {n + 1}. {tr(sp.vi, sp.en)}
                  </span>
                  <span className="tabular-nums">
                    {tr("ước lượng", "estimate")} {fmt(r.beta, 2)} (SE {fmt(r.se, 2)}) · n = {r.n}
                  </span>
                </div>
                <div className="relative mt-1.5 h-5" aria-hidden="true">
                  <span className="noir-track absolute inset-x-0 top-2 h-1 rounded-full" />
                  {m ? (
                    <span
                      className="absolute top-1 h-3 rounded-full bg-amber-2/30"
                      style={{ left: X(m.mean - m.sd), width: `${((2 * m.sd) / span) * 100}%` }}
                    />
                  ) : null}
                  <span
                    className="absolute top-0 h-5 border-l-2 border-dashed border-amber-2"
                    style={{ left: X(f.s.beta) }}
                  />
                  <span
                    className={
                      "absolute top-[9px] h-0.5 " + (sp.id === "pair" ? "bg-teal-2" : "bg-clay")
                    }
                    style={{
                      left: X(r.beta - 1.96 * r.se),
                      width: `${((2 * 1.96 * r.se) / span) * 100}%`,
                    }}
                  />
                  <span
                    className={
                      "absolute top-1 size-3 -translate-x-1/2 rounded-full " +
                      (sp.id === "pair" ? "bg-teal-2" : "bg-clay")
                    }
                    style={{ left: X(r.beta) }}
                  />
                </div>
                <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-mist">
                  {FEATURES.map(([vi, en], k) => (
                    <span key={vi}>
                      {sp.has[k] ? "✓" : "✗"} {tr(vi, en)}
                    </span>
                  ))}
                  {m ? (
                    <span className="text-amber-2">
                      {tr(
                        `Trung bình 50 lần: ${fmt(m.mean, 2)}`,
                        `Mean of 50 runs: ${fmt(m.mean, 2)}`,
                      )}
                    </span>
                  ) : null}
                </p>
              </li>
            );
          })}
        </ul>
        <div className="mt-2 flex justify-between text-xs tabular-nums text-mist">
          <span>{fmt(lo, 2)}</span>
          <span>{fmt(hi, 2)}</span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="noir-card rounded-[22px] px-4 py-3.5">
          <p className="text-xs text-mist">{tr("Đọc kết quả mô hình 4", "Reading Model 4")}</p>
          <p className="glow-teal mt-1 font-serif text-3xl text-teal-2">{pct(ftaPct(pair.beta))}</p>
          <p className="mt-1 text-sm text-mist">
            {tr(
              `(e^${fmt(pair.beta, 2)} − 1) × 100: thương mại giữa hai thành viên sau khi FTA có hiệu lực, so với khi chưa có, giữ nguyên mọi thứ khác (hiệu ứng từng phần). Con số thật là ${pct(ftaPct(f.s.beta))}.`,
              `(e^${fmt(pair.beta, 2)} − 1) × 100: trade between the members once the FTA is in force, against without it, everything else held fixed (a partial effect). The true figure is ${pct(ftaPct(f.s.beta))}.`,
            )}
          </p>
        </div>
        <div className="noir-card rounded-[22px] px-4 py-3.5">
          <p className="text-xs text-mist">
            {tr("Vì sao các cách kia lệch", "Why the others miss")}
          </p>
          <p className="mt-1 text-sm text-mist">
            {tr(
              `Các cặp ký FTA vốn đã buôn bán nhiều hơn (nội sinh = ${fmt(f.s.endo, 2)}): không có hiệu ứng cố định cặp nước, mô hình gán phần «ái lực» sẵn có ấy cho FTA (Baier & Bergstrand, 2007). Mô hình 1 còn bỏ sức cản đa phương và các dòng bằng 0. Hệ số khoảng cách thật là ${fmt(TRUE_GAMMA, 1)}; mô hình 1 ước lượng ${fmt(res[0]!.gamma ?? 0, 2)}.`,
              `The pairs that sign FTAs already traded more (endogeneity = ${fmt(f.s.endo, 2)}): without pair fixed effects, the model credits that existing «affinity» to the FTA (Baier & Bergstrand, 2007). Model 1 also omits multilateral resistance and the zero flows. The true distance coefficient is ${fmt(TRUE_GAMMA, 1)}; Model 1 estimates ${fmt(res[0]!.gamma ?? 0, 2)}.`,
            )}
          </p>
        </div>
      </div>

      <details className="noir-card rounded-[22px] px-4 py-3.5 text-sm text-mist">
        <summary className="min-h-11 cursor-pointer font-medium text-paper">
          {tr("Làm với số liệu thật cho Việt Nam", "Do it with real data for Vietnam")}
        </summary>
        <ol className="mt-2 flex list-decimal flex-col gap-1.5 ps-5">
          <li>
            {tr(
              "Dữ liệu: thương mại song phương có cả dòng nội địa (ITPD-E của USITC, hoặc UN Comtrade kèm sản xuất nội địa), biến gravity từ CEPII Gravity, ngày hiệu lực FTA từ cơ sở dữ liệu RTA của WTO. Dùng các năm cách nhau 3–5 năm (Yotov và cộng sự, 2016).",
              "Data: bilateral trade including domestic flows (USITC's ITPD-E, or UN Comtrade plus domestic production), gravity variables from CEPII Gravity, FTA entry dates from the WTO RTA database. Use years 3–5 years apart (Yotov et al., 2016).",
            )}
          </li>
          <li>
            {tr(
              "Tạo biến FTA cho từng hiệp định của Việt Nam. Ngày hiệu lực tham khảo, cần kiểm lại với cơ sở dữ liệu RTA của WTO: VJEPA 10/2009, VKFTA 12/2015, CPTPP 1/2019, EVFTA 8/2020, RCEP 1/2022.",
              "Build an FTA variable for each of Vietnam's agreements. Reference entry dates, to be checked against the WTO RTA database: VJEPA 10/2009, VKFTA 12/2015, CPTPP 1/2019, EVFTA 8/2020, RCEP 1/2022.",
            )}
          </li>
          <li>
            {tr(
              "Ước lượng mô hình 4 bằng ppmlhdfe (Correia và cộng sự, 2020), sai số chuẩn cụm theo cặp nước. Tệp .do ở bảng bên chạy đủ bốn mô hình trên dữ liệu mô phỏng này.",
              "Estimate Model 4 with ppmlhdfe (Correia et al., 2020), standard errors clustered by pair. The .do file in the side panel runs all four models on this simulated data.",
            )}
          </li>
          <li>
            {tr(
              "Bước tiếp theo cho luận văn: thêm biến trễ FTA để thấy tác động tăng dần theo giai đoạn cắt giảm thuế, và tính tác động cân bằng tổng thể lên phúc lợi (Anderson & Yotov, 2016).",
              "Next steps for a thesis: add FTA lags to see the effect build up with tariff phase-outs, and compute general-equilibrium welfare effects (Anderson & Yotov, 2016).",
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

export function FtaDock({
  f,
  save,
}: {
  f: FtaState;
  save: (name: string, data: string, type: string) => void;
}) {
  usePrefs();
  return (
    <div className="flex flex-col gap-3">
      <Slider
        label={tr("β thật: tác động của FTA", "True β: effect of the FTA")}
        value={f.s.beta}
        min={0}
        max={1.2}
        step={0.05}
        onChange={(beta) => f.set({ beta })}
      />
      <Slider
        label={tr(
          "Nội sinh: cặp ký FTA vốn đã gần nhau",
          "Endogeneity: FTA pairs were already close",
        )}
        value={f.s.endo}
        min={0}
        max={1.5}
        step={0.1}
        onChange={(endo) => f.set({ endo })}
      />
      <Slider
        label={tr("Tỷ lệ dòng thương mại bằng 0", "Share of zero trade flows")}
        value={f.s.zeros}
        min={0}
        max={0.4}
        step={0.05}
        onChange={(zeros) => f.set({ zeros })}
      />
      <Slider
        label={tr("Độ nhiễu (dòng nhỏ nhiễu hơn)", "Noise (small flows noisier)")}
        value={f.s.noise}
        min={0}
        max={1.5}
        step={0.1}
        onChange={(noise) => f.set({ noise })}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="noir-raise min-h-10 rounded-full px-3.5 text-sm"
          onClick={() => f.set({ seed: f.s.seed + 1 })}
        >
          {tr("Bộ dữ liệu khác", "Another dataset")}
        </button>
        <button
          type="button"
          className="noir-raise min-h-10 rounded-full px-3.5 text-sm"
          disabled={f.busy}
          onClick={f.runMc}
        >
          {f.busy ? tr("Đang chạy…", "Running…") : tr("Chạy 50 lần", "Run 50 times")}
        </button>
        <button
          type="button"
          className="noir-raise min-h-10 rounded-full px-3.5 text-sm"
          onClick={() => f.set(DEFAULT_FTA)}
        >
          {tr("Mặc định", "Defaults")}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="noir-raise min-h-10 rounded-full px-3.5 text-sm"
          onClick={() => save("fta_panel.csv", panelCSV(simulate(f.s), f.s), "text/csv")}
        >
          {tr("Tải dữ liệu .csv", "Download .csv")}
        </button>
        <button
          type="button"
          className="noir-raise min-h-10 rounded-full px-3.5 text-sm"
          onClick={() => save("fta_panel.do", panelDo(f.s), "text/plain")}
        >
          {tr("Tải mã Stata .do", "Download Stata .do")}
        </button>
      </div>
      <p className="text-xs text-muted">
        {tr(
          `Các nền kinh tế: ${ECON.join(", ")}. Mọi con số ở đây là mô phỏng để học phương pháp, không phải kết quả về FTA của Việt Nam. Kéo nội sinh về 0 để thấy mô hình 2 và 3 cũng đúng; bấm «Chạy 50 lần» để thấy mô hình nào lệch có hệ thống, mô hình nào chỉ dao động.`,
          `Economies: ${ECON.join(", ")}. Every figure here is simulated to teach the method; none is a result about Vietnam's FTAs. Drag endogeneity to 0 to see Models 2 and 3 come right too; press «Run 50 times» to see which models are systematically off and which only scatter.`,
        )}
      </p>
    </div>
  );
}
