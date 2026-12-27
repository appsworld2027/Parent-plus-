// P296 round 3: 13612 (title and line of the course, by course) and 13613 (older children are told).
import { expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import copy from '../../../../src/library/data/copy/lanes/classes.en.json';
import * as P from '../../../../src/v6/classes/picked';
import { COURSES } from './expected';
import { factsOf, pack, rowsOf, sessionsOf } from './kit';
it('words', async () => { const t = new Set<string>(), l = new Set<string>(); for (const c of COURSES) { t.add(P.roadTitle(c as never)); l.add(P.roadLine(c as never)); } console.log('titles', t.size, 'lines', l.size, 'of', COURSES.length, [...t].slice(0, 30).join(' '));
  for (const [c, band] of [['phonetics', '9-12'], ['phonetics', '13+'], ['hindi', '13+'], ['phonetics', '6-8']] as const) { const { pack: p } = await pack(c), s = sessionsOf(1, 1), f = factsOf(rowsOf({ band, sessions: s }), c, s[0]), plan = P.planOf(p, f, s[0]); console.log(c, band, 'says so:', JSON.stringify((P as any).madeForYounger?.(p, f, plan)), JSON.stringify((P as any).madeForYounger?.(p, plan, f))); }
  expect(Object.keys(copy).length).toBeGreaterThan(10); });
