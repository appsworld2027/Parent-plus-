// QA-DEF-3305 (P107): a signed-in coach who opens a failed email link must see M13 (SS-10), never M16 "We could not sign
// you in", which is wrong for someone already signed in. Signed out: recovery -> M13, confirmation -> M16 (SI-12) as before.
import { describe, expect, it } from 'vitest';
import { linkFailureMessage } from '../src/auth/rules';
describe('linkFailureMessage', () => {
  it('signed in: M13 for both a confirmation and a recovery link', () => {
    expect(linkFailureMessage('confirm', true)).toBe('M13');
    expect(linkFailureMessage('recovery', true)).toBe('M13');
  });
  it('signed out: recovery M13, confirmation M16 (unchanged)', () => {
    expect(linkFailureMessage('recovery', false)).toBe('M13');
    expect(linkFailureMessage('confirm', false)).toBe('M16');
  });
});
