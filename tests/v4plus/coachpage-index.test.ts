// W3.0 contract (MODULE-CONTRACTS module 21): the shared public-text validator is imported ONLY through src/coachpage/index.ts
// (L8 FAQ, L9 creative, L10 sharing and L3 learning call it). Inputs, outputs, defaults and failure results. Fictional data only.
import { describe, expect, it } from 'vitest';
import { checkPublicText, crossFieldContact, learnerTokens, nameKey, PUBLIC_TEXT_MESSAGES, validatePage, validatePublic } from '../../src/coachpage';

describe('src/coachpage public validator contract', () => {
  it('checkPublicText(text, roster): null when safe, { kind, message } when not', () => {
    expect(checkPublicText('Weekend clay classes for young children.', ['Kabir Rao'])).toBeNull();
    expect(checkPublicText('Kabirs first painting', ['Kabir Rao'])).toEqual({ kind: 'child', message: PUBLIC_TEXT_MESSAGES.child });
    expect(checkPublicText('Call 98765 43210', [])?.kind).toBe('contact');
    expect(checkPublicText('near Forum Mall', [])?.kind).toBe('address');
    expect(checkPublicText('Best art teacher in town', [])?.kind).toBe('claim');
  });
  it('defaults: empty text and an empty roster never fail; bad input is treated as empty', () => {
    expect(checkPublicText('', ['Kabir'])).toBeNull();
    expect(checkPublicText(undefined as unknown as string, [])).toBeNull();
    expect(checkPublicText('Kabir made a pot', [])).toBeNull();
  });
  it('the building blocks are exported with the same behaviour', () => {
    expect(validatePublic('Kabir made a pot', { learnerTokens: learnerTokens(['Kabir']), coachIdentity: '' })?.kind).toBe('child');
    expect(nameKey('Káb️ir')).toBe('kabir');
    expect(crossFieldContact({ about: 'call 98765', price_note: '43210' })).toEqual(['about', 'price_note']);
    expect(Object.keys(validatePage({ activity: 'Clay', about: 'Weekend clay classes for young children.', age_group: '4 to 7', area: 'Fictional Area', price_note: '' }, []))).toEqual([]);
  });
});
