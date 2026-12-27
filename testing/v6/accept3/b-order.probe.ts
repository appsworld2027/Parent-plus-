// P303-B: which stage wins when several facts are true (specification section 3), the days away at their edges, and that no setting changes the stage.
import { test } from '@playwright/test';
import { stageOf, type StageFacts } from '../../../src/v6/today/stage';
import { again, check, clock, enter, one, outlined, phone, put, shot, sql, type Facts } from './b-kit';
const NEXT: [string, number, string?][] = [['2026-12-25 16:00', 60], ['2026-12-28 16:00', 60]], RUN: [string, number, string?] = ['2026-12-24 16:00', 60], END: [string, number, string?] = ['2026-12-24 14:30', 60];
const SIGN: Record<number, RegExp> = { 2: /Tell us when you teach\./, 3: /Explore →/, 4: /Turn them into a class/, 5: /Pick a course for these/, 6: /Add your first students/, 7: /Explore what.s ready/, 8: /CLASS IN PROGRESS/i, 9: /Nice class/, 10: /READY FOR YOUR APPROVAL/i, 11: /WHILE YOU WERE AWAY/i, 12: /No rush/ };
const which = (w: string) => Object.entries(SIGN).filter(([, r]) => r.test(w)).map(([n]) => +n).filter((n, _, all) => n !== 3 || all.length === 1);
test('every mixture of the nine facts, by the table', () => {
  // My own reading of the table, line by line, first true wins.
  const table: [(f: StageFacts) => boolean, number][] = [[f => !f.signedIn, 1], [f => !f.setupFinished, 2], [f => f.classRunning, 8], [f => f.classEnded, 9], [f => (f.daysAway ?? 0) >= 30, 12], [f => (f.daysAway ?? 0) >= 7, 11], [f => f.updatesWaiting > 0, 10], [f => f.hasStudents && !f.hasClasses, 4], [f => f.hasClasses && !f.hasStudents && !f.hasCourse, 3], [f => f.hasClasses && f.hasCourse && !f.hasStudents, 6], [f => f.hasClasses && f.hasStudents && !f.hasCourse, 5]];
  let n = 0; const bad: unknown[] = []; for (let m = 0; m < 256; m++) for (const d of [null, 0, 6, 7, 29, 30, 400]) for (const u of [0, 1]) { const x = (i: number) => !!(m >> i & 1), f: StageFacts = { signedIn: x(0), setupFinished: x(1), classRunning: x(2), classEnded: x(3), hasClasses: x(4), hasStudents: x(5), hasCourse: x(6), daysAway: d, updatesWaiting: u }; n++; const want = table.find(([t]) => t(f))?.[1] ?? 7; if (stageOf(f) !== want) bad.push([f, want, stageOf(f)]); }
  check('ORDER table', !bad.length && n === 3584, { n, bad: bad.slice(0, 3) });
});
test('peeled off one by one on the screen', async ({ browser }) => {
  const o = one('b-or', 'Nila Rao', 'yoga', 'Morning group', ['Ishan Test', 'Pia Test']), p = await phone(browser); await clock(p); const all: Facts = { course: true, dates: [...NEXT, RUN, END], marks: ['2026-12-24 14:30'], drafts: ['Stretched well today.'], away: '2026-11-01 10:00' };
  put(o, all); let first = true;
  const see = async (id: string, f: Facts, want: number) => { put(o, f); const w = first ? await enter(p, o.email) : await again(p); first = false; const at = which(w), r = await outlined(p); check(`ORDER ${id}`, at.length === 1 && at[0] === want && r.length <= 1, { want, at, r, w: w.slice(60, 420) }); await shot(p, `order-${id}`); };
  await see('all-facts', all, 8);
  await see('no-running', { ...all, dates: [...NEXT, END] }, 9);
  await see('no-end-away-long', { ...all, dates: NEXT, marks: [] }, 12);
  await see('away-30', { ...all, dates: NEXT, marks: [], away: '2026-11-24 23:00' }, 12);
  await see('away-29', { ...all, dates: NEXT, marks: [], away: '2026-11-25 01:00' }, 11);
  await see('away-7', { ...all, dates: NEXT, marks: [], away: '2026-12-17 23:30' }, 11);
  await see('away-6', { ...all, dates: NEXT, marks: [], away: '2026-12-18 00:30' }, 10);
  await see('no-drafts', { course: true, dates: NEXT }, 7);
  await see('drafts-over-no-class', { classes: false, drafts: ['Stretched well today.'] }, 10);
  await see('away-over-no-course', { dates: NEXT, away: '2026-12-10 10:00' }, 11);
  await see('running-over-no-course', { kids: false, dates: [...NEXT, RUN] }, 8);
  // No setting changes it: other corrections, course style, reminder choices; same facts.
  for (const [k, v] of [['coachType', 'part_time'], ['coachType', 'academy_owner'], ['courseStyle', 'exam']]) { put(o, { course: true, dates: NEXT }); sql(`update coach_persona set prefs=prefs||'{"${k}":"${v}"}' where user_id='${o.id}'`); const w = await again(p); check(`ORDER setting ${k}=${v}`, which(w).join() === '7', { at: which(w) }); }
});
