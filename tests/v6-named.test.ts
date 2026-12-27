import { describe, expect, it } from 'vitest';
import { named } from '../src/ui/v6/named';
// QA-DEF-504: a control is named by the words on it, in their order, and then by what it does.
describe('the name of a control', () => {
  it('holds each word as it stands, with a pause between', () => expect(named('Mira K', '₹2,000 · Paid', 'Open Mira K’s fee record')).toBe('Mira K, ₹2,000 · Paid, Open Mira K’s fee record'));
  it('puts no comma after the end of a sentence', () => expect(named('You confirm.', 'Open fee records')).toBe('You confirm. Open fee records'));
  it('leaves out what is not there', () => { expect(named('Confirm paid', undefined, 'Mira K', false, '')).toBe('Confirm paid, Mira K'); expect(named()).toBe(''); });
});
