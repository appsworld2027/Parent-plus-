import { Platform } from 'react-native';

const RETRY_MS = 15_000;
/** Again when the connection returns, or after a while: a phone does not always say it was offline. */
export const again = (go: () => void) => {
  const web = Platform.OS === 'web' && typeof window !== 'undefined', timer = setTimeout(now, RETRY_MS); function now() { stop(); go(); }
  const stop = () => { clearTimeout(timer); if (web) window.removeEventListener('online', now); };
  if (web) window.addEventListener('online', now); return stop;
};
