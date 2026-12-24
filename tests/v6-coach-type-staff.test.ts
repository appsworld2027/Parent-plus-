// Whether others work in the academy decides "academy owner". Sent reads the same facts as Today without asking that, and must not make the app forget it.
import { expect, it } from 'vitest';
import { lastKnown, staffQuestion } from '../src/v6/coachType/staff';

it('the answer is kept for a screen that does not ask, for that academy only', async () => {
  const q = staffQuestion(async a => (a === 'a1' ? [{ role: 'owner' }, { role: 'coach' }] : null));
  expect(await q('a1', false)).toBeUndefined(); expect(await q('a1', true)).toBe(true); expect(await q('a1', false)).toBe(true); expect(await q('a2', true)).toBeUndefined(); expect(await q('a2', false)).toBeUndefined();
});
it('a read that fails keeps the last answer; the owner alone is "no"', async () => {
  let answer: { role: string }[] | null = [{ role: 'owner' }]; const q = staffQuestion(async () => answer);
  expect(await q('a1', true)).toBe(false); answer = null; expect(await q('a1', true)).toBe(false); answer = [{ role: 'owner' }, { role: 'assistant' }]; expect(await q('a1', true)).toBe(true);
});
it('the coach’s own record: a failed read keeps what was last read, for that coach only', () => {
  const about = lastKnown<{ corrected: string }>(); expect(about('u1', undefined)).toBeUndefined(); expect(about('u1', { corrected: 'home_tutor' })).toEqual({ corrected: 'home_tutor' }); expect(about('u1', undefined)).toEqual({ corrected: 'home_tutor' }); expect(about('u2', undefined)).toBeUndefined();
});
