// W2.8 page draft prefill (src/space/pageDraft.ts): 8.01 draft pre-filled from persona and pack, unknown fields empty;
// 8.04 introduction suggestion from the pack template plus the coach's own words, never claiming experience.
// The draft must pass the V4 page validator (src/coachpage/page.ts validatePage) for every field it fills. Fictional data only.
import { describe, expect, it } from 'vitest';
import { validatePage } from '../../src/coachpage/page';
import { getPack, LAUNCH_PACKS } from '../../src/curriculum';
import { derivePersona } from '../../src/persona';
import { draftFromPersona } from '../../src/space';
import { ananya, batch } from './fixtures';

const persona = derivePersona({ profileName: 'Ananya Rao', activityText: 'Watercolour classes', batches: ananya.batches });
const CLAIMS = /\b(years?|experienced?|expert|certified|qualified|award|best|top|guarantee)\b/i;

describe('8.01 page draft prefill', () => {
  it('fills activity (with specialisation) and about from the persona and pack; area and price stay empty', () => {
    const d = draftFromPersona(persona, getPack(persona.primary));
    expect(persona.specialisations[0]).toBe('sketching');
    expect(d.values.activity).toBe('Drawing (sketching)'); // the first specialisation the persona knows
    expect(d.values.about.length).toBeGreaterThanOrEqual(20);
    expect(d.values.area).toBe('');
    expect(d.values.price_note).toBe('');
    expect(d.values.age_group).toBe('');
    expect(d.prefilled).toEqual(['activity', 'about']);
  });
  it('the age group is filled only when the coach gave it, in words the page accepts', () => {
    const d = draftFromPersona(persona, getPack('drawing'), { ageBand: '6-8' });
    expect(d.values.age_group).toBe('Ages 6 to 8');
    expect(draftFromPersona(persona, getPack('drawing'), { ageBand: '13+' }).values.age_group).toBe('Ages 13 and over');
    expect(d.prefilled).toContain('age_group');
  });
  it('an unknown subject (general pack) leaves activity and about empty: nothing is invented', () => {
    const p = derivePersona({ profileName: 'Sam', batches: [batch('g1', 'Saturday group')] });
    const d = draftFromPersona(p, getPack('general'));
    expect(d.values.activity).toBe('');
    expect(d.values.about).toBe('');
    expect(d.prefilled).toEqual([]);
  });
  it('every filled field passes the page validator for each launch pack', () => {
    for (const code of LAUNCH_PACKS) {
      const p = derivePersona({ profileName: 'Fictional Coach', activityText: code, batches: [] });
      const d = draftFromPersona(p, getPack(code), { ageBand: '6-8', ownWords: 'I keep classes small and calm.' });
      const errors = validatePage(d.values, []);
      for (const k of d.prefilled) expect(errors[k], `${code}.${k}`).toBeUndefined();
    }
  });
  it('the draft is a copy: same input gives the same draft and the pack is not changed', () => {
    const pack = getPack('drawing'); const before = JSON.stringify(pack);
    expect(draftFromPersona(persona, pack)).toEqual(draftFromPersona(persona, pack));
    expect(JSON.stringify(pack)).toBe(before);
  });
});

describe('8.04 coach introduction suggestion', () => {
  it('uses the pack template and never claims experience, qualifications or rank', () => {
    for (const code of LAUNCH_PACKS) {
      const about = draftFromPersona(persona, getPack(code)).values.about;
      expect(about).not.toMatch(CLAIMS);
    }
  });
  it("adds the coach's own words after the template", () => {
    const about = draftFromPersona(persona, getPack('drawing'), { ownWords: '  I love quiet, happy classes.  ' }).values.about;
    expect(about.endsWith('I love quiet, happy classes.')).toBe(true);
    expect(about.startsWith('Drawing classes')).toBe(true);
  });
  it('own words that break the text rules (contact details, promises) are left out, not published', () => {
    expect(draftFromPersona(persona, getPack('drawing'), { ownWords: 'Call 98765 43210 now' }).values.about).not.toContain('98765');
    expect(draftFromPersona(persona, getPack('drawing'), { ownWords: 'Your child will master drawing in 4 weeks' }).values.about).not.toContain('master');
  });
  it('stays within the 600-character page limit even with long own words', () => {
    const about = draftFromPersona(persona, getPack('drawing'), { ownWords: 'Calm and kind. '.repeat(80) }).values.about;
    expect(about.length).toBeLessThanOrEqual(600);
  });
});
