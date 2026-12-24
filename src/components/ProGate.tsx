import { useState } from "react";
import { tr } from "@/lib/prefs";
import { usePrefs } from "@/lib/use-prefs";
import {
  accessValid,
  allowedEmail,
  loadAccess,
  normEmail,
  saveAccess,
  signIn,
  today,
  type ProAccess,
} from "@/lib/pro-gate";

/** Access to the upgraded lessons, shared by the stage and the dock. */
export function useProAccess() {
  const [access, setAccess] = useState<ProAccess | null>(() => loadAccess());
  const open = accessValid(access, today());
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
    case "khong_duoc_phep":
      return tr(
        "Bài nâng cấp hiện chỉ mở cho tác giả Gravity Lab.",
        "The upgraded lessons are currently open to the Gravity Lab authors only.",
      );
    case "sai_ma":
      return tr("Email hoặc mã không đúng.", "Wrong email or code.");
    case "chua_xac_nhan":
      return tr(
        "Tài khoản BizOn của email này chưa xác nhận. Mở thư xác nhận rồi thử lại.",
        "This email's BizOn account is not confirmed yet. Open the confirmation email and try again.",
      );
    case "qua_nhieu_lan":
      return tr(
        "Thử quá nhiều lần. Đợi vài phút rồi thử lại.",
        "Too many tries. Wait a few minutes and try again.",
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    const e = normEmail(email);
    if (!e) return setError(tr("Nhập một email hợp lệ.", "Enter a valid email."));
    // Not an author: say so without sending anything to the server.
    if (!allowedEmail(e)) return setError(reasonText("khong_duoc_phep"));
    if (!code) return setError(tr("Nhập mã.", "Enter the code."));
    setBusy(true);
    setError("");
    const v = await signIn(e, code);
    setBusy(false);
    setCode("");
    if (!v.ok) return setError(reasonText(v.reason));
    pro.grant({ email: v.email, confirmed: today() });
  };

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <div>
        <p className="kicker text-amber-2">{tr("Bài nâng cấp · Pro", "Upgraded lesson · Pro")}</p>
        <h3 className="mt-1 font-serif text-xl text-paper">{title}</h3>
        <p className="mt-2 text-sm text-mist">
          {tr(
            "Các bài nâng cấp (Hofstede, nhiều chiều khoảng cách, đánh giá FTA, chi phí–lợi ích, liên kết vùng, trò chơi FTA) đang hoàn thiện và hiện chỉ mở cho tác giả. Các phần khác của Gravity Lab vẫn miễn phí.",
            "The upgraded lessons (Hofstede, many distances, FTA evaluation, cost–benefit, regional linkage, the FTA game) are being finished and are open to the authors only for now. The rest of Gravity Lab stays free.",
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
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="noir-track min-h-11 rounded-xl px-3 text-paper"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-paper">
          {tr("Mã (mật khẩu tài khoản BizOn)", "Code (BizOn account password)")}
          <input
            type="password"
            autoComplete="current-password"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="noir-track min-h-11 rounded-xl px-3 text-paper"
          />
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
          {busy ? tr("Đang kiểm…", "Checking…") : tr("Mở bài", "Open the lesson")}
        </button>
        <p className="text-xs text-mist">
          {tr(
            "Mã được gửi thẳng tới máy chủ BizOn để kiểm, không lưu trên máy này. Máy chỉ nhớ email trong 30 ngày.",
            "The code goes straight to the BizOn server to be checked and is not stored on this device. The device remembers only the email, for 30 days.",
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
        "Bài nâng cấp hiện chỉ mở cho tác giả: đăng nhập ở khung bên cạnh.",
        "Upgraded lessons are open to the authors only for now: sign in in the panel.",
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
      <span>Pro: {pro.access.email}</span>
      <button type="button" className="min-h-8 underline" onClick={pro.revoke}>
        {tr("Thoát trên máy này", "Sign out on this device")}
      </button>
    </p>
  );
}
