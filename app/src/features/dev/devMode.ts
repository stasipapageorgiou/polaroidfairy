/**
 * Dev pages (/dev, /components) open in local development, or on the deployed site
 * after visiting any page with ?dev. Milestone 7 removes them from production builds.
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
