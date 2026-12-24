// P296 lane WHY: each surprise of the matrix asked again, one cause at a time.
import { expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' })); vi.mock('expo-image-picker', () => ({})); vi.mock('expo-secure-store', () => ({}));
vi.mock('../../../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => undefined } }));
import { kitToAsk, offeredTo, planOf } from '../../../../src/v6/classes/picked';
import { fourWeeks, monthForPage } from '../../../../src/v6/classes/month';
import { buildToday, type TodayRows } from '../../../../src/v6/today/model';
import { createLibrary } from '../../../../src/library';
import { BANDS, COURSES } from './expected';
import { csv, factsOf, pack, rowsOf, save, sessionsOf, STARTED, TZ } from './kit';
const ses = sessionsOf(2, 8);
it('KIT: lessons no answer can ever open', async () => {
  const out: Record<string, unknown>[] = [];
  for (const code of COURSES) { const { pack: p } = await pack(code); if (!p.physical) continue;
    for (const band of BANDS) { const have: string[] = []; const f = () => factsOf(rowsOf({ band, have, sessions: ses }), code, ses[0]); for (let i = 0; i < 12; i++) { const q = kitToAsk(p, f()); if (!q.length) break; have.push(...q); }
      const now = new Set(offeredTo(p, f()).sessionTemplates.map(t => t.id)), forAge = p.sessionTemplates.filter(t => t.ageBands.includes(band)), all = [...new Set(p.sessionTemplates.flatMap(t => t.equipment))], could = offeredTo(p, factsOf(rowsOf({ band, have: all, sessions: ses }), code, ses[0])).sessionTemplates;
      out.push({ course: code, age: band, writtenForAge: forAge.length, couldOpenWithAllKit: could.length, reachable: now.size, asked: have.join('+') || 'nothing', shutOut: could.filter(t => !now.has(t.id)).map(t => `${t.id} [${t.equipment.join(', ')}]`).join('; '), monthOnPage: monthForPage(p, band)?.weeks.map(w => w.theme).join(' > ') ?? '-', monthOfClass: fourWeeks(p, f())?.weeks.map(w => w.theme).join(' > ') ?? '-' }); } }
  csv('kit-reach.csv', out); expect(out.length).toBeGreaterThan(20);
});
it('MOVE: one class moved to another day', async () => {
  const out: Record<string, unknown>[] = [];
  for (const code of ['drawing', 'phonetics', 'chess', 'football', 'maths', 'dance']) for (const [way, days] of [['Wed class to Friday, same week', 2], ['Wed class of week 3 to Monday of week 4', 5], ['Monday class of week 3 to the Saturday before', -2]] as const) {
    const { pack: p } = await pack(code), moved = ses.map(s => (s.id === (days === -2 ? 'b1-2-1' : 'b1-2-3') ? { ...s, starts_at: new Date(Date.parse(s.starts_at) + days * 864e5).toISOString(), ends_at: new Date(Date.parse(s.ends_at) + days * 864e5).toISOString(), moved: true } : s)).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    const name = (list: typeof ses) => list.map(s => planOf(p, factsOf(rowsOf({ band: '9-12', sessions: list }), code, s), s)?.title ?? '-'), before = name(ses), after = name(moved);
    out.push({ course: code, way, twiceRunning: after.filter((x, i) => i && x === after[i - 1]).length, before: before.slice(2, 9).join(' | '), after: after.slice(2, 9).join(' | ') });
  }
  csv('moved.csv', out); expect(out.length).toBe(18);
});
it('WEEK: what Today says about the month, weeks 1 to 30, and with a second class confirmed later', () => {
  const lib = createLibrary({ subject: 'chess', subjectName: 'chess' }), all = [...sessionsOf(2, 30), ...sessionsOf(1, 30, 60, 'b2')], lines: string[] = [];
  const rows = (now: Date, started: Record<string, string>): TodayRows => ({ timezone: TZ, batches: [{ id: 'b1', name: 'Chess A' }, { id: 'b2', name: 'Chess B' }], sessions: all.filter(s => Math.abs(Date.parse(s.starts_at) - now.getTime()) < 84 * 864e5).map(s => ({ ...s, status: 'scheduled' })) as never, studentCount: 3, studentNames: [], batchStudents: { b1: 3 }, courseSince: Object.values(started).sort()[0] ?? null, runs: [], drafts: [], draftKids: {}, everyone: [], lastFeedbackAt: null, marks: {}, present: {}, lastSeenAt: null, teach: { timezone: TZ, batches: [], students: [], enrolments: [], sessions: [], started } });
  for (const w of [1, 2, 3, 4, 5, 6, 8, 12, 13, 20, 30]) { const now = new Date(Date.parse(STARTED) + (w - 1) * 7 * 864e5 + 3600e3), v = buildToday(rows(now, { b1: STARTED }), now); lines.push(`week ${w} after approval: stage ${v.stage}, Today says "${v.course!.week === 1 ? 'Week 1 of 4 (ready line)' : lib.text('today.week-n-of-4-is-ready' as never, { week: v.course!.week } as never)}"`); }
  const now = new Date(Date.parse(STARTED) + 21 * 864e5 + 3600e3 * 24 * 1.5), v = buildToday(rows(now, { b1: STARTED, b2: now.toISOString() }), now); lines.push(`Chess A approved 3 weeks ago, Chess B approved today; next class ${v.next?.batchName}: Today says week ${v.course?.week} of 4`);
  save('today-week.txt', lines.join('\n') + '\n'); expect(lines.length).toBe(12);
});
