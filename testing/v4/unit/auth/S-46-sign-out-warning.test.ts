import { describe, expect, it } from 'vitest';
import { AUTH_COPY, unsentSummary } from '../../../../src/auth/flows';

describe('S-46 sign-out warning and sign out everywhere', () => {
  it('S-46 no unsent items means no warning', () => { expect(unsentSummary({ attendance: 0, observation: 0 })).toEqual({ warn: false, lines: [] }); });
  it('S-46 lists unsent items with counts and singular/plural wording', () => {
    expect(unsentSummary({ attendance: 2, observation: 1 })).toEqual({ warn: true, lines: ['2 unsent attendance drafts', '1 unsent observation draft'] });
    expect(unsentSummary({ attendance: 1, observation: 0 }).lines).toEqual(['1 unsent attendance draft']);
  });
  it('S-46 an unreadable draft store warns cautiously', () => {
    expect(unsentSummary({ attendance: 0, observation: 0, unreadable: true })).toEqual({ warn: true, lines: ['Some device drafts could not be checked'] });
  });
  it('S-46 sign out everywhere uses the exact M19 text', () => {
    expect(AUTH_COPY.M19).toBe('Sign out of all devices? You will need to sign in again everywhere. Unsent drafts on this device will be removed.');
  });
});
