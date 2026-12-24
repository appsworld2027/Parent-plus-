// P296 lanes TIME, NAME, ASK, WORD, GROW: long courses and uneven weeks, class names, parents' questions, feedback words and page words, growth numbers. Expected: expected.ts.
import { expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { timezone: 'Asia/Kolkata' } }) }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' })); vi.mock('expo-image-picker', () => ({})); vi.mock('expo-secure-store', () => ({}));
vi.mock('../../../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => undefined } }));
import { PACK_MANIFESTS, agesOfClass, subjectOfClass, type AgeBand, type PackCode } from '../../../../src/curriculum';
import { createLibrary, loadThemeCopy, type AppTextKey } from '../../../../src/library';
import { coachFrom } from '../../../../src/v6/shell/V6Look';
import { offeredTo, planOf } from '../../../../src/v6/classes/picked';
import { fourWeeks } from '../../../../src/v6/classes/month';
import { roadLine } from '../../../../src/v6/classes/picked';

const DRAWN = ['drawing', 'phonetics', 'gymnastics', 'football'];
import { skillsFor, suggestedFor } from '../../../../src/v6/students/taught';
import { warmUp } from '../../../../src/v6/classes/SavedIdeas';
import { answerFor, assemble, draftPage } from '../../../../src/v6/parent/page';
import { coachTypeOf, growthSteps } from '../../../../src/v6/growth/coachTypeOf';
import { weekFacts } from '../../../../src/v6/growth/schedule';
import { matchIntent } from '../../../../src/faq';
import { ASKED, BANDS, COURSES, NAMES } from './expected';
import { csv, factsOf, pack, rowsOf, save, sessionsOf, TZ } from './kit';

it('TIME: 30 weeks, and weeks with an extra or a missing class', async () => {
  const out: Record<string, unknown>[] = [];
  for (const code of COURSES) { const { pack: p } = await pack(code);
    for (const band of BANDS) for (const [way, make] of [
      ['30 even weeks', (s: ReturnType<typeof sessionsOf>) => s],
      ['week 3 has one class more', (s: ReturnType<typeof sessionsOf>) => [...s, { ...s[0], id: 'x', week: 3, starts_at: '2026-10-23T10:30:00.000Z', ends_at: '2026-10-23T11:30:00.000Z' }].sort((a, b) => a.starts_at.localeCompare(b.starts_at))],
      ['week 3 has one class less', (s: ReturnType<typeof sessionsOf>) => s.filter(x => !(x.week === 3 && x.id.endsWith('-3')))],
    ] as const) { const ses = make(sessionsOf(2, 30)), r = rowsOf({ band, sessions: ses }), f = factsOf(r, code, ses[0]), fit = offeredTo(p, f).sessionTemplates.length; if (fit < 2) continue;
      const ids = ses.map(s => planOf(p, factsOf(r, code, s), s)?.templateId ?? '-'), twice = ids.flatMap((x, i) => (i && x === ids[i - 1] ? [`week ${ses[i].week}: ${x}`] : [])); let gap = 99, at = 0; ids.forEach((x, i) => { const j = ids.lastIndexOf(x, i - 1); if (i && j >= 0 && i - j < gap) { gap = i - j; at = ses[i].week; } });
      const never = offeredTo(p, f).sessionTemplates.filter(t => !ids.includes(t.id)).map(t => t.id);
      out.push({ course: code, age: band, way, fit, twiceRunning: twice.length, where: twice.slice(0, 3).join('; '), smallestGap: gap, inWeek: at, neverTaught: never.join(' ') }); }
  }
  csv('time.csv', out); expect(out.length).toBeGreaterThan(100);
});
it('NAME: subject and age read from the names tutors write', () => {
  const out = NAMES.map(n => { const s = subjectOfClass({ className: n.name, subjects: n.subjects }), b = agesOfClass({ className: n.name }) ?? null; return { name: n.name, coachTeaches: n.subjects.join('+'), expectCourse: n.code, course: s.code, by: s.by, courseOk: s.code === n.code, expectAge: n.band ?? 'not said', age: b ?? 'not said', ageOk: b === n.band }; });
  csv('names.csv', out); expect(out.some(x => x.courseOk && x.ageOk)).toBe(true);
});
it('ASK: every question to four coaches', () => {
  const lib = createLibrary({ subject: 'chess', subjectName: 'chess' }), out: Record<string, unknown>[] = [];
  const t = (label: string, day: string, time: string, minutes = 60) => ({ label, day, time, minutes, seats: null });
  const pages = {
    full: draftPage({ activity: 'Chess', about: 'Chess in small steps', age_group: '8 to 12', area: 'Kothrud, Pune', price_note: '₹900 a month' }, { timings: [t('Juniors', 'Mon', '16:00'), t('Seniors', 'Sat', '10:00', 90)] } as never, 'Ananya'),
    bare: draftPage({ activity: 'Chess', about: '', age_group: '', area: '', price_note: '' }, {}, 'Ananya'),
  };
  pages.full.timings = [t('Juniors', 'Mon', '16:00'), t('Seniors', 'Sat', '10:00', 90)] as never;
  for (const [who, page] of Object.entries(pages)) { const p = assemble(page, null, { ref: null, address: 'x', answers: null }); for (const a of ASKED) { const s = answerFor(a.q, p, lib); out.push({ coach: who, question: a.q, intent: matchIntent(a.q) ?? '-', needs: a.needs, answeredAsFact: s.known, words: s.text, suspicious: s.known && a.needs === 'never' }); } }
  csv('answers.csv', out); expect(out.length).toBe(ASKED.length * 2);
});
it('WORD: what 27 kinds of coach read on the course, feedback, ideas and page screens', async () => {
  const out: Record<string, unknown>[] = [];
  for (const code of COURSES) { const { pack: p } = await pack(code), me = coachFrom({ name: 'Ananya', subjects: [code], gender: 'F' } as never), lib = createLibrary({ subject: me.subject, lookSubject: me.home, subjectName: me.subjectName, themeCopy: await loadThemeCopy(code) } as never), t = lib.text, drawn = DRAWN.includes(me.subject);
    for (const band of [...BANDS, null] as (AgeBand | null)[]) { const ses = sessionsOf(2, 2), r = rowsOf({ band, sessions: ses }), plans = ses.map(s => planOf(p, factsOf(r, code, s), s)), f = factsOf(r, code, ses[0]), said = plans.map(plan => suggestedFor({ pack: p, facts: f, plan, lib, tapped: [], said: [] }));
      out.push({ course: code, uses: p.code, age: band ?? 'unknown', subjectName: me.subjectName, look: me.home, roadTitle: drawn ? t(`roadmap.title-${me.subject}` as AppTextKey) : lib.themeText('roadmap.title'), roadLine: t(roadLine(f.course)), month: fourWeeks(p, f)?.weeks.map(w => w.theme).join(' > ') ?? '-', pageMonth: fourWeeks(p, { ageBand: band ?? undefined })?.weeks.map(w => w.theme).join(' > ') ?? '-',
        skills: skillsFor(p, f, { plan: plans[0] }).join(' | '), topics: said.map(s => s.topic || '(empty)').join(' | '), home: said[0].home || '(empty)', lessons: plans.map(x => x?.title ?? '-').join(' | '), warmUp: warmUp(offeredTo(p, f)), about: lib.themeText('page.about', { name: 'Ananya' }), headline: lib.themeText('page.headline', { name: 'Ananya' }), gains: t((drawn ? `profprev.gains-${me.subject}` : 'brochure.gains-any') as AppTextKey) }); } }
  csv('words.csv', out); expect(out.length).toBe(COURSES.length * 5);
});
it('GROW: numbers and steps of 12 made-up weeks', () => {
  const now = new Date('2026-12-24T04:00:00Z'), at = (d: number, h: number, min: number, m = 60, batch = 'b1', status = 'scheduled') => { const a = Date.UTC(2026, 11, 24 + d, h, min); return { id: `${batch}${d}${h}${min}`, batch_id: batch, starts_at: new Date(a).toISOString(), ends_at: new Date(a + m * 60000).toISOString(), status }; };
  const weekly = (d: number, h: number, m = 60, b = 'b1', every = 1, n = 5) => Array.from({ length: n }, (_, i) => at(d + i * 7 * every, h, 0, m, b)).filter(s => Date.parse(s.starts_at) > now.getTime() && Date.parse(s.starts_at) <= now.getTime() + 28 * 864e5);
  // Hand sums: classes a week x 52 / 12 and x 52 (V6-R-28).
  const cases: [string, ReturnType<typeof weekly>, number, number, number][] = [
    ['one class a week', weekly(1, 10), 1, 4, 52], ['three a week', [...weekly(1, 10), ...weekly(3, 10), ...weekly(5, 10)], 3, 13, 156], ['three of 45 minutes', [...weekly(1, 10, 45), ...weekly(3, 10, 45), ...weekly(5, 10, 45)], 3, 13, 156], ['three of 120 minutes', [...weekly(1, 10, 120), ...weekly(3, 10, 120), ...weekly(5, 10, 120)], 3, 13, 156],
    ['every other week', weekly(2, 10, 60, 'b1', 2), 0.5, 2, 26], ['one cancelled of four', weekly(1, 10).map((s, i) => (i === 1 ? { ...s, status: 'cancelled' } : s)), 1, 4, 52], ['new coach, first class on Sunday, two weeks planned', weekly(3, 10, 60, 'b1', 1, 2), 1, 4, 52],
    ['a one-time workshop beside a weekly class', [...weekly(1, 10), at(4, 6, 0, 180, 'w')], 1, 4, 52], ['same batch, one extra class', [...weekly(1, 10), at(6, 8, 0)], 1, 4, 52], ['all of next week cancelled (holiday)', [...weekly(1, 10), ...weekly(3, 10)].map(s => (Date.parse(s.starts_at) < now.getTime() + 9 * 864e5 ? { ...s, status: 'cancelled' } : s)), 2, 9, 104],
    ['the last class of a course that ends', [at(2, 10, 0)], 0, 0, 0], ['two weeks cancelled of four, twice a week', [...weekly(1, 10), ...weekly(3, 10)].map(s => (Date.parse(s.starts_at) < now.getTime() + 15 * 864e5 ? { ...s, status: 'cancelled' } : s)), 2, 9, 104],
  ];
  const out = cases.map(([name, sessions, want, month, year]) => { const w = weekFacts({ batches: [{ id: 'b1', name: 'A' }, { id: 'w', name: 'Workshop' }], sessions }, now, TZ), truth = Math.round(sessions.filter(s => s.status !== 'cancelled').reduce((n, s) => n + (Date.parse(s.ends_at) - Date.parse(s.starts_at)) / 36e5, 0) / 4 * 52); return { week: name, expectWeek: want, sessions: w.rare ? `rare (${w.sessions})` : w.sessions, expectMonth: month, perMonth: w.perMonth, expectYear: year, hoursYear: w.hoursYear, hoursByTheClock: truth, days: w.days, batches: w.batches, low: w.low, high: w.high, ok: w.perMonth === month && w.hoursYear === year }; });
  csv('growth.csv', out);
  const c = (day: number, from: string, minutes = 60, batch = 'b1', place = '') => ({ day, from, minutes, batch, place });
  const types = ([['weekend only, 2 classes', { kind: 'independent', students: 8, week: [c(5, '10:00'), c(6, '10:00')] }], ['home tutor, 2 afternoons, 4 children', { kind: 'independent', students: 4, week: [c(0, '16:00'), c(2, '16:00')] }], ['weekday mornings only', { kind: 'independent', students: 12, week: [c(1, '09:00'), c(3, '09:00')] }],
    ['two places, 4 batches', { kind: 'independent', students: 40, week: [c(0, '16:00', 60, 'b1', 'Kothrud'), c(1, '16:00', 60, 'b2', 'Baner'), c(2, '16:00', 60, 'b3', 'Baner'), c(3, '16:00', 60, 'b4', 'Kothrud')] }], ['staff, no students yet', { kind: 'academy_owner', students: 0, week: [c(0, '16:00')] }], ['no classes yet, 5 students', { kind: 'independent', students: 5, week: [] }]] as const)
    .map(([who, f]) => ({ who, type: coachTypeOf({ ...f, stage: 7 } as never), steps: growthSteps(f.week as never).join(' ') })); csv('types.csv', types); save('courses.txt', Object.keys(PACK_MANIFESTS).filter(k => (PACK_MANIFESTS[k as PackCode] as { held?: string }).held).join(' ') + ' held\n');
  expect(out.find(x => x.week === 'three a week')!.ok).toBe(true);
});
