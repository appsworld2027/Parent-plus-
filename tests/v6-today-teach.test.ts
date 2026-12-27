// The plan peek (stages 8, 9) and the new idea (stage 11) come from the course packs, never from sample text; a sport stays behind its safety gate.
import { expect, test } from 'vitest';
import { getPack, safeCourse } from '../src/curriculum';
import { ideaFor, planFor } from '../testing/v6/picks';
import { splitAccent, splitName } from '../src/v6/today/teach';

const session = { id: 's1', batch_id: 'b1', starts_at: '2026-12-23T10:30:00Z', ends_at: '2026-12-23T11:30:00Z' };
test('a plan has a theme and the step after the warm-up', () => {
  const plan = planFor('drawing', session)!;
  expect(plan.title.length).toBeGreaterThan(3);
  expect(plan.stage.title.length).toBeGreaterThan(3);
});
test('a class too short or long for a plan still has one', () => {
  expect(planFor('drawing', { ...session, ends_at: '2026-12-23T10:35:00Z' })).not.toBeNull();
});
test.each(['gymnastics', 'football', 'skating', 'martial_arts'])('%s offers only what is safe before the age group and kit are known', code => {
  const safe = safeCourse(getPack(code as never), {});
  const plan = planFor(code, session), idea = ideaFor(code, 'u1', '2026-12-23');
  if (plan) expect(safe.sessionTemplates.map(t => t.title)).toContain(plan.title);
  if (idea) expect(safe.activities.map(a => a.title)).toContain(idea);
});
test('the coach’s name can be drawn larger inside any greeting', () => {
  expect(splitName('Hi Ananya 👋', 'Ananya')).toEqual(['Hi ', 'Ananya', ' 👋']);
  expect(splitName('Welcome, Coach', '')).toEqual(['Welcome, Coach', '', '']);
});
test.each([
  ['That’s 3 this week.', '3', ['That’s ', '3 this week.']],
  ['No rush. We kept it all safe.', '. ', ['No rush.\n', 'We kept it all safe.']],
  ['Right where you left it.', '. ', ['Right where you left it.', '']],
])('%s is coloured from its second part', (text, at, parts) => expect(splitAccent(text, at)).toEqual(parts));
test('a welcome-back title breaks after its first two words', () => expect(splitAccent('Good to see you again.', 2)).toEqual(['Good to\n', 'see you again.']));
test('V6-R-38: the idea follows what the coach saved and put aside', () => {
  const day = '2026-12-23', usual = ideaFor('drawing', 'u1', day)!, id = (title: string) => getPack('drawing').activities.find(a => a.title === title)!.id;
  expect(ideaFor('drawing', 'u1', day, [{ id: id(usual), state: 'not_relevant', date: '2026-11-01', times: 1 }])).not.toBe(usual);
  const days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10)), seen = (history: Parameters<typeof ideaFor>[3]) => days.map(d => ideaFor('drawing', 'u1', d, history)), circle = (list: ReturnType<typeof seen>) => list.filter(t => t === 'One circle, five creations').length;
  const saved = seen([{ id: 'dr-a-circle', state: 'saved', date: '2026-11-01', savedOn: '2026-11-01' }]); expect(circle(saved)).toBeGreaterThan(circle(seen([]))); expect(new Set(saved).size, 'the others still come (QA-DEF-14999)').toBeGreaterThan(10);
});
