import { useMemo, useState } from "react";
import {
  NE,
  PARTNER_IDS,
  PASS,
  ROUNDS,
  RULES,
  autoplay,
  canPlay,
  canStudy,
  deepGain,
  depthWith,
  gravityPlayer,
  isOver,
  nearPlayer,
  newGame,
  play,
  pull,
  score,
  sizePlayer,
  stars,
  study,
  type Action,
  type Game,
} from "@/sim/fta-game";
import { fmt, fmtInt, tr } from "@/lib/prefs";
import { usePrefs } from "@/lib/use-prefs";

/** A clear first game: the largest, the nearest and the best partner are three different ones. */
const FIRST_WORLD = 4;

export function useFtaGameState() {
  const [game, setGame] = useState<Game>(() => newGame(FIRST_WORLD));
  const [pick, setPick] = useState(1);
  const start = (seed: number) => {
    setGame(newGame(seed));
    setPick(1);
  };
  return { game, setGame, pick, setPick, start };
}

export type FtaGameState = ReturnType<typeof useFtaGameState>;

const PARTNERS = Array.from({ length: NE - 1 }, (_, k) => k + 1);
const id = (j: number) => PARTNER_IDS[j]!;

function signed(x: number, digits = 2): string {
  const v = Math.abs(x) < 0.5 * Math.pow(10, -digits) ? 0 : x;
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${fmt(Math.abs(v), digits)}`;
}

function depthName(g: Game, j: number): string {
  const d = depthWith(g, j);
  return d === "deep" ? tr("FTA sâu", "Deep FTA") : d ? tr("FTA nông", "Shallow FTA") : "—";
}

function actionName(a: Action): string {
  if (a.kind === "hold") return tr("Tham vấn trong nước", "Consult at home");
  if (a.kind === "upgrade")
    return tr(`Nâng cấp với ${id(a.partner)}`, `Upgrade with ${id(a.partner)}`);
  return a.depth === "deep"
    ? tr(`FTA sâu với ${id(a.partner)}`, `Deep FTA with ${id(a.partner)}`)
    : tr(`FTA nông với ${id(a.partner)}`, `Shallow FTA with ${id(a.partner)}`);
}

function WorldMap({ s }: { s: FtaGameState }) {
  const { game: g, pick } = s;
  const E = g.world.econ;
  const line = (a: number, b: number) => ({ x1: E[a]!.x, y1: E[a]!.y, x2: E[b]!.x, y2: E[b]!.y });
  return (
    <svg
      viewBox="0 0 340 270"
      className="mx-auto w-full max-w-lg"
      role="img"
      aria-label={tr(
        "Bản đồ: nước bạn ở giữa, bảy đối tác xung quanh, vòng tròn theo GDP",
        "Map: your country in the middle, seven partners around it, circles by GDP",
      )}
    >
      {g.world.rivals
        .filter((v) => g.round >= v.round - 1)
        .map((v) => (
          <line
            key={`${v.a}-${v.b}`}
            {...line(v.a, v.b)}
            stroke="currentColor"
            className="text-clay"
            strokeWidth={2}
            strokeDasharray={g.round > v.round ? undefined : "4 4"}
          />
        ))}
      {PARTNERS.filter((j) => depthWith(g, j)).map((j) => (
        <line
          key={j}
          {...line(0, j)}
          stroke="currentColor"
          className="text-teal-2"
          strokeWidth={depthWith(g, j) === "deep" ? 5 : 2.5}
        />
      ))}
      {E.map((e, j) => {
        const r = 8 + Math.sqrt(e.gdp) * 0.55;
        return (
          <g
            key={j}
            onClick={j ? () => s.setPick(j) : undefined}
            className={j ? "cursor-pointer" : undefined}
          >
            {j ? <circle cx={e.x} cy={e.y} r={Math.max(r, 24)} fill="transparent" /> : null}
            <circle
              cx={e.x}
              cy={e.y}
              r={r}
              fill="currentColor"
              className={j ? "text-teal-2" : "text-amber-2"}
              opacity={0.35}
            />
            <circle
              cx={e.x}
              cy={e.y}
              r={r}
              fill="none"
              stroke="currentColor"
              className={j === pick || !j ? "text-amber-2" : "text-mist"}
              strokeWidth={j === pick ? 3 : 1}
            />
            <text
              x={e.x}
              y={e.y + 4}
              textAnchor="middle"
              fontSize={j ? 13 : 10}
              fontWeight={600}
              fill="currentColor"
              className="text-paper"
            >
              {j ? id(j) : tr("Bạn", "You")}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function News({ g }: { g: Game }) {
  const items = g.world.rivals.filter((v) => g.round === v.round - 1 || g.round === v.round);
  if (isOver(g) || !items.length) return null;
  return (
    <div className="noir-card rounded-[22px] px-4 py-3 text-sm text-paper">
      {items.map((v) => (
        <p key={v.round}>
          {g.round < v.round
            ? tr(
                `Tin: ${id(v.a)} và ${id(v.b)} đang đàm phán, sẽ ký FTA sâu ở lượt ${v.round}.`,
                `News: ${id(v.a)} and ${id(v.b)} are negotiating and will sign a deep FTA in round ${v.round}.`,
              )
            : tr(
                `Tin: ${id(v.a)} và ${id(v.b)} ký FTA sâu trong lượt này. Từ lượt sau, một phần thương mại của bạn sẽ chuyển sang họ.`,
                `News: ${id(v.a)} and ${id(v.b)} sign a deep FTA this round. From the next round, part of your trade diverts to them.`,
              )}
        </p>
      ))}
    </div>
  );
}

const act = "min-h-11 rounded-full px-4 text-sm disabled:opacity-45";

function Decision({ s }: { s: FtaGameState }) {
  const { game: g, pick } = s;
  const e = g.world.econ[pick]!;
  const depth = depthWith(g, pick);
  const known = g.studied[pick];
  const go = (a: Action) => s.setGame(play(g, a));
  const options: Array<{ a: Action; cost: number }> = depth
    ? depth === "shallow"
      ? [{ a: { kind: "upgrade", partner: pick }, cost: RULES.cost.upgrade }]
      : []
    : [
        { a: { kind: "sign", partner: pick, depth: "deep" }, cost: RULES.cost.deep },
        { a: { kind: "sign", partner: pick, depth: "shallow" }, cost: RULES.cost.shallow },
      ];
  return (
    <div className="noir-card rounded-[22px] px-4 py-3.5">
      <div
        role="group"
        aria-label={tr("Đối tác", "Partner")}
        className="grid max-w-sm grid-cols-7 gap-1"
      >
        {PARTNERS.map((j) => (
          <button
            key={j}
            type="button"
            aria-pressed={j === pick}
            aria-label={tr(`Đối tác ${id(j)}`, `Partner ${id(j)}`)}
            className={
              "mx-auto aspect-square w-full max-w-11 rounded-full text-sm " +
              (j === pick ? "pill-on" : "noir-raise text-paper")
            }
            onClick={() => s.setPick(j)}
          >
            {id(j)}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-paper">
        <span className="font-medium">{tr(`Đối tác ${id(pick)}`, `Partner ${id(pick)}`)}</span>
        {tr(
          `: GDP ${fmtInt(e.gdp)} tỷ USD, cách ${fmtInt(g.world.dist[0]![pick]!)} km.`,
          `: GDP $${fmtInt(e.gdp)} billion, ${fmtInt(g.world.dist[0]![pick]!)} km away.`,
        )}{" "}
        {depth ? `${depthName(g, pick)}. ` : ""}
        {known !== undefined
          ? tr(
              `Nghiên cứu: FTA sâu đem lại ${signed(known)}% thu nhập thực về dài hạn.`,
              `Study: a deep FTA brings ${signed(known)}% real income in the long run.`,
            )
          : ""}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map(({ a, cost }) => (
          <button
            key={actionName(a)}
            type="button"
            className={`${act} pill-on`}
            disabled={!canPlay(g, a)}
            onClick={() => go(a)}
          >
            {actionName(a)} (−{cost})
          </button>
        ))}
        <button
          type="button"
          className={`${act} noir-raise text-paper`}
          onClick={() => go({ kind: "hold" })}
        >
          {actionName({ kind: "hold" })} (+{RULES.hold})
        </button>
        {known === undefined ? (
          <button
            type="button"
            className={`${act} noir-raise text-paper`}
            disabled={!canStudy(g, pick)}
            onClick={() => s.setGame(study(g, pick))}
          >
            {tr(`Nghiên cứu ${id(pick)}`, `Study ${id(pick)}`)} (−{RULES.study})
          </button>
        ) : null}
      </div>
      <p className="mt-2 text-xs text-mist">
        {tr(
          `Số trong ngoặc là điểm ủng hộ. Ký, nâng cấp hoặc tham vấn thì hết lượt; nghiên cứu thì không. Ủng hộ không được xuống dưới ${RULES.floor}.`,
          `Numbers in brackets are support points. Signing, upgrading or consulting ends the round; a study does not. Support may not fall below ${RULES.floor}.`,
        )}
      </p>
    </div>
  );
}

function Result({ s }: { s: FtaGameState }) {
  const g = s.game;
  const seed = g.world.seed;
  const ref = useMemo(
    () => ({
      gravity: score(autoplay(seed, gravityPlayer)),
      size: score(autoplay(seed, sizePlayer)),
      near: score(autoplay(seed, nearPlayer)),
    }),
    [seed],
  );
  const table = useMemo(
    () =>
      PARTNERS.map((j) => ({ j, pull: pull(g.world, j), gain: deepGain(g.world, j) })).sort(
        (a, b) => b.gain - a.gain,
      ),
    [g.world],
  );
  const mine = score(g);
  const n = stars(mine, ref.gravity);
  const top = table[0]!;
  const firstTop = g.deals.find((d) => d.partner === top.j);
  const late = g.deals.filter((d) => d.round >= ROUNDS - 1).length;
  const E = g.world.econ;
  const D = g.world.dist[0]!;
  const largest = PARTNERS.reduce((a, j) => (E[j]!.gdp > E[a]!.gdp ? j : a));
  const nearest = PARTNERS.reduce((a, j) => (D[j]! < D[a]! ? j : a));
  const maxPull = Math.max(...table.map((t) => t.pull));
  const rows: Array<[string, number]> = [
    [tr("Bạn", "You"), mine],
    [tr("Máy theo trọng lực: GDP / khoảng cách", "Gravity bot: GDP / distance"), ref.gravity],
    [tr("Máy chỉ nhìn GDP", "Size-only bot"), ref.size],
    [tr("Máy chỉ nhìn khoảng cách", "Distance-only bot"), ref.near],
  ];
  return (
    <div className="noir-card rounded-[22px] px-4 py-3.5" data-testid="fta-game-result">
      <p
        className="text-2xl text-amber-2"
        role="img"
        aria-label={tr(`${n} trên 3 sao`, `${n} of 3 stars`)}
      >
        {"★".repeat(n)}
        {"☆".repeat(3 - n)}
      </p>
      <p className="mt-1 font-serif text-lg text-paper">
        {n === 3
          ? tr("Bạn đàm phán ngang hoặc hơn máy trọng lực.", "You matched or beat the gravity bot.")
          : n === 2
            ? tr("Gần bằng máy trọng lực.", "Close to the gravity bot.")
            : n === 1
              ? tr("Có lợi, nhưng còn bỏ lỡ nhiều.", "A gain, with much left on the table.")
              : tr("Đứng ngoài cũng có giá.", "Staying out has a price too.")}
      </p>
      <table className="mt-3 w-full text-sm tabular-nums">
        <thead>
          <tr className="text-xs text-mist">
            <th className="py-1 text-left font-normal">{tr("Người chơi", "Player")}</th>
            <th className="ps-2 text-right font-normal">{tr("Điểm", "Score")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, v], k) => (
            <tr key={label} className={k ? "text-mist" : "font-medium text-paper"}>
              <td className="py-0.5">{label}</td>
              <td className="ps-2 text-right">{signed(v)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-xs text-mist">
        {tr(
          `Ba sao: bằng hoặc hơn máy trọng lực. Hai sao: từ ${fmtInt(PASS * 100)}% điểm của máy.`,
          `Three stars: match or beat the gravity bot. Two stars: at least ${fmtInt(PASS * 100)}% of its score.`,
        )}
      </p>

      <p className="mt-4 text-sm font-medium text-paper">
        {tr("Lực hút và lợi ích thật", "Pull and true gain")}
      </p>
      <table className="mt-1 w-full text-xs tabular-nums sm:text-sm">
        <thead>
          <tr className="text-xs text-mist">
            <th className="py-1 text-left font-normal">{tr("Đối tác", "Partner")}</th>
            <th className="ps-2 text-right font-normal">GDP</th>
            <th className="ps-2 text-right font-normal">Km</th>
            <th className="ps-2 text-right font-normal">{tr("Lực hút", "Pull")}</th>
            <th className="ps-2 text-right font-normal">{tr("Lợi ích", "Gain")}</th>
            <th className="ps-2 text-right font-normal">{tr("Bạn ký", "You signed")}</th>
          </tr>
        </thead>
        <tbody>
          {table.map((t) => {
            const d = g.deals.find((x) => x.partner === t.j);
            return (
              <tr key={t.j} className={d ? "text-paper" : "text-mist"}>
                <td className="py-0.5">{id(t.j)}</td>
                <td className="ps-2 text-right">{fmtInt(g.world.econ[t.j]!.gdp)}</td>
                <td className="ps-2 text-right">{fmtInt(g.world.dist[0]![t.j]!)}</td>
                <td className="ps-2 text-right">{fmtInt((100 * t.pull) / maxPull)}</td>
                <td className="ps-2 text-right">{signed(t.gain)}%</td>
                <td className="ps-2 text-right">
                  {d ? tr(`lượt ${d.round}`, `round ${d.round}`) : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-1 text-xs text-mist">
        {tr(
          "Lực hút = GDP / khoảng cách, đối tác mạnh nhất = 100. Lợi ích: thay đổi thu nhập thực dài hạn nếu chỉ ký FTA sâu với đối tác đó.",
          "Pull = GDP / distance, strongest partner = 100. Gain: long-run change in real income from a deep FTA with that partner alone.",
        )}
      </p>
      <ul className="mt-3 list-disc space-y-1 ps-5 text-sm text-paper">
        <li>
          {!firstTop
            ? tr(
                `Bạn không ký với ${id(top.j)}, đối tác đem lại nhiều nhất.`,
                `You never signed with ${id(top.j)}, the partner with the largest gain.`,
              )
            : firstTop.round > 1
              ? tr(
                  `Bạn ký với ${id(top.j)}, đối tác đem lại nhiều nhất, ở lượt ${firstTop.round}. Ký sớm hơn thì cộng được nhiều lượt hơn.`,
                  `You signed with ${id(top.j)}, the partner with the largest gain, in round ${firstTop.round}. Earlier would have counted for more rounds.`,
                )
              : tr(
                  `Bạn ký ngay lượt đầu với ${id(top.j)}, đối tác đem lại nhiều nhất.`,
                  `You signed with ${id(top.j)}, the partner with the largest gain, in the first round.`,
                )}
        </li>
        {late ? (
          <li>
            {tr(
              `Bạn ký ${late} lần trong hai lượt cuối: hiệp định chưa kịp phát huy hết.`,
              `You signed ${late} time(s) in the last two rounds: too late to phase in fully.`,
            )}
          </li>
        ) : null}
        <li>
          {tr(
            `Lớn nhất là ${id(largest)}, gần nhất là ${id(nearest)}, đem lại nhiều nhất là ${id(top.j)}. Quy mô phải chia cho khoảng cách.`,
            `The largest is ${id(largest)}, the nearest is ${id(nearest)}, the largest gain comes from ${id(top.j)}. Size has to be divided by distance.`,
          )}
        </li>
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={`${act} pill-on`} onClick={() => s.start(seed + 1)}>
          {tr("Thế giới mới", "New world")}
        </button>
        <button
          type="button"
          className={`${act} noir-raise text-paper`}
          onClick={() => s.start(seed)}
        >
          {tr("Chơi lại thế giới này", "Replay this world")}
        </button>
      </div>
    </div>
  );
}

export function FtaGameStage({ s }: { s: FtaGameState }) {
  usePrefs();
  const g = s.game;
  const over = isOver(g);
  const income = g.turns.at(-1)?.income ?? 0;
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div>
        <p className="kicker text-amber-2">{tr("Trò chơi · FTA · KT793", "Game · FTA · KT793")}</p>
        <h3 className="mt-1 font-serif text-xl text-paper">
          {tr(
            "Bàn đàm phán: ký với ai trước?",
            "The negotiating table: who do you sign with first?",
          )}
        </h3>
        <p className="mt-2 text-sm text-mist">
          {tr(
            `Bạn là trưởng đoàn đàm phán. Có ${ROUNDS} lượt, mỗi lượt một quyết định. Hãy nâng thu nhập thực của nước mình, càng sớm càng tốt.`,
            `You are the chief negotiator. You have ${ROUNDS} rounds, one decision each. Raise your country's real income, the sooner the better.`,
          )}
        </p>
      </div>

      <dl className="noir-card grid grid-cols-2 gap-x-4 gap-y-2 rounded-[22px] px-4 py-3 text-sm sm:grid-cols-4">
        {[
          [tr("Lượt", "Round"), over ? tr("Hết", "Over") : `${g.round}/${ROUNDS}`],
          [tr("Ủng hộ", "Support"), `${g.support}/100`],
          [tr("Thu nhập thực", "Real income"), `${signed(income)}%`],
          [tr("Điểm", "Score"), signed(score(g))],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-mist">{k}</dt>
            <dd className="text-lg tabular-nums text-paper">{v}</dd>
          </div>
        ))}
      </dl>

      <News g={g} />
      {over ? <Result s={s} /> : null}

      <div className="noir-card rounded-[22px] px-3 py-3">
        <WorldMap s={s} />
        <p className="px-1 text-xs text-mist">
          {tr(
            "Vòng tròn theo GDP. Xanh: FTA của bạn (dày là sâu). Đỏ: FTA giữa các nước khác (nét đứt là đang đàm phán).",
            "Circles scale with GDP. Teal: your FTAs (thick is deep). Red: FTAs among others (dashed: under negotiation).",
          )}
        </p>
      </div>
      {over ? null : <Decision s={s} />}

      {g.turns.length ? (
        <div className="noir-card rounded-[22px] px-4 py-3.5">
          <p className="text-sm font-medium text-paper">{tr("Nhật ký", "Log")}</p>
          <table className="mt-1 w-full text-xs tabular-nums sm:text-sm">
            <thead>
              <tr className="text-xs text-mist">
                <th className="py-1 text-left font-normal">{tr("Lượt", "Round")}</th>
                <th className="text-left font-normal">{tr("Quyết định", "Decision")}</th>
                <th className="ps-2 text-right font-normal">{tr("Thu nhập", "Income")}</th>
                <th className="ps-2 text-right font-normal">{tr("Ủng hộ", "Support")}</th>
              </tr>
            </thead>
            <tbody className="text-paper">
              {g.turns.map((t) => (
                <tr key={t.round}>
                  <td className="py-0.5">{t.round}</td>
                  <td>{actionName(t.action)}</td>
                  <td className="ps-2 text-right">{signed(t.income)}%</td>
                  <td className="ps-2 text-right">{t.support}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

export function FtaGameDock({ s }: { s: FtaGameState }) {
  usePrefs();
  const seed = s.game.world.seed;
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="font-medium">{tr("Luật chơi", "Rules")}</p>
      <ul className="list-disc space-y-1.5 ps-5 text-muted">
        <li>
          {tr(
            "Hiệp định có độ trễ: lượt ký chưa có tác dụng, lượt sau được một nửa, từ lượt kế tiếp được trọn vẹn.",
            "Agreements phase in: nothing in the round of signing, half in the next, all of it after that.",
          )}
        </li>
        <li>
          {tr(
            "Điểm là thu nhập thực tăng thêm (%), cộng dồn qua các lượt.",
            "The score is the gain in real income (%), added up over the rounds.",
          )}
        </li>
        <li>
          {tr(
            `Ủng hộ tự hồi ${RULES.regen} điểm mỗi lượt, và thêm ${RULES.perPoint} điểm cho mỗi 1% thu nhập tăng mới.`,
            `Support recovers ${RULES.regen} points a round, plus ${RULES.perPoint} points for each new 1% of income.`,
          )}
        </li>
        <li>
          {tr(
            "Nước khác cũng ký với nhau, và khi đó thương mại của bạn bị chuyển hướng.",
            "Other countries sign with each other too, and that diverts your trade.",
          )}
        </li>
      </ul>
      <p className="text-xs text-muted">
        {tr(
          "Thế giới và số liệu đều mô phỏng. Thu nhập thực tính bằng cân bằng tổng thể như bài «FTA: trễ và phúc lợi»; điểm ủng hộ là luật chơi, không phải số ước lượng.",
          "The world and its data are simulated. Real income is solved in general equilibrium as in the lesson on lags and welfare; support points are game rules, not estimates.",
        )}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-muted">{tr(`Thế giới số ${seed}`, `World ${seed}`)}</span>
        <button type="button" className={`${act} noir-raise`} onClick={() => s.start(seed)}>
          {tr("Chơi lại từ đầu", "Restart")}
        </button>
        <button type="button" className={`${act} noir-raise`} onClick={() => s.start(seed + 1)}>
          {tr("Đổi thế giới", "Change world")}
        </button>
      </div>
    </div>
  );
}
