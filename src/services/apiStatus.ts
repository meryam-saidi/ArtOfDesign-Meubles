/**
 * apiStatus.ts — is the .NET API answering? (used by the admin only)
 *
 * Why: our services (getCuisines, getCouleurs…) return an empty list [] when the API
 * doesn't answer. For the public site it's fine, but in the admin an empty list
 * would look like "no data", so we check the API on its own and show a clear warning.
 *
 * We call a light public route (GET /couleurs) and wait at most 3 seconds
 * (AbortSignal.timeout = the request is cancelled after that time).
 */
const API_BASE_URL = (import.meta.env.PUBLIC_API_URL ?? '').replace(/\/$/, '');

export async function isApiUp(): Promise<boolean> {
  if (!API_BASE_URL) return false;            // no address in .env → nothing to call
  try {
    const res = await fetch(`${API_BASE_URL}/couleurs`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch {
    return false;                             // refused, timeout, bad address…
  }
}
