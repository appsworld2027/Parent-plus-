// What Home shows of the memory: the ticks of the running class and what was said last time, and whether the class that just ended is reviewed (V6.6-CHG-43, 44). Read only while there is such a class.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLook } from '../../ui/v6/look';
import type { ClassActivity } from '../classes/activities';
import { lastTime, type MemoryRow } from '../memory/days'; // not from ../memory: that brings the rules about names (tests/first-load.test.ts)
import { memoryChanged, useMemory } from '../memory/useMemory';
import { keepTick, onLostTick, queuedTicks, savedTicks, useKept } from '../outbox';
import { tickedNow } from '../outbox/ticks';
import { seen, useReturned } from '../shell/seen';
import type { TodayView } from './model';

/** Home does not wait longer than this for the memory: it is shown without it, and it comes by itself. */
const WAIT_MS = 2500;
export type During = { ready: boolean; /** null: not known, also on a server without the tables of V6.6. */ rows: MemoryRow[] | null; done: ReadonlySet<string>; lastTime: (a: ClassActivity) => string | null; onDone: (a: ClassActivity, done: boolean) => void };
/** The ticks as Home last showed them, for the next time it opens. Signing out empties it. */
let last: { of: string; ticks: Ticks } | null = null;
seen.onForget(() => { last = null; });
type Ticks = { session: string; /** This server keeps ticks and reviews. */ there: boolean; done: ReadonlySet<string> };
export function useDuring(view: TodayView | null, owner: string, academy: string, onLost: () => void): During {
  const { t } = useLook(), session = view?.live?.sessionId ?? (view?.lately ? view.ended?.id : undefined), batch = view?.live?.batchId ?? (view?.lately ? view.ended?.batch_id : undefined), { days, rows } = useMemory(batch);
  const [late, setLate] = useState(false), kept = useKept('tick'), returned = useReturned(), [read, setRead] = useState<Ticks | null>(null), [tapped, setTapped] = useState<{ session: string; done: Record<string, boolean> }>({ session: '', done: {} });
  const ticks = read?.session === session ? read : null, known = days !== null && !!ticks;
  // Read again whenever something that waited has gone: the queue and the server's list change together here, so no tick is away in between.
  useEffect(() => {
    let live = true; if (!session) return; const was = last?.of === `${owner} ${academy}` && last.ticks.session === session ? last.ticks : null;
    if (was) void queuedTicks(owner).then(waiting => { if (live) setRead(now => (now?.session === session ? now : { ...was, done: tickedNow([...was.done], waiting, academy, session) })); }, () => undefined);
    void (async () => { const waiting = await queuedTicks(owner).catch(() => []), saved = await savedTicks(owner, session).catch(() => undefined); if (live) setRead(now => ({ session, there: saved === undefined ? now?.there ?? true : saved !== null, done: saved === undefined && now?.session === session ? tickedNow([...now.done], waiting, academy, session) : tickedNow(saved ?? [], waiting, academy, session) })); })();
    return () => { live = false; };
  }, [session, owner, academy, kept, returned]);
  useEffect(() => { if (!batch || known) return; const timer = setTimeout(setLate, WAIT_MS, true); return () => clearTimeout(timer); }, [batch, known]);
  const clear = useCallback((of: string, key: string) => setTapped(now => { if (now.session !== of) return now; const { [key]: _, ...done } = now.done; return { session: of, done }; }), []);
  // A tick the server does not take, now or after it had waited: it goes, and the coach hears it.
  const here = useRef(session); here.current = session;
  useEffect(() => onLostTick(d => { clear(d.session, d.activity.key); setRead(now => { if (now?.session !== d.session) return now; const done = new Set(now.done); if (d.done) done.delete(d.activity.key); else done.add(d.activity.key); return { ...now, done }; }); if (here.current === d.session) onLost(); }), [clear, onLost]);
  const done = useMemo(() => { const now = new Set(ticks?.done); if (tapped.session === session) for (const [key, on] of Object.entries(tapped.done)) if (on) now.add(key); else now.delete(key); return now; }, [ticks, tapped, session]);
  useEffect(() => { if (ticks) last = { of: `${owner} ${academy}`, ticks: { ...ticks, done } }; }, [ticks, done, owner, academy]);
  const onDone = useCallback((a: ClassActivity, on: boolean) => {
    if (!session) return; setTapped(now => ({ session, done: { ...(now.session === session ? now.done : {}), [a.key]: on } }));
    void keepTick({ owner, academy, session, activity: { key: a.key, name: a.name }, done: on }).then(end => { if (end === 'saved') memoryChanged(); }, () => { clear(session, a.key); onLost(); }); // no room on the phone
  }, [session, owner, academy, onLost, clear]);
  // Once Home is drawn it is never taken away again for a class that begins or follows.
  const drawn = useRef(false); if (view && (!batch || known || late)) drawn.current = true;
  return { ready: drawn.current, rows: known && ticks.there ? rows : null, done, onDone, lastTime: useCallback(a => (days && session ? lastTime(days, a.key, t, session) : null), [days, session, t]) };
}
