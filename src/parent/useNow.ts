import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
/** The time, looked at every minute and when the app comes back: a page left open over the end of a class or midnight stays true (QA-DEF-13757, 15016). */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const look = () => setNow(Date.now()), every = setInterval(look, 60_000), app = AppState.addEventListener('change', s => { if (s === 'active') look(); }); return () => { clearInterval(every); app.remove(); }; }, []);
  return now;
}
