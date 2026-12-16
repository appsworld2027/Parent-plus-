// FB16 S5 A2: allow-list for links that open the app (SMS, notification). Only our app scheme and our own web origin; a target is a
// plain in-app path. Authentication links (/auth/...) are handled elsewhere and never accepted here.
const SAFE_PATH = /^\/[A-Za-z0-9/_.-]{0,199}$/;
const safePath = (to: string | null | undefined): string | null => !to || to.startsWith('//') || to.includes('..') || !SAFE_PATH.test(to) ? null : to;
export function parseDeepLink(raw: string, webOrigin?: string): { path: string } | null {
  let url: URL;
  try { url = new URL(raw); } catch { return null; }
  if (url.protocol === 'parentplus-coach:' && url.host === 'open') return safePath(url.pathname) ? { path: url.pathname } : null;
  if (webOrigin && url.origin === webOrigin && url.pathname === '/open') { const to = safePath(url.searchParams.get('to')); return to ? { path: to } : null; }
  return null;
}
