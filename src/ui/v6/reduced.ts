// Whether this person asked their phone or browser for less movement (V6-R-08).
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** Follows the setting while the screen is open, not only when it opens. */
export function useReducedMotion(): boolean {
  const [on, setOn] = useState(() => Platform.OS === 'web' && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (Platform.OS === 'web') {
      if (typeof matchMedia !== 'function') return;
      const asked = matchMedia('(prefers-reduced-motion: reduce)'), change = () => setOn(asked.matches);
      change(); asked.addEventListener('change', change);
      return () => asked.removeEventListener('change', change);
    }
    let live = true;
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setOn);
    void AccessibilityInfo.isReduceMotionEnabled().then(v => { if (live) setOn(v); }).catch(() => undefined);
    return () => { live = false; sub.remove(); };
  }, []);
  return on;
}
