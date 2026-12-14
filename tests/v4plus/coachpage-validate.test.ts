// W3.0 (8.12, 16.09): the client mirror of the server publish validator. Same case table as the PGlite test
// (tests/v4plus/coachpage-cases.ts), so the coach sees the same field error the server would return.
import { describe, expect, it } from 'vitest';
import { learnerTokens, validatePublic } from '../../src/coachpage/validate';
import { ALLOWED, BLOCKED, ROSTER } from './coachpage-cases';

const ctx = { learnerTokens: learnerTokens(ROSTER), coachIdentity: 'Fictional Coach' };
describe('8.12 / 16.09 validatePublic (one validator, every public field)', () => {
  for (const [text, kind] of BLOCKED) it(`blocks ${kind}: ${JSON.stringify(text)}`, () => { expect(validatePublic(text, ctx)?.kind).toBe(kind); });
  for (const text of ALLOWED) it(`allows ${JSON.stringify(text)}`, () => { expect(validatePublic(text, ctx)).toBeNull(); });
  it('roster tokens: every name part of 3+ letters, split on spaces, hyphens and apostrophes', () => {
    expect(learnerTokens(ROSTER).sort()).toEqual(['Aarav', 'Jo', 'Kabir', 'Meera', 'Sharma', 'Souza'].filter(t => t.length >= 3).sort());
  });
  it('empty text and an empty roster never fail', () => { expect(validatePublic('', ctx)).toBeNull(); expect(validatePublic('Aarav', { learnerTokens: [], coachIdentity: '' })).toBeNull(); });
  it('each kind carries the prototype copy for the field error', () => {
    expect(validatePublic('Ask Kabir.', ctx)?.message).toBe('Do not name children on anything parents or the public see.');
    expect(validatePublic('Call 98765 43210', ctx)?.message).toMatch(/No phone numbers, emails, handles or links/);
  });
});
