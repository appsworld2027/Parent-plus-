// VIS-B / 1.10 / 1.07: declared teaching Style, Age group and Teaching mode (V4+ prototype STYLES, AGES, MODES).
// Declared only, optional, presentation only: they never change theme, content selection or price. Fictional data only.
import { describe, expect, it } from 'vitest';
import { AGE_GROUPS, TEACHING_MODES, TEACH_STYLES, declaredTeachingFields, derivePersona, patchError, storedToOverrides } from '../../src/persona';
import { STRING_KEYS, tr } from '../../src/identity';
import { ananya } from './fixtures';

const base = { profileName: 'Ananya Rao', batches: ananya.batches, role: 'owner' as const };

describe('declared teaching fields (VIS-B)', () => {
  it('the closed lists match the prototype', () => {
    expect(TEACH_STYLES).toEqual(['playful', 'structured', 'calm', 'energetic']);
    expect(AGE_GROUPS).toEqual(['3_5', '5_7', '6_8', '8_12', '13_plus', 'mixed']);
    expect(TEACHING_MODES).toEqual(['at_home', 'learner_home', 'studio', 'online', 'hybrid']);
  });
  it('reads only exact declared values; missing, malformed or unknown reads as not set (null)', () => {
    expect(declaredTeachingFields({})).toEqual({ teachStyle: null, ageGroup: null, teachingMode: null });
    expect(declaredTeachingFields(null)).toEqual({ teachStyle: null, ageGroup: null, teachingMode: null });
    expect(declaredTeachingFields({ teachStyle: 'calm', ageGroup: '5_7', teachingMode: 'hybrid' })).toEqual({ teachStyle: 'calm', ageGroup: '5_7', teachingMode: 'hybrid' });
    expect(declaredTeachingFields({ teachStyle: 'Calm', ageGroup: 5, teachingMode: 'on_the_moon' })).toEqual({ teachStyle: null, ageGroup: null, teachingMode: null });
  });
  it('validates patches: enumerated values pass, anything else is refused, null resets', () => {
    expect(patchError({ teachStyle: 'playful', ageGroup: 'mixed', teachingMode: 'online' })).toBeNull();
    expect(patchError({ teachStyle: null, ageGroup: null, teachingMode: null })).toBeNull();
    expect(patchError({ teachStyle: 'wild' as never })).toBe('Choose one of the teaching styles.');
    expect(patchError({ ageGroup: '2_3' as never })).toBe('Choose one of the age groups.');
    expect(patchError({ teachingMode: 'cave' as never })).toBe('Choose one of the teaching modes.');
  });
  it('precedence: they are declared only, so the derived persona is identical with or without them', () => {
    const plain = derivePersona({ ...base, overrides: storedToOverrides({}) });
    const withFields = derivePersona({ ...base, overrides: storedToOverrides({ prefs: { teachStyle: 'energetic', ageGroup: '13_plus', teachingMode: 'online' } }) });
    expect(withFields).toEqual(plain); // theme, avatar, primary subject, provenance: unchanged
  });
  it('every label has English and a non-blank Hindi (machine draft) via tr()', () => {
    const keys = STRING_KEYS.filter(k => k.startsWith('persona.'));
    expect(keys.length).toBeGreaterThanOrEqual(20);
    for (const k of keys) { expect(tr(k, 'en').trim()).not.toBe(k); expect(tr(k, 'hi').trim().length).toBeGreaterThan(0); expect(tr(k, 'hi')).not.toBe(tr(k, 'en')); }
  });
});
