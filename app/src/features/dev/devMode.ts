/**
 * Dev pages (/dev, /components) open in local development, or on the deployed site
 * after visiting any page with ?dev, or after tapping the Home title five times (the installed
 * app keeps its own storage, apart from Safari, and has no address bar). Milestone 7 removes them from production builds.
 * SPEC-GAP: the spec asks for a dev menu but not how to reach it on the phone. Decided Nov 29, 2026.
 */
const KEY = 'pf-dev';

export function isDevMode(): boolean {
  if (import.meta.env.DEV) return true;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.has('dev')) {
      if (params.get('dev') === 'off') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, '1');
    }
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

/** Turns dev mode on from inside the installed app, which can't take a ?dev link. */
export function enableDevMode(): void {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    // Storage unavailable: dev mode stays off.
  }
}
