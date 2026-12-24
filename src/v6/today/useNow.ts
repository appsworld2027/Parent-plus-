import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { startTicker, type Visibility } from './ticker';

export const page: Visibility = Platform.OS === 'web' && typeof document !== 'undefined'
  ? { visible: () => document.visibilityState !== 'hidden', watch: changed => {
      const on = () => changed(document.visibilityState !== 'hidden');
      document.addEventListener('visibilitychange', on);
      return () => document.removeEventListener('visibilitychange', on);
    } }
  : { visible: () => AppState.currentState !== 'background', watch: changed => { const s = AppState.addEventListener('change', state => changed(state === 'active')); return () => s.remove(); } };

/** The clock, once a second while the app is on screen. `calm`: once a minute, on the minute. */
export function useNow(calm = false): number {
  const [now, setNow] = useState(() => Date.now()), minute = (at: number) => at - at % 60_000;
  useEffect(() => startTicker(at => setNow(calm ? minute(at) : at), page), [calm]);
  return calm ? minute(now) : now;
}
