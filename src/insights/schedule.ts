// Module M4 smart schedule observations (requirements 4.01–4.06, 4.08, 4.09, 4.11). Facts from scheduled classes only;
// an unscheduled hour is never described as the coach being free.
import { localParts } from '../classes/model';
import { nationalHoliday } from '../classes/nationalHolidays';
import type { PackCode } from '../curriculum';
import { coachingGlance } from './glance';
import { batchWeeklyRate, dayLabel, listWords, mondayFirst, monthName, toMinutes, upcoming, weekdayOf, weeklySlots, WEEKDAYS, type ScheduleInput } from './pattern';

export type ObservationKind = 'conflict' | 'holiday_conflict' | 'cancellation_impact' | 'back_to_back' | 'prep_reuse' | 'monthly_variation' | 'rhythm' | 'weekly_load';
export type Observation = { kind: ObservationKind; title: string; body: string; batchIds: string[] };
export type ObservationInput = ScheduleInput & { holidays: { on_date: string; name: string }[]; batchExpertise?: Record<string, PackCode> };

const BACK_TO_BACK_MINUTES = 10;
const HOLIDAY_DAYS = 90;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const hours = (h: number) => `${Number.isInteger(h) ? h : h.toFixed(1)} ${h === 1 ? 'hour' : 'hours'}`;
const WORDS = ['zero', 'once', 'twice', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const ORDER: ObservationKind[] = ['conflict', 'holiday_conflict', 'cancellation_impact', 'back_to_back', 'prep_reuse', 'monthly_variation', 'rhythm', 'weekly_load'];

export function scheduleObservations(input: ObservationInput): Observation[] {
  const out: Observation[] = [];
  const name = new Map(input.batches.map(b => [b.id, b.name]));
  const slots = weeklySlots(input);
  const live = upcoming(input).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const local = (iso: string) => localParts(iso, input.timezone);

  // 4.02 overlapping classes (own rule: same-academy batch overlaps must show here).
  const seen = new Set<string>();
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j];
    if (Date.parse(b.starts_at) >= Date.parse(a.ends_at)) break;
    if (a.batch_id === b.batch_id) continue;
    const date = local(a.starts_at).date, key = `${a.batch_id}|${b.batch_id}|${date}`;
    if (seen.has(key)) continue; seen.add(key);
    out.push({ kind: 'conflict', title: 'Two classes overlap', body: `${name.get(a.batch_id)} and ${name.get(b.batch_id)} overlap on ${dayLabel(date)}.`, batchIds: [a.batch_id, b.batch_id] });
  }

  // 4.08 classes on academy holidays, then on fixed national holidays (src/classes/nationalHolidays.ts) the academy has not
  // marked, looking further ahead (90 days) so a coach can plan. One card per date; the academy's own name wins.
  const horizon = upcoming(input, HOLIDAY_DAYS);
  const holidayCard = (on: typeof horizon, label: string, date: string, isNational = false) => out.push({ kind: 'holiday_conflict', title: 'A holiday on a class day',
    body: `${plural(on.length, 'class', 'classes')} ${on.length === 1 ? 'falls' : 'fall'} on ${label} (${dayLabel(date)})${isNational ? ', a national holiday' : ''}. Decide whether to keep or move them.`, batchIds: [...new Set(on.map(s => s.batch_id))] });
  const marked = new Set(input.holidays.map(h => h.on_date));
  for (const h of input.holidays) {
    const on = horizon.filter(s => local(s.starts_at).date === h.on_date);
    if (on.length) holidayCard(on, h.name, h.on_date);
  }
  const national = new Map<string, typeof horizon>();
  for (const s of horizon) { const d = local(s.starts_at).date; if (!marked.has(d) && nationalHoliday(d)) national.set(d, [...(national.get(d) ?? []), s]); }
  for (const [d, on] of [...national].sort(([a], [b]) => a.localeCompare(b))) holidayCard(on, `${nationalHoliday(d)}`, d, true);

  // 4.06 cancellations this calendar month.
  const nowLocal = local(input.now.toISOString()), month = nowLocal.date.slice(0, 7);
  const active = new Set(input.batches.filter(b => !b.archived_at).map(b => b.id));
  const thisMonth = input.sessions.filter(s => active.has(s.batch_id) && local(s.starts_at).date.startsWith(month));
  const cancelled = thisMonth.filter(s => s.status === 'cancelled').length;
  if (cancelled) {
    const remain = thisMonth.filter(s => s.status === 'scheduled' && Date.parse(s.starts_at) > input.now.getTime()).length;
    out.push({ kind: 'cancellation_impact', title: 'Cancelled classes this month', body: `${plural(cancelled, 'class', 'classes')} cancelled this month. ${plural(remain, 'class', 'classes')} remain in ${monthName(Number(month.slice(5)))}.`, batchIds: [] });
  }

  // 4.01 back-to-back classes (gap under 10 minutes), summarised once.
  const b2bDays = new Set<number>(), b2bBatches = new Set<string>();
  for (let d = 0; d < 7; d++) {
    const day = slots.filter(s => s.weekday === d).sort((a, b) => a.time.localeCompare(b.time));
    for (let i = 1; i < day.length; i++) {
      const gap = toMinutes(day[i].time) - (toMinutes(day[i - 1].time) + day[i - 1].minutes);
      if (gap >= 0 && gap < BACK_TO_BACK_MINUTES) { b2bDays.add(d); b2bBatches.add(day[i].batchId); b2bBatches.add(day[i - 1].batchId); }
    }
  }
  if (b2bDays.size) {
    const ids = input.batches.map(b => b.id).filter(id => b2bBatches.has(id));
    const who = ids.length === 1 ? `Two ${name.get(ids[0])} classes` : listWords(ids.map(id => name.get(id) ?? ''));
    out.push({ kind: 'back_to_back', title: 'A little breathing room?',
      body: `${who} run back to back on ${listWords([...b2bDays].sort(mondayFirst).map(d => WEEKDAYS[d]))}. Explore a short transition between classes.`, batchIds: ids });
  }

  // 4.09 preparation reuse across batches of the same subject.
  const bySubject = new Map<string, string[]>();
  for (const b of input.batches.filter(x => !x.archived_at)) {
    const code = input.batchExpertise?.[b.id];
    if (!code || code === 'general' || !slots.some(s => s.batchId === b.id)) continue;
    bySubject.set(code, [...(bySubject.get(code) ?? []), b.id]);
  }
  for (const ids of bySubject.values()) if (ids.length >= 2) out.push({ kind: 'prep_reuse', title: `Prepare once. Adapt ${ids.length === 2 ? 'twice' : `${WORDS[ids.length] ?? ids.length} times`}.`,
    body: 'If your batches are at similar skill levels, a common lesson framework could reduce preparation work.', batchIds: ids });

  // 4.04 monthly variation over the next three calendar months.
  if (slots.length) {
    let y = Number(month.slice(0, 4)), m = Number(month.slice(5));
    const counts: { m: number; n: number }[] = [];
    for (let k = 0; k < 3; k++) {
      m++; if (m > 12) { m = 1; y++; }
      const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
      let n = 0;
      for (let d = 1; d <= days; d++) { const wd = weekdayOf(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`); n += slots.filter(s => s.weekday === wd).reduce((a, s) => a + s.perWeek, 0); }
      n = Math.round(n);
      counts.push({ m, n });
    }
    if (new Set(counts.map(c => c.n)).size > 1) out.push({ kind: 'monthly_variation', title: 'Not every month looks the same.',
      body: `Your class count changes with the calendar: ${listWords(counts.map(c => `${c.n} in ${monthName(c.m)}`))}, because some months have more of your class days.`, batchIds: [] });
  }

  // 4.05 rhythm: days between a batch's recurring classes; batches with the same days are described once.
  const rhythms = new Map<string, string[]>();
  const rate = batchWeeklyRate(input, slots);
  for (const b of input.batches) {
    const days = [...new Set(slots.filter(s => s.batchId === b.id).map(s => s.weekday))].sort(mondayFirst);
    if (days.length < 2 || (rate.get(b.id) ?? 0) < days.length) continue; // not a weekly pattern (e.g. fortnightly)
    const key = days.join(',');
    rhythms.set(key, [...(rhythms.get(key) ?? []), b.id]);
  }
  for (const [key, ids] of rhythms) {
    const days = key.split(',').map(Number);
    const gaps = days.map((d, i) => { const next = days[(i + 1) % days.length]; return ((next - d + 7) % 7) || 7; });
    const body = days.length === 7 ? `You teach ${ids.length === 1 ? 'this batch' : 'these batches'} every day.`
      : `${listWords(days.map(d => WEEKDAYS[d]))}: your classes are ${listWords(gaps.map(String))} ${gaps.every(g => g === 1) ? 'day' : 'days'} apart.`;
    out.push({ kind: 'rhythm', title: 'Your coaching rhythm', body, batchIds: ids });
  }

  // 4.03 weekly load.
  if (slots.length) {
    const g = coachingGlance(input);
    const every = g.weeklySessions < 1 ? Math.round(1 / g.weeklySessions) : 0;
    const body = every > 1
      ? `1 class every ${['', '', 'two', 'three', 'four'][every] ?? every} weeks (${hours(Math.round((g.weeklyHours / g.weeklySessions) * 10) / 10)}).`
      : `${plural(g.weeklySessions, 'class', 'classes')} and ${hours(g.weeklyHours)} a week, across ${plural(g.perDay.filter(n => n > 0).length, 'day')}.`;
    out.push({ kind: 'weekly_load', title: 'Your week', body, batchIds: [] });
  }
  return out.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
}
