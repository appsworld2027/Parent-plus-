// The brochure file of every subject is made, with the gains the screen shows: no library line may trip the safety check (QA-DEF-13576).
import { describe, expect, it } from 'vitest';
import { ALL_PACK_CODES } from '../src/curriculum';
import { brochurePdf } from '../src/creative';
import { V4_THEME } from '../src/identity';
import { createLibrary } from '../src/library';
import { assetSnapshot, glanceOf } from '../src/v6/identity/facts';
import { gainsOf } from '../src/v6/identity/gains';

const lib = createLibrary({ subject: 'drawing', subjectName: 'Drawing & Art' }), url = `https://coach.example.test/c/${'ab'.repeat(32)}`, base = { coachName: 'Ananya', activity: 'Drawing', area: 'Indiranagar', ageGroup: '5 – 12 years', about: 'A gentle programme for young children.', timings: [] };
describe('the brochure as a file', () => {
  it.each([...ALL_PACK_CODES])('%s', code => { const gains = gainsOf(code, lib.text).split(' · '), r = brochurePdf(assetSnapshot({ ...base, gains, glance: glanceOf({ age: '5 – 12 years', daysAWeek: 3, minutes: 60 }, lib.text) }, url), V4_THEME, { learnerTokens: [], pageOrigin: 'https://coach.example.test' });
    if (!r.ok) throw new Error(JSON.stringify(r)); const all = r.texts.map(t => t.text).join(' '); for (const g of gains) expect(all).toContain(g.replaceAll('’', '\x92')); });
  it('at a glance says only what is known', () => { expect(glanceOf({ age: '', daysAWeek: 1, minutes: null }, lib.text)).toBe(lib.text('brochure.one-day')); expect(glanceOf({ age: '', daysAWeek: 0, minutes: null }, lib.text)).toBe(''); });
});
