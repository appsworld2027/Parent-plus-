// What Home shows of the memory: the ticks of the running class and what was said last time, and whether the class that just ended is reviewed (V6.6-CHG-43, 44). Read only while there is such a class.
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ClassMemoryRow } from '../../contracts/classReview';
import { useLook } from '../../ui/v6/look';
import type { ClassActivity } from '../classes/activities';
import { lastTime, memoryChanged, ownRow, useMemory } from '../memory';
import { keepTick, queuedTicks, useKept } from '../outbox';
import type { Item } from '../outbox/outbox';
import { tickedNow, type TickData } from '../outbox/ticks';
import type { TodayView } from './model';

/** Home does not wait longer than this for the memory: it is shown without it, and it comes by itself. */
const WAIT_MS = 2500;
const NONE: Item<TickData>[] = [];
export type During = { ready: boolean; rows: ClassMemoryRow[] | null; done: ReadonlySet<string>; lastTime: (a: ClassActivity) => string | null; onDone: (a: ClassActivity, done: boolean) => void };
export function useDuring(view: TodayView | null, owner: string, academy: string, onLost: () => void): During {
  const { t } = useLook(), session = view?.live?.sessionId ?? (view?.lately ? view.ended?.id : undefined), batch = view?.live?.batchId ?? (view?.lately ? view.ended?.batch_id : undefined), { days, rows } = useMemory(batch), known = days !== null;
  const [late, setLate] = useState(''), kept = useKept('tick'), [waiting, setWaiting] = useState<Item<TickData>[]>(NONE), [tapped, setTapped] = useState<{ session: string; done: Record<string, boolean> }>({ session: '', done: {} });
  useEffect(() => { if (!batch || known) return; const timer = setTimeout(setLate, WAIT_MS, batch); return () => clearTimeout(timer); }, [batch, known]);
  useEffect(() => { let live = true; if (session) void queuedTicks(owner).then(all => { if (live) setWaiting(all); }, () => undefined); return () => { live = false; }; }, [session, owner, kept]);
  const done = useMemo(() => { const now = session ? tickedNow(ownRow(rows, session)?.done.map(d => d.key) ?? [], waiting, academy, session) : new Set<string>(); if (tapped.session === session) for (const [key, on] of Object.entries(tapped.done)) if (on) now.add(key); else now.delete(key); return now; }, [rows, waiting, academy, session, tapped]);
  const onDone = useCallback((a: ClassActivity, on: boolean) => {
    if (!session) return; const put = (value?: boolean) => setTapped(now => { const { [a.key]: _, ...rest } = now.session === session ? now.done : {}; return { session, done: value === undefined ? rest : { ...rest, [a.key]: value } }; });
    put(on); void keepTick({ owner, academy, session, activity: { key: a.key, name: a.name }, done: on }).then(end => { if (end === false) { put(); onLost(); } else if (end === 'saved') memoryChanged(); }, () => { put(); onLost(); });
  }, [session, owner, academy, onLost]);
  return { ready: !batch || known || late === batch, rows: known ? rows : null, done, onDone, lastTime: useCallback(a => (days && session ? lastTime(days, a.key, t, session) : null), [days, session, t]) };
}
