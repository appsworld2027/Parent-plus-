// A screen that lives in a part fetched later: it stands there at once when its part is here, and otherwise the person sees that it is on its way, or that it could not come, with Try again.
import React, { useEffect, useReducer, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useOnline } from '../ui/useOnline';
import { replacedBy, type Part } from './part';

/** What stands in the place of the screen. `retry` is there when the part could not come. */
export type Meanwhile<P> = React.ComponentType<{ screen: P; retry?: () => void }>;
/** Longer than this and the person is told, although it may still come: then the screen opens by itself. */
export const PATIENCE_MS = 30_000;
const WEB = Platform.OS === 'web';
const published = async () => { const r = await fetch('/', { cache: 'no-store' }); return r.ok ? r.text() : ''; };
const open = () => (WEB && typeof document !== 'undefined' ? [...document.querySelectorAll('script[src*="/_expo/static/js/web/"]')].at(-1)?.getAttribute('src') : null);

/** Loads a part after a tap. An answer "not there" may have been kept by the browser as long as the file itself would be (vercel.json), so each file that fails is asked for afresh, once. */
async function insist(from: Part, asked = new Set<string>()): Promise<unknown> {
  try { return await from.load(); } catch (error) {
    const file = (error as { request?: unknown } | null)?.request;
    if (!WEB || typeof file !== 'string' || asked.has(file) || !(await fetch(file, { cache: 'reload' }).catch(() => null))?.ok) throw error;
    return insist(from, asked.add(file));
  }
}

export function later<M, P extends object>(from: Part<M>, pick: (m: M) => React.ComponentType<P>, Meanwhile: Meanwhile<P>): React.ComponentType<P> {
  return function Later(props: P) {
    const [, here] = useReducer((n: number) => n + 1, 0), m = from.now();
    if (m) { const Screen = pick(m); return <Screen {...props} />; }
    return <Coming from={from} here={here}>{retry => <Meanwhile screen={props} retry={retry} />}</Coming>;
  };
}
function Coming({ from, here, children }: { from: Part; here: () => void; children: (retry?: () => void) => React.ReactNode }) {
  const [state, setState] = useState<{ failed: boolean; /** Goes up with each try. */ n: number; tapped: boolean }>({ failed: false, n: 0, tapped: false }), online = useOnline(), was = useRef(online);
  useEffect(() => {
    let live = true; const failed = () => { if (live) setState(s => ({ ...s, failed: true })); }, slow = setTimeout(failed, PATIENCE_MS);
    (state.tapped ? insist(from) : from.load()).then(() => { if (live) here(); }, async () => {
      clearTimeout(slow);
      // Only after a tap: the app never opens itself again under somebody's hands.
      if (state.tapped && await replacedBy(open(), published)) { if (live) globalThis.location.reload(); return; }
      failed();
    });
    return () => { live = false; clearTimeout(slow); };
  }, [state.n]); // eslint-disable-line react-hooks/exhaustive-deps -- one try each
  const again = (tapped: boolean) => setState(s => ({ failed: false, n: s.n + 1, tapped }));
  useEffect(() => { if (online && !was.current && state.failed) again(false); was.current = online; }, [online]); // eslint-disable-line react-hooks/exhaustive-deps -- when the line returns
  return <>{children(state.failed ? () => again(true) : undefined)}</>;
}
