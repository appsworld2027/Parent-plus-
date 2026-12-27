// P296 lane FIRST: the first class of a new coach who has not approved a course yet, on 12 different start days.
import { expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { fourWeeks } from '../../../../src/v6/classes/month';
import { planOf } from '../../../../src/v6/classes/picked';
import { COURSES } from './expected';
import { csv, factsOf, pack, rowsOf } from './kit';
it('writes the first lesson by start week', async () => {
  const out: Record<string, unknown>[] = [];
  for (const code of COURSES) { const { pack: p } = await pack(code), first: string[] = []; let month = '';
    for (let w = 0; w < 12; w++) { const a = Date.UTC(2026, 11, 28 + w * 7, 10, 30), s = { id: 's', batch_id: 'b1', starts_at: new Date(a).toISOString(), ends_at: new Date(a + 36e5).toISOString() }, r = rowsOf({ band: '6-8', sessions: [s], started: null }), f = factsOf(r, code, s); first.push(planOf(p, f, s)?.title ?? '-'); month ||= p.sessionTemplates.find(t => t.id === fourWeeks(p, f)?.weeks[0].templateIds[0])?.title ?? '-'; }
    out.push({ course: code, firstOfTheMonth: month, startsRight: `${first.filter(x => x === month).length} of 12`, firstLessonByStartWeek: first.join(' | ') }); }
  csv('first-lesson.csv', out); expect(out.length).toBe(COURSES.length);
});
