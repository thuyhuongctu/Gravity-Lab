import { useEffect, useState } from "react";
import { getLang, tr } from "@/lib/prefs";
import { usePrefs } from "@/lib/use-prefs";
import { PLAY_APP } from "@/lib/play-app";
import {
  accessFrom,
  accessValid,
  checkCode,
  judge,
  loadAccess,
  normCode,
  normEmail,
  registerEmail,
  saveAccess,
  today,
  type ProAccess,
} from "@/lib/pro-gate";

/** Access to the upgraded lessons, shared by the stage and the dock. */
export function useProAccess() {
  const [access, setAccess] = useState<ProAccess | null>(() => loadAccess());
  const open = accessValid(access, today());
  // Past the remember window: re-check the stored code quietly, once.
  useEffect(() => {
    if (!access || open) return;
    let live = true;
    void checkCode(access.code).then((r) => {
      if (!live) return;
      const v = judge(r);
      if (v.ok && r) {
        const next = accessFrom(access.email, access.code, r, today());
        saveAccess(next);
        setAccess(next);
      }
    });
    return () => {
      live = false;
    };
  }, [access, open]);
  return {
    open,
    access,
    grant: (a: ProAccess) => {
      saveAccess(a);
      setAccess(a);
    },
    revoke: () => {
      saveAccess(null);
      setAccess(null);
    },
  };
}

export type ProState = ReturnType<typeof useProAccess>;

function reasonText(reason: string): string {
  switch (reason) {
    case "khong_co":
      return tr(
        "Mã không đúng. Kiểm lại mã giảng viên đã gửi.",
        "That code is not valid. Check the code your instructor sent.",
      );
    case "het_han":
      return tr("Mã này đã hết hạn.", "This code has expired.");
    case "khong_mo_game":
      return tr(
        "Mã này chưa có gói Gravity Lab. Nhờ giảng viên thêm gói «lab» cho lớp.",
        "This code does not include Gravity Lab. Ask your instructor to add the «lab» package to the class.",
      );
    case "qua_nhieu_lan":
      return tr(
        "Thử sai quá nhiều lần. Đợi 10 phút rồi thử lại.",
        "Too many wrong tries. Wait 10 minutes and try again.",
      );
    default:
      return tr(
        "Không kết nối được máy chủ BizOn. Thử lại sau.",
        "Could not reach the BizOn server. Try again later.",
      );
  }
}

export function ProGate({ pro, title }: { pro: ProState; title: string }) {
  usePrefs();
  const [email, setEmail] = useState(pro.access?.email ?? "");
  const [code, setCode] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    const e = normEmail(email);
    const c = normCode(code);
    if (!e) return setError(tr("Nhập một email hợp lệ.", "Enter a valid email."));
    if (!c)
      return setError(
        tr("Nhập mã lớp (chữ, số, gạch ngang).", "Enter the class code (letters, digits, dashes)."),
      );
    if (!consent)
      return setError(tr("Cần đồng ý để lưu email.", "Consent is needed to store your email."));
    setBusy(true);
    setError("");
    const r = await checkCode(c);
    const v = judge(r);
    if (!v.ok || !r) {
      setBusy(false);
      return setError(reasonText(v.ok ? "mang" : v.reason));
    }
    await registerEmail(e, getLang());
    setBusy(false);
    pro.grant(accessFrom(e, c, r, today()));
  };

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <div>
        <p className="kicker text-amber-2">{tr("Bài nâng cấp · Pro", "Upgraded lesson · Pro")}</p>
        <h3 className="mt-1 font-serif text-xl text-paper">{title}</h3>
        <p className="mt-2 text-sm text-mist">
          {tr(
            "Các bài nâng cấp cho KT793 và nghiên cứu (Hofstede, nhiều chiều khoảng cách, đánh giá FTA, chi phí–lợi ích, liên kết vùng) mở bằng email và mã lớp BizOn có gói Gravity Lab. Các phần khác của Gravity Lab vẫn miễn phí.",
            "The upgraded lessons for KT793 and research (Hofstede, many distances, FTA evaluation, cost–benefit, regional linkage) open with an email and a BizOn class code that includes Gravity Lab. The rest of Gravity Lab stays free.",
          )}
        </p>
      </div>
      <form
        className="noir-card flex flex-col gap-3 rounded-[22px] px-4 py-4"
        onSubmit={(ev) => {
          ev.preventDefault();
          void submit();
        }}
      >
        <label className="flex flex-col gap-1 text-sm text-paper">
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="noir-track min-h-11 rounded-xl px-3 text-paper"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-paper">
          {tr("Mã lớp", "Class code")}
          <input
            type="text"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="noir-track min-h-11 rounded-xl px-3 uppercase tracking-wider text-paper"
          />
        </label>
        <label className="flex items-start gap-2 text-xs text-mist">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 size-4 shrink-0"
          />
          <span>
            {tr(
              "Tôi đồng ý để BizOn lưu email này để mở bài và gửi thông tin về Gravity Lab. Không chia sẻ cho bên thứ ba.",
              "I agree that BizOn may store this email to open the lessons and send news about Gravity Lab. It is not shared with third parties.",
            )}
          </span>
        </label>
        {error ? (
          <p role="alert" className="text-sm text-clay">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy}
          className="pill-on min-h-11 self-start rounded-full px-5 text-sm font-medium disabled:opacity-60"
        >
          {busy ? tr("Đang kiểm mã…", "Checking…") : tr("Mở bài", "Open the lesson")}
        </button>
        <p className="text-xs text-mist">
          {PLAY_APP
            ? tr("Mã lớp do giảng viên cấp.", "Your instructor provides the class code.")
            : tr(
                "Mã lớp do giảng viên cấp trên bizonland.com. Giảng viên chưa có giấy phép: liên hệ bizonland.com/lien-he.html.",
                "Instructors issue class codes on bizonland.com. Instructors without a licence: see bizonland.com/lien-he.html.",
              )}
        </p>
      </form>
    </div>
  );
}

/** Shown in the dock while a gated lesson is locked. */
export function ProDockNote() {
  usePrefs();
  return (
    <p className="text-sm text-muted">
      {tr(
        "Nhập email và mã lớp ở khung bên cạnh để mở bài và các thanh điều chỉnh.",
        "Enter your email and class code in the panel to open the lesson and its controls.",
      )}
    </p>
  );
}

/** Small status line once the lessons are open, with a way to sign out on a shared computer. */
export function ProStatus({ pro }: { pro: ProState }) {
  usePrefs();
  if (!pro.open || !pro.access) return null;
  return (
    <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
      <span>
        {tr("Pro: ", "Pro: ")}
        {pro.access.email} · {pro.access.code}
      </span>
      <button type="button" className="min-h-8 underline" onClick={pro.revoke}>
        {tr("Thoát trên máy này", "Sign out on this device")}
      </button>
    </p>
  );
}
