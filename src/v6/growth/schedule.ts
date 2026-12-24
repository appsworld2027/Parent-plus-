// The coach's typical week behind Growth, At a glance, Schedule observations and the simulator (V6-R-28). Worked out from the classes really planned.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { supabase } from '../../auth/client';
import type { ClassSession } from '../../classes/model';
import { upcoming, weeklySlots } from '../../insights';
import type { Batch } from '../../roster/model';
import { assertWithinPages } from '../../shared/paging';
import { seen, useReturned } from '../shell/seen';
import { batchNames as staffBatchNames, type BatchNamesRead } from '../../staff/staffBatches';

export type Week = {
  /** Classes a week, rounded; `rare`: less than one a week. */
  sessions: number; rare: boolean; days: number; batches: number;
  perMonth: number; hoursYear: number;
  /** Two classes of one day less than `BUFFER` minutes apart. */
  backToBack: boolean;
  /** The quietest and the busiest of the next twelve calendar months. */
  low: number; high: number;
  /** Days of the week with a class; 0 is Sunday. */
  weekdays: number[];
  /** Classes are planned, but none comes back every week (QA-DEF-13620). */
  single?: true;
};
export type WeekRows = { batches: { id: string; name: string }[]; sessions: { id: string; batch_id: string; starts_at: string; ends_at: string; status: string }[] };
export const NO_WEEK: Week = { sessions: 0, rare: false, days: 0, batches: 0, perMonth: 0, hoursYear: 0, backToBack: false, low: 0, high: 0, weekdays: [] };
const BUFFER = 5, PAGE = 1000, DAY = 86_400_000, WINDOW_DAYS = 28; // V6 suggests "a 5 to 10 minute buffer"

const toMinutes = (time: string) => { const [h, m] = time.split(':').map(Number); return h * 60 + m; };
export function weekFacts(rows: WeekRows, now: Date, timezone: string): Week {
  const slots = weeklySlots({ batches: rows.batches.map(b => ({ ...b, archived_at: null })) as unknown as Batch[], sessions: rows.sessions as unknown as ClassSession[], now, timezone }, { repeating: true });
  if (!slots.length) { const planned = new Set(upcoming({ batches: rows.batches.map(b => ({ ...b, archived_at: null })) as unknown as Batch[], sessions: rows.sessions as unknown as ClassSession[], now, timezone }).map(s => s.batch_id)).size; return planned ? { ...NO_WEEK, batches: planned, single: true } : NO_WEEK; }
  const rate = slots.reduce((n, s) => n + s.perWeek, 0), byDay = [0, 1, 2, 3, 4, 5, 6].map(d => slots.filter(s => s.weekday === d).sort((a, b) => a.time.localeCompare(b.time)));
  const backToBack = byDay.some(day => day.some((s, i) => i > 0 && toMinutes(s.time) - (toMinutes(day[i - 1].time) + day[i - 1].minutes) < BUFFER));
  const [year, month] = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now).split('-').map(Number);
  const months = Array.from({ length: 12 }, (_, i) => {
    const last = new Date(Date.UTC(year, month + i + 1, 0)); let n = 0;
    for (let d = 1; d <= last.getUTCDate(); d++) n += byDay[new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), d)).getUTCDay()].reduce((a, s) => a + s.perWeek, 0);
    return Math.round(n);
  });
  return { sessions: Math.max(1, Math.round(rate)), rare: rate < 0.95, days: byDay.filter(d => d.length).length, batches: new Set(slots.map(s => s.batchId)).size,
    perMonth: Math.round(rate * 52 / 12), hoursYear: Math.round(rate * 52), backToBack, low: Math.min(...months), high: Math.max(...months), weekdays: byDay.flatMap((d, i) => (d.length ? [i] : [])) };
}

type Res = { data: unknown; error: unknown };
type Query = PromiseLike<Res> & { [k in 'select' | 'eq' | 'gte' | 'lte' | 'order' | 'range' | 'is']: (...a: unknown[]) => Query };
export type WeekClient = { from: (table: string) => unknown };
/** Only names, never a fee: a staff coach may open Growth too. */
export async function loadWeek(academyId: string, timezone: string, now = new Date(), client = supabase as unknown as WeekClient | null, names = staffBatchNames): Promise<Week> {
  if (!client) throw new Error('Client unavailable');
  const own = (table: string, columns: string) => (client.from(table) as Query).select(columns).eq('academy_id', academyId);
  const [batches, sessions] = await Promise.all([
    names(academyId, () => own('batches', 'id,name').is('archived_at', null).order('name') as unknown as PromiseLike<BatchNamesRead>).then(r => { if (r.error) throw r.error; return r.data ?? []; }),
    (async () => { const rows: WeekRows['sessions'] = [];
      for (let at = 0; ; at += PAGE) {
        assertWithinPages(at, PAGE, 'class_sessions');
        const r = await own('class_sessions', 'id,batch_id,starts_at,ends_at,status').gte('starts_at', now.toISOString()).lte('starts_at', new Date(now.getTime() + WINDOW_DAYS * DAY).toISOString()).order('starts_at').order('id').range(at, at + PAGE - 1);
        if (r.error) throw r.error;
        const page = (r.data ?? []) as WeekRows['sessions']; rows.push(...page);
        if (page.length < PAGE) return rows;
      } })(),
  ]);
  return weekFacts({ batches, sessions }, now, timezone);
}

/** week: null while it is being read. */
export function useWeek(): { week: Week | null; failed: boolean; reload: () => void } {
  const { academy } = useAuth(), id = academy?.id ?? null, timezone = academy?.timezone ?? 'Asia/Kolkata';
  const [read, setRead] = useState<{ id: string | null; week: Week } | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0), latest = useRef(0), returned = useReturned();
  useEffect(() => {
    const turn = ++latest.current; setFailed(false);
    if (!id) { setRead({ id, week: NO_WEEK }); return; }
    seen.read(`week ${id} ${timezone}`, () => loadWeek(id, timezone)).then(week => { if (turn === latest.current) setRead({ id, week }); }, () => { if (turn === latest.current) { setRead(null); setFailed(true); } });
    return () => { latest.current++; };
  }, [id, timezone, again, returned]);
  return { week: read && read.id === id ? read.week : null, failed, reload: useCallback(() => setAgain(n => n + 1), []) };
}
