// The app went to the background: another tab or app, or the screen is off. A browser goes on listening and looking then, so whoever uses the microphone or the camera gives it back (V6-R-79).
import { useEffect, useRef, useState } from 'react';

const WEB = () => typeof document !== 'undefined' && !!document.addEventListener;
/** Calls `gone` when that happens while `on`, also when it has happened before `on`. */
export function useGone(on: boolean, gone: () => void) {
  const now = useRef(gone); now.current = gone;
  useEffect(() => {
    if (!on || !WEB()) return; const left = () => now.current(), look = () => { if (document.hidden) left(); }; look();
    document.addEventListener('visibilitychange', look); window.addEventListener('pagehide', left); return () => { document.removeEventListener('visibilitychange', look); window.removeEventListener('pagehide', left); };
  }, [on]);
}
/** true while the coach has the app before them. */
export function useInSight(): boolean {
  const [here, setHere] = useState(() => !WEB() || !document.hidden);
  useEffect(() => {
    if (!WEB()) return; const look = () => setHere(!document.hidden), left = () => setHere(false); look();
    document.addEventListener('visibilitychange', look); window.addEventListener('pagehide', left); window.addEventListener('pageshow', look);
    return () => { document.removeEventListener('visibilitychange', look); window.removeEventListener('pagehide', left); window.removeEventListener('pageshow', look); };
  }, []);
  return here;
}
