// P296 round 3, earlier findings again: 13601 (lesson of the week against the month that is offered and told), 13605 and 13609 (names), 13608 (style), 13613 (older children), 13607 (week of the class).
import { expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { courseOf, monthOffered } from '../../../../src/v6/classes/course';
import { noneForAges, planOf } from '../../../../src/v6/classes/picked';
import { BANDS, COURSES } from './expected';
import { factsOf, pack, rowsOf, sessionsOf, STARTED } from './kit';
it('again', async () => { const per: Record<string, number[]> = {}, old: string[] = []; let same = 0, styles = 0;
  for (const code of COURSES) { const { pack: p } = await pack(code);
    for (const band of BANDS) { for (const n of [1, 2, 3]) { const ses = sessionsOf(n, 4), r = rowsOf({ band, sessions: ses }), m = monthOffered(p, factsOf(r, code, ses[0])); if (!m) continue; r.weeks = { b1: m.weeks.map(w => w.theme) };
      for (const s of ses) { const c = (per[n] ??= [0, 0]), id = planOf(p, factsOf(r, code, s), s)?.templateId; c[1]++; if (!id || !m.weeks[s.week - 1].templateIds.includes(id)) c[0]++; } }
      const s = sessionsOf(1, 1), r = rowsOf({ band, sessions: s }), f = factsOf(r, code, s[0]), plan = planOf(p, f, s[0]), t = p.sessionTemplates.find(x => x.id === plan?.templateId); if (plan && t && !(t.ageBands ?? BANDS).includes(band)) old.push(`${code} ${band}: "${plan.title}" for ${t.ageBands} said=${JSON.stringify(noneForAges(p, f))}`);
      if (band === '6-8') { const by = ['playful', 'structured', 'exam'].map(style => JSON.stringify(planOf(p, factsOf({ ...r, style }, code, s[0]), s[0])?.stages)); styles++; if (new Set(by).size < 3) same++; } } }
  console.log('13601 not of their week [n, of] by classes a week', JSON.stringify(per)); console.log('13608 courses where a style changes nothing', same, 'of', styles); console.log('13613 older or younger', old.length, old.slice(0, 40).join('\n   '));
  for (const [code, names] of [['drawing', ['Sat 10-12', 'Evening 4 to 6', 'Morning 6-8', 'Weekend 9-11', '4-6', 'Ages 6-8', 'Std 7']], ['craft', ['Clay']], ['spoken_english', ['Reading club', 'English stories']], ['dance', ['Flexibility']], ['swimming', ['Breathing']], ['maths', ['Science of numbers']]] as const) for (const name of names) { const s = sessionsOf(1, 1), f = factsOf(rowsOf({ name, sessions: s }), code, s[0]); console.log(`${code} "${name}": course ${f.course}, age ${f.ageBand ?? 'asked'}`); }
  const a = sessionsOf(1, 6, 60, 'b1'), bb = sessionsOf(1, 6, 60, 'b2'), r = { ...rowsOf({ sessions: [...a, ...bb] }), batches: [{ id: 'b1', name: 'A' }, { id: 'b2', name: 'B' }], started: { b1: STARTED, b2: '2026-10-26T03:00:00.000Z' }, weeks: { b1: ['1', '2', '3', '4'], b2: ['1', '2', '3', '4'] } }; const at = new Date('2026-10-26T04:00:00Z'); console.log('13607 A', JSON.stringify(courseOf(r, 'b1', at)), 'B', JSON.stringify(courseOf(r, 'b2', at))); expect(styles).toBeGreaterThan(20); });
