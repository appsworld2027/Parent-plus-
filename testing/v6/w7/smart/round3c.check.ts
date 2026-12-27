// P296 round 3: a class that already runs (one to four weeks of classes) and then gets its course. Is its first lesson one of week 1, and does any lesson come twice running from there? All courses, known ages, 1 to 5 classes a week, each day of the week for the approval.
import { expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { monthOffered } from '../../../../src/v6/classes/course';
import { planOf } from '../../../../src/v6/classes/picked';
import { BANDS, COURSES } from './expected';
import { csv, factsOf, pack, rowsOf } from './kit';
const DAYS: Record<number, number[]> = { 1: [2], 2: [1, 3], 3: [0, 2, 4], 5: [0, 1, 2, 3, 4] };
it('approval in the middle', async () => { const bad: Record<string, unknown>[] = [], sum: Record<string, number> = {}; let twice = 0;
  for (const code of COURSES) { const { pack: p } = await pack(code); for (const band of BANDS) for (const per of [1, 2, 3, 5]) for (const history of [0, 1, 4]) for (const day of history ? [0, 2, 4] : [0]) {
    const ses = Array.from({ length: history + 5 }, (_, w) => DAYS[per].map(d => { const a = Date.UTC(2026, 9, 5 + w * 7 + d, 10, 30); return { id: `s${w}-${d}`, batch_id: 'b1', starts_at: new Date(a).toISOString(), ends_at: new Date(a + 36e5).toISOString() }; })).flat();
    const started = new Date(Date.UTC(2026, 9, 5 + history * 7 + day, 3)).toISOString(), i = ses.findIndex(s => s.starts_at > started), before = rowsOf({ band, sessions: ses, started: null }), r = rowsOf({ band, sessions: ses, started, }); r.now = before.now = started;
    const month = monthOffered(p, factsOf(before, code, ses[i])); if (!month) continue; r.weeks = { b1: month.weeks.map(w => w.theme) };
    const key = `per ${per} history ${history}`; sum[`${key} all`] = (sum[`${key} all`] ?? 0) + 1; const ids = ses.map(s => planOf(p, factsOf(r, code, s), s)?.templateId ?? '-'); if (ids.slice(i, i + 12).some((x, k, a) => k && x === a[k - 1])) twice++;
    if (!month.weeks[0].templateIds.includes(ids[i])) { sum[`${key} not week 1`] = (sum[`${key} not week 1`] ?? 0) + 1; bad.push({ course: code, age: band, perWeek: per, historyWeeks: history, approvedOnDay: day, first: ids[i], itsWeek: month.weeks.findIndex(w => w.templateIds.includes(ids[i])) + 1, week1: month.weeks[0].templateIds.join(' '), last5before: ids.slice(Math.max(0, i - 5), i).join(' ') }); } } }
  csv('r3-running-class.csv', bad); console.log(JSON.stringify(sum, null, 1), 'twice running', twice, bad.filter(x => x.itsWeek === 4).length, 'open with a week 4 lesson'); console.log(bad.slice(0, 6)); expect(Object.keys(sum).length).toBeGreaterThan(5); });
