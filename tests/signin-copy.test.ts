// FB16 UX lane: sign-in copy comes from device state; errors belong to the field to fix; plain words only.
import { describe, expect, it } from 'vitest';
import { greeting, fieldErrors, missingSteps, isReady, helpLine } from '../src/auth/signinCopy';
describe('greeting', () => {
  it('never says welcome back to a first-time device', () => {
    expect(greeting('login', 'first', false).title).toBe('Welcome to Coach Plus');
    expect(greeting('login', 'returning', false).title).toBe('Welcome back.');
  });
  it('uses plain words: no workspace, no vague taglines', () => {
    for (const mode of ['login', 'signup', 'recover', 'updatePassword'] as const) for (const visit of ['first', 'returning'] as const) for (const parent of [false, true]) {
      const g = greeting(mode, visit, parent); const all = `${g.title} ${g.line}`;
      expect(all).not.toMatch(/workspace|more connected|at home|calmer|little things/i);
      expect(g.line.length).toBeLessThan(80);
    }
  });
});
describe('field errors', () => {
  it('puts each problem on its own field', () => {
    expect(fieldErrors('signup', 'nope', 'abcdef', 'abcdef')).toEqual({ email: 'Enter a valid email address.' });
    expect(fieldErrors('signup', 'a@b.co', 'abc', 'abc')).toEqual({ password: 'Choose a password with at least 6 characters.' });
    expect(fieldErrors('signup', 'a@b.co', 'abcdef', 'abcdeg')).toEqual({ confirm: 'The passwords do not match.' });
    expect(fieldErrors('login', 'a@b.co', '', '')).toEqual({ password: 'Enter your password.' });
    expect(fieldErrors('recover', 'a@b.co', '', '')).toEqual({});
  });
  it('is ready only when valid, and says what is missing otherwise', () => {
    expect(isReady('signup', 'a@b.co', 'abcdef', 'abcdef')).toBe(true);
    expect(isReady('signup', 'a@b.co', 'abcdef', '')).toBe(false);
    expect(helpLine(missingSteps('signup', '', '', ''))).toBe('To continue, enter a valid email address, then choose a password of at least 6 characters.');
    expect(missingSteps('signup', 'a@b.co', 'abcdef', 'x')).toEqual(['type the same password again to confirm it']);
    expect(helpLine([])).toBe('');
  });
});
