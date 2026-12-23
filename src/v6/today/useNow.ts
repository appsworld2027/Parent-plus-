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

/** The clock, once a second while the app is on screen. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => startTicker(setNow, page), []);
  return now;
}
