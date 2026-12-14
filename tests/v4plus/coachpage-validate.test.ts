// W3.0 (8.12, 16.09): the client mirror of the server publish validator. Same case table as the PGlite test
// (tests/v4plus/coachpage-cases.ts), so the coach sees the same field error the server would return.
import { describe, expect, it } from 'vitest';
import { learnerTokens, validatePublic } from '../../src/coachpage/validate';
import { validatePage } from '../../src/coachpage/page';
import { ALLOWED, BLOCKED, ROSTER, SPLIT_ACROSS_FIELDS } from './coachpage-cases';

const ctx = { learnerTokens: learnerTokens(ROSTER), coachIdentity: 'Fictional Coach' };
describe('8.12 / 16.09 validatePublic (one validator, every public field)', () => {
  for (const [text, kind] of BLOCKED) it(`blocks ${kind}: ${JSON.stringify(text)}`, () => { expect(validatePublic(text, ctx)?.kind).toBe(kind); });
  for (const text of ALLOWED) it(`allows ${JSON.stringify(text)}`, () => { expect(validatePublic(text, ctx)).toBeNull(); });
  it('roster tokens: every name part of 2+ letters (folded, lower case), split on spaces, hyphens and apostrophes', () => {
    expect(learnerTokens(ROSTER).sort()).toEqual(['aarav', 'jo', 'kabir', 'meera', 'riya', 'sharma', 'souza']);
  });
  it('empty text and an empty roster never fail', () => { expect(validatePublic('', ctx)).toBeNull(); expect(validatePublic('Aarav', { learnerTokens: [], coachIdentity: '' })).toBeNull(); });
  it('each kind carries the prototype copy for the field error', () => {
    expect(validatePublic('Ask Kabir.', ctx)?.message).toBe('Do not name children on anything parents or the public see.');
    expect(validatePublic('Call 98765 43210', ctx)?.message).toMatch(/No phone numbers, emails, handles or links/);
  });
});
describe('validatePage (the coach\'s form) uses the same rules', () => {
  it('a mobile number cut across About and the price note marks both fields', () => {
    const e = validatePage(SPLIT_ACROSS_FIELDS, []); expect(Object.keys(e).sort()).toEqual(['about', 'price_note']);
  });
  it('a possessive learner name is refused in the form too', () => {
    expect(validatePage({ ...SPLIT_ACROSS_FIELDS, about: 'Weekend clay classes: Kabirs first painting is on the wall.', price_note: '' }, ['Kabir']).about).toBe('Do not name children on this page.');
  });
});

describe('two-letter names (V4 CP-05 wins over the provisional D-V4P-L5-05, superseded): matched in the form AND on the server', () => {
  it('"Om is doing great" with a learner Om Rao is refused in the form (V4 CP-05) and by validatePublic', () => {
    expect(validatePage({ ...SPLIT_ACROSS_FIELDS, about: 'Om is doing great in my weekend clay class this term.', price_note: '' }, ['Om Rao']).about).toBe('Do not name children on this page.');
    expect(validatePublic('Om is doing great in my weekend clay class.', { learnerTokens: learnerTokens(['Om Rao']), coachIdentity: '' })?.kind).toBe('child');
  });
  it('one-letter parts are still ignored', () => { expect(learnerTokens(['A Rao'])).toEqual(['rao']); });
});
