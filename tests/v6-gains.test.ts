// What children gain, on the public page, the page snapshot and the brochure: one line for every subject, never another's (P298's lines).
import { describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, courseHeld } from '../src/curriculum';
import { createLibrary } from '../src/library';
import { gainsOf } from '../src/v6/identity/gains';

const lib = createLibrary({ subject: 'drawing', subjectName: '' }), GENERAL = lib.text('profprev.gains-general');
describe('gainsOf', () => {
  it.each(ALL_PACK_CODES)('%s', code => expect(gainsOf(code, lib.text)).toBe(courseHeld(code) ? GENERAL : lib.text(`profprev.gains-${code}` as never)));
  it('a subject without a course of its own gets the line for every class', () => { for (const s of ['pottery', '', 'other']) expect(gainsOf(s, lib.text)).toBe(GENERAL); });
});
