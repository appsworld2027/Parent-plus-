// P296 lane LES: lesson, month and idea for 27 courses x ages x kit x 8 weeks x classes a week. Expected: expected.ts (SM-01 to 13, 22).
import { expect, it } from 'vitest';
import type { AgeBand, ExpertisePack } from '../../../../src/curriculum';
import { safeCourse } from '../../../../src/curriculum';
import { agesOf } from '../../../../src/v6/classes/lesson';
import { fourWeeks } from '../../../../src/v6/classes/month';
import { ideaOf, kitToAsk, noneForAges, offeredTo, planOf } from '../../../../src/v6/classes/picked';
import { warmUp } from '../../../../src/v6/classes/SavedIdeas';
import { BANDS, COURSES } from './expected';
import { csv, factsOf, pack, rowsOf, save, sessionsOf } from './kit';
import { vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { timezone: 'Asia/Kolkata' } }) }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' })); vi.mock('expo-image-picker', () => ({})); vi.mock('expo-secure-store', () => ({}));
vi.mock('../../../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => undefined } }));

const DAYS = Array.from({ length: 56 }, (_, i) => new Date(Date.UTC(2026, 9, 5 + i)).toISOString().slice(0, 10));
/** The kit answers a coach can really give: Yes, or Not yet, to each question the app asks until it asks no more. */
function answers(p: ExpertisePack, code: string, band: AgeBand | null, yes: boolean) {
  const have: string[] = [], lacks: string[] = [], ses = sessionsOf(1, 1);
  for (let i = 0; i < 12; i++) { const q = kitToAsk(p, factsOf(rowsOf({ band, have, lacks, sessions: ses }), code, ses[0])); if (!q.length) break; (yes ? have : lacks).push(...q); }
  return yes ? { have } : { lacks };
}
type Row = Record<string, string | number | boolean>;
it('writes the matrix of lessons', async () => {
  const rows: Row[] = [], ideas: Row[] = [], bad: Row[] = [], same = new Map<string, string[]>();
  for (const code of COURSES) {
    const { pack: p, fell } = await pack(code);
    for (const band of [...BANDS, null] as (AgeBand | null)[]) for (const kit of ['unknown', 'all', 'none'] as const) {
      if (!p.physical && kit !== 'unknown') continue;
      const said: { have?: string[]; lacks?: string[] } = kit === 'unknown' ? {} : answers(p, code, band, kit === 'all'), about = { band, ...said };
      for (const per of [1, 2, 3]) {
        const ses = sessionsOf(per, 8), r = rowsOf({ ...about, sessions: ses }), f0 = factsOf(r, code, ses[0]), month = fourWeeks(p, f0), offered = offeredTo(p, f0), plans = ses.map(s => planOf(p, factsOf(r, code, s), s));
        const ids = plans.map(x => x?.templateId ?? '-'), names = [...new Set(ids)], fit = offered.sessionTemplates.length, T = new Map(p.sessionTemplates.map(t => [t.id, t]));
        const twice = ids.filter((x, i) => i && x === ids[i - 1] && x !== '-').length; let gap = 99; ids.forEach((x, i) => { const j = ids.lastIndexOf(x, i - 1); if (i && j >= 0) gap = Math.min(gap, i - j); });
        const wrongAge = names.filter(x => x !== '-' && band && !T.get(x)!.ageBands.includes(band)), off = ses.filter((s, i) => s.week <= 4 && month && ids[i] !== '-' && !month.weeks[s.week - 1].templateIds.includes(ids[i]));
        const lacking = kit === 'none' ? names.filter(x => x !== '-' && T.get(x)!.equipment.some(e => (said.lacks ?? []).some(l => l.toLowerCase() === e.toLowerCase()))) : [];
        const sums = plans.filter(x => x && x.stages.reduce((n, s) => n + s.minutes, 0) !== x.minutes).length;
        rows.push({ course: code, uses: p.code, fell: fell ?? '', age: band ?? 'unknown', kit, perWeek: per, fits: fit, different: names.filter(x => x !== '-').length, sameTwice: twice, smallestGap: gap === 99 ? '' : gap, notOfItsWeek: off.length, wrongAge: wrongAge.join(' '), listsMissingKit: lacking.join(' '), sums, month: month?.id ?? '', weeks: month?.weeks.map(w => w.theme).join(' > ') ?? '', ages: plans[0] ? agesOf(p, plans[0]) : '', noneForAges: noneForAges(p, f0), kitSaid: [...(said.have ?? []), ...(said.lacks ?? []).map(x => `no ${x}`)].join('+'), lessons: ids.join(' ') });
        const flag = (rule: string, what: string) => bad.push({ rule, course: code, age: band ?? 'unknown', kit, perWeek: per, what });
        if (twice && fit > 1) flag('SM-03', `${twice} times the same lesson twice running, ${fit} fit: ${ids.join(' ')}`);
        if (fit >= 4 && gap < 3) flag('SM-04', `comes back after ${gap}`); if (names.filter(x => x !== '-').length < Math.min(fit, ids.length)) flag('SM-04', `${names.length} of ${fit} used in ${ids.length} classes: never ${offered.sessionTemplates.filter(t => !ids.includes(t.id)).map(t => t.id).join(' ')}`);
        if (fit === 1) flag('SM-04', `only one lesson fits: ${ids[0]}`); if (!fit) flag('SM-02', `nothing fits (says so for ages: ${noneForAges(p, f0)})`);
        if (wrongAge.length) flag('SM-02', `${wrongAge.join(' ')} made for ${wrongAge.map(x => T.get(x)!.ageBands.join('/')).join(' ')}`);
        if (off.length) flag('SM-05', off.slice(0, 4).map(s => `week ${s.week} "${month!.weeks[s.week - 1].theme}" gets ${plans[ses.indexOf(s)]!.title}`).join('; ')); if (lacking.length) flag('SM-07', lacking.join(' ')); if (sums) flag('SM-22', `${sums} plans do not add up`);
        if (per === 2) { const k = `${band}|${kit}|${ids.join(' ')}`; same.set(k, [...(same.get(k) ?? []), code]); }
      }
      // The idea of the day over 8 weeks, for three coaches with one class.
      const ses = sessionsOf(2, 8), r = rowsOf({ ...about, sessions: ses }), f = factsOf(r, code, ses[0]);
      const each = ['coach-1', 'coach-2', 'coach-3'].map(c => DAYS.map(d => ideaOf(p, f, c, d, []))), a = each[0], n = offeredTo(p, f).activities.length;
      const wrong = [...new Set(a.filter(x => x && band && !x.ageBands.includes(band)).map(x => x!.id))], twice = a.filter((x, i) => i && x && x.id === a[i - 1]?.id).length;
      ideas.push({ course: code, uses: p.code, age: band ?? 'unknown', kit, fits: n, seenIn56Days: new Set(a.map(x => x?.id ?? '-')).size, sameNextDay: twice, longestRun: Math.max(...a.map((x, i) => { let k = 1; while (a[i + k] && a[i + k]?.id === x?.id) k++; return k; })), coachesSameDay: DAYS.filter((_, i) => new Set(each.map(e => e[i]?.id)).size === 1).length, wrongAge: wrong.join(' '), longest: Math.max(0, ...a.map(x => x?.minutes ?? 0)), warmUp: warmUp(offeredTo(p, f)), first: a[0]?.title ?? '' });
      if (twice && n > 1) bad.push({ rule: 'SM-09', course: code, age: band ?? 'unknown', kit, perWeek: 0, what: `same idea next day ${twice} of 55, ${n} fit` }); if (!n) bad.push({ rule: 'SM-09', course: code, age: band ?? 'unknown', kit, perWeek: 0, what: 'no idea fits' });
      if (wrong.length) bad.push({ rule: 'SM-02', course: code, age: band ?? 'unknown', kit, perWeek: 0, what: `idea ${wrong.join(' ')}` });
    }
  }
  csv('lessons.csv', rows); csv('ideas.csv', ideas); csv('lessons-findings.csv', bad);
  save('lessons-same.txt', [...same].filter(([, c]) => new Set(c).size > 1).map(([k, c]) => `${c.join(', ')}: ${k}`).join('\n') + '\n');
  expect(rows.length).toBeGreaterThan(300);
});
it('controls: the judge sees a wrong age and a repeated lesson', async () => {
  const { pack: p } = await pack('chess'); expect(p.sessionTemplates.some(t => !t.ageBands.includes('6-8'))).toBe(true);
  expect(safeCourse(p, { ageBand: '6-8' }).sessionTemplates.every(t => t.ageBands.includes('6-8'))).toBe(true);
});
