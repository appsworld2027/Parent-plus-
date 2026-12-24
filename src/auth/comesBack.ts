// "Let's reconnect" goes away by itself (QA-DEF-13584). It asks quietly, so the page stands still until the server really answers, and only then opens the workspace again.
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { isOnline, useOnline } from '../ui/useOnline';

/** The same steps as the outbox: after 5, 15, 30, then every 60 seconds; at once when the connection returns or the app comes to the front. */
const WAITS = [5_000, 15_000, 30_000, 60_000];
/** The page has been gone this long: a new fault starts with the short wait again. */
const CALM = 60_000;
/** `stuck`: the page is shown. `check`: does the server answer? `again`: opens the workspace. The steps go on over a try that did not open it, so the page never flickers every few seconds. */
export function useComesBack(stuck: boolean, check: () => Promise<boolean>, again: () => void) {
  const online = useOnline(), was = useRef(online), tries = useRef(0), now = useRef({ check, again }); now.current = { check, again };
  useEffect(() => {
    const returned = online && !was.current; was.current = online;
    if (!stuck) { const calm = setTimeout(() => { tries.current = 0; }, CALM); return () => clearTimeout(calm); }
    let live = true, busy = false, timer: ReturnType<typeof setTimeout> | undefined;
    const plan = () => { clearTimeout(timer); timer = setTimeout(ask, WAITS[Math.min(tries.current++, WAITS.length - 1)]); };
    const ask = async () => {
      if (busy) return; clearTimeout(timer); if (!isOnline(typeof navigator === 'undefined' ? undefined : navigator)) return; // the connection itself wakes this up
      busy = true; const up = await now.current.check().catch(() => false); busy = false;
      if (live) { if (up) now.current.again(); else plan(); }
    };
    if (returned) { tries.current = 0; void ask(); } else if (online) plan();
    const app = AppState.addEventListener('change', s => { if (s === 'active') { tries.current = 0; void ask(); } });
    return () => { live = false; clearTimeout(timer); app.remove(); };
  }, [stuck, online]);
}
