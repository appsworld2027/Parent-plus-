import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

// ONB-R02 (W2): a revealed password hides again after 5 seconds (typing does not extend it), when its field loses focus, and when the page or app goes to the background.
export type BlurLike = { relatedTarget?: unknown; nativeEvent?: { relatedTarget?: unknown } };
export const REVEAL_MS = 5000;
export function usePasswordReveal() {
  const [reveal, setReveal] = useState(false);
  // What the eye showed when it was pressed down: the blur a press causes may already have hidden the text, but the press still means "hide".
  const eyeWas = useRef<boolean | null>(null);
  useEffect(() => { if (!reveal) return; const t = setTimeout(() => setReveal(false), REVEAL_MS); return () => clearTimeout(t); }, [reveal]);
  useEffect(() => {
    const away = () => setReveal(false);
    const sub = AppState.addEventListener('change', s => { if (s !== 'active') away(); });
    const onVisibility = () => { if (typeof document !== 'undefined' && document.visibilityState === 'hidden') away(); };
    if (Platform.OS === 'web' && typeof document !== 'undefined') { document.addEventListener('visibilitychange', onVisibility); globalThis.addEventListener?.('pagehide', away); }
    return () => { sub.remove(); if (Platform.OS === 'web' && typeof document !== 'undefined') { document.removeEventListener('visibilitychange', onVisibility); globalThis.removeEventListener?.('pagehide', away); } };
  }, []);
  const onEyePressIn = useCallback(() => { eyeWas.current = reveal; }, [reveal]);
  const toggle = useCallback(() => { const was = eyeWas.current ?? reveal; eyeWas.current = null; setReveal(!was); }, [reveal]);
  const hide = useCallback(() => setReveal(false), []);
  // A blur caused by pressing the eye is not "leaving the field": toggle() decides then.
  const onFieldBlur = useCallback((e?: BlurLike) => {
    const next = (e?.relatedTarget ?? e?.nativeEvent?.relatedTarget) as { getAttribute?: (n: string) => string | null } | null | undefined;
    if (/password$/i.test(next?.getAttribute?.('aria-label') ?? '')) return;
    setReveal(false);
  }, []);
  return { reveal, toggle, hide, onEyePressIn, onFieldBlur };
}
