/**
 * authService.ts — admin login, logout and "who am I?", from the BROWSER.
 *
 * How the login works (the backend does the security, see AuthController.cs):
 *  - login: we send email + password to POST /auth/login. If they're right, the API answers
 *    with a cookie "aod_admin". The browser keeps it, and JavaScript can't read it (HttpOnly).
 *  - after that, every request that sends `credentials: 'include'` carries the cookie,
 *    so the API knows it's the admin (that's how POST/PUT/DELETE are allowed).
 *  - me: GET /auth/me answers 200 if the cookie is valid, 401 if not → that's our "am I logged in?".
 *
 * credentials: 'include' = "send the cookie, even though the API is on another address".
 * Without it, the browser leaves the cookie out and the API answers 401.
 */
import type { AdminDto } from '../types/admin';

const API_BASE_URL = (import.meta.env.PUBLIC_API_URL ?? '').replace(/\/$/, '');
const AUTH_URL = `${API_BASE_URL}/auth`;

// every answer is one of these cases, so the pages can show the right message
export type LoginResult =
  | { status: 'ok'; admin: AdminDto }
  | { status: 'invalid' }        // wrong email or password (401)
  | { status: 'too-many' }       // 5 tries per minute reached (429, see the rate limiter in Program.cs)
  | { status: 'offline' }        // the API doesn't answer (stopped, bad address…)
  | { status: 'error'; code: number };

export type MeResult =
  | { status: 'ok'; admin: AdminDto }
  | { status: 'unauthorized' }   // no cookie, or expired → go to the login page
  | { status: 'offline' };

export async function login(email: string, password: string): Promise<LoginResult> {
  if (!API_BASE_URL) return { status: 'offline' };
  try {
    const res = await fetch(`${AUTH_URL}/login`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) return { status: 'ok', admin: (await res.json()) as AdminDto };
    if (res.status === 401) return { status: 'invalid' };
    if (res.status === 429) return { status: 'too-many' };
    return { status: 'error', code: res.status };
  } catch {
    return { status: 'offline' };
  }
}

export async function me(): Promise<MeResult> {
  if (!API_BASE_URL) return { status: 'offline' };
  try {
    const res = await fetch(`${AUTH_URL}/me`, {
      credentials: 'include',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),   // we don't wait more than 5 s
    });
    if (res.ok) return { status: 'ok', admin: (await res.json()) as AdminDto };
    return { status: 'unauthorized' };     // 401 (or any refusal): we treat it as "not logged in"
  } catch {
    return { status: 'offline' };
  }
}

export async function logout(): Promise<void> {
  if (!API_BASE_URL) return;
  try {
    await fetch(`${AUTH_URL}/logout`, { method: 'POST', credentials: 'include' });
  } catch {
    // even if the API doesn't answer, we still send the user to the login page
  }
}

/**
 * Where to go after logging in. We only accept a page of the admin ("/admin…"):
 * an address like "//other-site.com" in ?next= could send the user to another site
 * (an "open redirect"), so anything else goes to the dashboard.
 */
export function safeNext(raw: string | null): string {
  if (raw && raw.startsWith('/admin') && !raw.startsWith('//') && !raw.startsWith('/admin/login')) return raw;
  return '/admin';
}
