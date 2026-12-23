// The plan peek (stages 8, 9) and the new idea (stage 11) come from the course packs, never from sample text; a sport stays behind its safety gate.
import { expect, test } from 'vitest';
import { getPack } from '../src/curriculum';
import { todaySafePack } from '../src/experience';
import { ideaFor, planFor, splitAccent, splitName } from '../src/v6/today/teach';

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
  const safe = todaySafePack(getPack(code as never));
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
