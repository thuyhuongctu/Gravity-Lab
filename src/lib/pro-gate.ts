/**
 * Gate for the upgraded lessons (Hofstede, many distances, FTA evaluation, FTA lags and welfare,
 * cost–benefit, regional linkage): open with an email and a BizOn class code whose licence includes
 * the "lab" game. The code is checked by BizOn's public RPC `bizon_kiem_quyen` (rate-limited on the
 * server); the email goes to `bizon_guest_signup` with explicit consent. A confirmed code is
 * remembered on this device for the server's `han_nho_ngay` days (10 by default), never past the
 * licence's end date.
 *
 * This is a polite lock on a static site, like BizOn's own gate (js/cong-giay-phep.js): the lesson
 * code ships with the page. Pure functions are tested in pro-gate.test.ts.
 */

export const PRO_PANELS = ["culture", "multi", "fta", "ftage", "cba", "region"] as const;
export type ProPanel = (typeof PRO_PANELS)[number];

export const PRO_GAME = "lab";
export const PRO_KEY = "gravity-lab:pro-v1";
const DEFAULT_REMEMBER_DAYS = 10;

const BIZON_URL = "https://ceytblfelodpnudomccn.supabase.co";
/** Supabase publishable key: public by design (the same one bizonland.com ships). */
const BIZON_KEY = "sb_publishable_5FPpCma_dVUs05K4hvahzQ_Yeq0bLJt";

export type ProAccess = {
  email: string;
  code: string;
  /** Licence end date, YYYY-MM-DD, or null for no end. */
  until: string | null;
  /** Day the code was last confirmed by the server, YYYY-MM-DD. */
  confirmed: string;
  rememberDays: number;
};

export type CheckResult = {
  hop_le: boolean;
  ly_do?: string | null;
  games?: string[];
  het_han?: string | null;
  han_nho_ngay?: number;
};

export type Verdict = { ok: true } | { ok: false; reason: string };

export function isProPanel(p: string): p is ProPanel {
  return (PRO_PANELS as readonly string[]).includes(p);
}

export function normEmail(s: string): string {
  const e = s.trim().toLowerCase();
  return e.length >= 6 && e.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? e : "";
}

export function normCode(s: string): string {
  const c = s.trim().toUpperCase();
  return /^[A-Z0-9_-]{3,40}$/.test(c) ? c : "";
}

export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Can the remembered access open the lessons today without asking the server? */
export function accessValid(a: ProAccess | null, day: string): boolean {
  if (!a || !a.code || !a.email || !a.confirmed) return false;
  if (a.until && day > a.until) return false;
  return day <= addDays(a.confirmed, a.rememberDays || DEFAULT_REMEMBER_DAYS);
}

/** Server answer → open, or the reason not to. */
export function judge(r: CheckResult | null): Verdict {
  if (!r) return { ok: false, reason: "mang" };
  if (!r.hop_le) return { ok: false, reason: r.ly_do || "khong_co" };
  if (!Array.isArray(r.games) || !r.games.includes(PRO_GAME))
    return { ok: false, reason: "khong_mo_game" };
  return { ok: true };
}

export function accessFrom(email: string, code: string, r: CheckResult, day: string): ProAccess {
  return {
    email,
    code,
    until: r.het_han ?? null,
    confirmed: day,
    rememberDays: r.han_nho_ngay || DEFAULT_REMEMBER_DAYS,
  };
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
    if (a) localStorage.setItem(PRO_KEY, JSON.stringify(a));
    else localStorage.removeItem(PRO_KEY);
  } catch {
    /* private mode: access lasts for this visit only */
  }
}

async function rpc<T>(fn: string, body: unknown): Promise<T | null> {
  try {
    const res = await fetch(`${BIZON_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: BIZON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function checkCode(code: string): Promise<CheckResult | null> {
  return rpc<CheckResult>("bizon_kiem_quyen", { p_ma: code });
}

export async function registerEmail(email: string, lang: "vi" | "en"): Promise<boolean> {
  const r = await rpc<boolean>("bizon_guest_signup", {
    p_email: email,
    p_consent: true,
    p_lang: lang,
    p_source: "gravity-lab",
  });
  return r === true;
}
