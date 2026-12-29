// QA-DEF-3801: the shared fetch wrapper reports a request the server refused because the session ended (HTTP 401 from the
// data, function or storage APIs). AuthProvider listens, checks the session with the server once and, only if it is gone,
// signs out with M18 ("Your session ended. Please sign in again.") instead of leaving the screen on "retry" forever.
// Auth endpoints are excluded: a wrong password or bad link is not an ended session.
const PATHS = ['/rest/v1/', '/functions/v1/', '/storage/v1/'];
export function isSessionRejected(url: string, status: number): boolean {
  return status === 401 && PATHS.some(p => url.includes(p));
}
const listeners = new Set<() => void>();
export function onSessionRejected(listener: () => void): () => void { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function reportSessionRejected(): void { for (const l of [...listeners]) { try { l(); } catch { /* one listener never blocks another */ } } }
// The sign-in this browser holds may be another one now: written or ended in another window, or a request was about to go out as somebody else (shown.ts). AuthProvider looks.
const lookers = new Set<() => void>();
export function onSignInChanged(looker: () => void): () => void { lookers.add(looker); return () => { lookers.delete(looker); }; }
export function reportSignInChanged(): void { for (const l of [...lookers]) l(); }
