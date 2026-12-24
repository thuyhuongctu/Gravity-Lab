/**
 * Gate for the upgraded lessons (Hofstede, many distances, FTA evaluation, FTA lags and welfare,
 * cost–benefit, regional linkage, FTA game). For now only the two authors may open them: the email must be on
 * ALLOWED_EMAILS, and the code is the password of that email's BizOn account, checked by BizOn's
 * Supabase Auth (grant_type=password). Only the email and the day of sign-in are kept on the device;
 * the password and the session token are not stored.
 *
 * This is a lock on a static site: the lesson code ships with the page. Pure functions are tested in
 * src/sim/pro-gate.test.ts.
 */

export const PRO_PANELS = ["culture", "multi", "fta", "ftage", "cba", "region", "ftagame"] as const;
export type ProPanel = (typeof PRO_PANELS)[number];

/** Emails allowed to open the upgraded lessons (the authors, as listed on bizonland.com). */
export const ALLOWED_EMAILS = ["thuyhuongctu@gmail.com", "patu@ctu.edu.vn"] as const;

export const PRO_KEY = "gravity-lab:pro-v2";
export const REMEMBER_DAYS = 30;

const BIZON_URL = "https://ceytblfelodpnudomccn.supabase.co";
/** Supabase publishable key: public by design (the same one bizonland.com ships). */
const BIZON_KEY = "sb_publishable_5FPpCma_dVUs05K4hvahzQ_Yeq0bLJt";

export type ProAccess = {
  email: string;
  /** Day of the last successful sign-in, YYYY-MM-DD. */
  confirmed: string;
};

export type Verdict = { ok: true; email: string } | { ok: false; reason: string };

export function isProPanel(p: string): p is ProPanel {
  return (PRO_PANELS as readonly string[]).includes(p);
}

export function normEmail(s: string): string {
  const e = s.trim().toLowerCase();
  return e.length >= 6 && e.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? e : "";
}

export function allowedEmail(e: string): boolean {
  return (ALLOWED_EMAILS as readonly string[]).includes(normEmail(e));
}

export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Does the remembered sign-in still open the lessons today? */
export function accessValid(a: ProAccess | null, day: string): boolean {
  if (!a || !a.confirmed || !allowedEmail(a.email)) return false;
  return day <= addDays(a.confirmed, REMEMBER_DAYS);
}

/** Server answer to a password sign-in → open, or the reason not to. */
export function judge(status: number | null, body: unknown): Verdict {
  if (status === null) return { ok: false, reason: "mang" };
  const b = (body ?? {}) as { user?: { email?: string }; error_code?: string; error?: string };
  if (status === 429) return { ok: false, reason: "qua_nhieu_lan" };
  if (status >= 400) {
    const code = b.error_code || b.error || "";
    return { ok: false, reason: code === "email_not_confirmed" ? "chua_xac_nhan" : "sai_ma" };
  }
  const email = normEmail(b.user?.email ?? "");
  if (!allowedEmail(email)) return { ok: false, reason: "khong_duoc_phep" };
  return { ok: true, email };
}

export function loadAccess(): ProAccess | null {
  try {
    const v = localStorage.getItem(PRO_KEY);
    return v ? (JSON.parse(v) as ProAccess) : null;
  } catch {
    return null;
  }
}

export function saveAccess(a: ProAccess | null): void {
  try {
    localStorage.removeItem("gravity-lab:pro-v1");
    if (a) localStorage.setItem(PRO_KEY, JSON.stringify(a));
    else localStorage.removeItem(PRO_KEY);
  } catch {
    /* private mode: access lasts for this visit only */
  }
}

/** Sign in to the BizOn account; returns the verdict. Nothing but the email is kept. */
export async function signIn(email: string, password: string): Promise<Verdict> {
  try {
    const res = await fetch(`${BIZON_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: BIZON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    return judge(res.status, body);
  } catch {
    return judge(null, null);
  }
}
