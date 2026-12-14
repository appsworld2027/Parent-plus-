// V4P-W0-06, V4P-W0-07: requirements 1.01, 1.04, 1.05, 1.06.
import { describe, expect, it } from 'vitest';
import { DECLARED_COACH_TYPES, declaredCoachType, derivePersona, isStampText, patchError, storedToOverrides } from '../../src/persona';
import { ananya, arjun, batch, neha } from './fixtures';

describe('derivePersona', () => {
  it('works from the first batch alone and fills every field (1.06)', () => {
    const p = derivePersona({ profileName: neha.name, batches: neha.batches });
    expect(p.displayName).toBe('Neha');
    expect(p.primary).toBe('phonetics');
    expect(p.expertise).toEqual(['phonetics']);
    expect(p.specialisations).toEqual(['jolly phonics']);
    expect(p.batchExpertise).toEqual({ n1: 'phonetics' });
    expect(p.coachType).toBe('independent');
    expect(p.avatar).toEqual({ style: 'neutral', prop: 'letter-card' });
    expect(p.themeKey).toBe('lavender');
    expect(p.language).toBe('en');
    expect(p.provenance.expertise).toBe('inferred');
  });
  it('no name and an unknown batch still gives a complete persona (V4P-W0-07)', () => {
    const p = derivePersona({ profileName: null, batches: [batch('x', 'Batch A')] });
    expect(p.displayName).toBe('');
    expect(p.primary).toBe('general');
    expect(p.themeKey).toBe('gold');
    expect(p.avatar.style).toBe('neutral');
  });
  it('no batches at all → general, nothing breaks', () => {
    const p = derivePersona({ profileName: 'Ravi', batches: [] });
    expect(p.expertise).toEqual(['general']);
    expect(p.primary).toBe('general');
  });
  it('several subjects: primary has most active batches (V4P-W0-06, 1.04)', () => {
    const p = derivePersona({ profileName: 'Kavya', batches: [batch('p', 'Phonics A'), batch('d1', 'Drawing A'), batch('d2', 'Art club')] });
    expect(p.expertise).toEqual(['drawing', 'phonetics']);
    expect(p.primary).toBe('drawing');
    expect(p.batchExpertise).toEqual({ p: 'phonetics', d1: 'drawing', d2: 'drawing' });
  });
  it('a tie goes to the earliest batch', () => {
    expect(derivePersona({ batches: [batch('g', 'Kids gym'), batch('d', 'Drawing')] }).primary).toBe('gymnastics');
  });
  it('archived batches do not count', () => {
    const p = derivePersona({ batches: [batch('d', 'Drawing', '2026-01-01T00:00:00Z'), batch('g', 'Kids gym')] });
    expect(p.expertise).toEqual(['gymnastics']);
  });
  it('profile activity text counts when batch names are generic', () => {
    expect(derivePersona({ activityText: 'I teach watercolour painting', batches: [batch('x', 'Batch A')] }).primary).toBe('drawing');
  });
  it('coach type from role and staff (1.05)', () => {
    expect(derivePersona({ batches: ananya.batches, role: 'owner', hasStaff: true }).coachType).toBe('academy_owner');
    expect(derivePersona({ batches: ananya.batches, role: 'coach' }).coachType).toBe('academy_employed');
    expect(derivePersona({ batches: ananya.batches, role: 'owner' }).coachType).toBe('independent');
  });
  it('theme and prop follow the pack (drawing peach brush, gymnastics mint cone)', () => {
    expect(derivePersona({ batches: ananya.batches })).toMatchObject({ themeKey: 'peach', avatar: { prop: 'brush' } });
    expect(derivePersona({ batches: arjun.batches })).toMatchObject({ themeKey: 'mint', avatar: { prop: 'balance-beam' } });
  });
  it('declared overrides win and are marked declared (1.01, 1.10)', () => {
    const p = derivePersona({ profileName: 'Ananya Rao', batches: ananya.batches, overrides: { displayName: 'Ananya Ma\'am', avatar: { style: 'female', prop: 'palette' }, themeKey: 'rose' } });
    expect(p.displayName).toBe('Ananya Ma\'am');
    expect(p.avatar).toEqual({ style: 'female', prop: 'palette' });
    expect(p.themeKey).toBe('rose');
    expect(p.provenance).toMatchObject({ displayName: 'declared', avatar: 'declared', themeKey: 'declared', expertise: 'inferred' });
  });
  it('display name is trimmed to 40 characters', () => {
    expect(derivePersona({ profileName: 'A'.repeat(60), batches: [] }).displayName).toHaveLength(40);
  });
  it('avatar style never changes the theme (no gender-based styling)', () => {
    const female = derivePersona({ batches: ananya.batches, overrides: { avatar: { style: 'female', prop: 'brush' } } });
    const male = derivePersona({ batches: ananya.batches, overrides: { avatar: { style: 'male', prop: 'brush' } } });
    expect(female.themeKey).toBe(male.themeKey);
  });
});

// W2.14 (1.05): the five coach types are what the coach declared, stored as prefs.coachType; never inferred.
describe('declared coach type (W2.14, 1.05)', () => {
  it('lists exactly the five prototype coach types in prototype order', () => {
    expect(DECLARED_COACH_TYPES).toEqual(['independent', 'home_tutor', 'part_time', 'academy_owner', 'academy_coach']);
  });
  it('reads each declared type back from prefs', () => {
    for (const t of DECLARED_COACH_TYPES) expect(declaredCoachType({ coachType: t })).toBe(t);
  });
  it('is never inferred: missing, unknown or malformed prefs give null (fail closed)', () => {
    expect(declaredCoachType(null)).toBeNull();
    expect(declaredCoachType(undefined)).toBeNull();
    expect(declaredCoachType({})).toBeNull();
    expect(declaredCoachType({ coachType: 'academy_employed' })).toBeNull();
    expect(declaredCoachType({ coachType: 'Home tutor' })).toBeNull();
    expect(declaredCoachType({ coachType: 3 })).toBeNull();
    expect(declaredCoachType([] as unknown as Record<string, unknown>)).toBeNull();
  });
  it('declaring a type does not change the derived persona (no inference either way)', () => {
    const a = derivePersona({ batches: ananya.batches, role: 'owner' });
    expect(declaredCoachType({ coachType: 'home_tutor' })).toBe('home_tutor');
    expect(derivePersona({ batches: ananya.batches, role: 'owner' })).toEqual(a);
  });
});

// 16.01: coach_persona stores only what the coach edited; the row maps back to overrides for derivePersona.
describe('storedToOverrides (16.01)', () => {
  it('an empty row gives no overrides, so every value stays suggested', () => {
    expect(storedToOverrides({ display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: {} })).toEqual({});
  });
  it('maps each stored column and prefs.primary', () => {
    expect(storedToOverrides({ display_name: 'Ananya Ma\'am', avatar: { style: 'female', prop: 'palette' }, theme_key: 'rose', coach_type: 'academy_owner', prefs: { primary: 'drawing' } }))
      .toEqual({ displayName: 'Ananya Ma\'am', avatar: { style: 'female', prop: 'palette' }, themeKey: 'rose', coachType: 'academy_owner', primary: 'drawing' });
  });
  it('ignores malformed values instead of failing (fail safe to suggested)', () => {
    expect(storedToOverrides({ display_name: '   ', avatar: { style: 'robot', prop: 'x' }, theme_key: 'neon', coach_type: 'boss', prefs: { primary: 'hacking' } })).toEqual({});
    expect(storedToOverrides(null)).toEqual({});
  });
});

// QA #447 ADD (for L1, M1): celebratedAt and lastSeenAt are ISO timestamp strings of at most 32 characters.
describe('patchError: celebratedAt and lastSeenAt (M1 lifecycle prefs)', () => {
  it('accepts ISO timestamps and null (reset)', () => {
    expect(patchError({ celebratedAt: '2026-12-14T09:00:00.000Z' })).toBeNull();
    expect(patchError({ lastSeenAt: '2026-12-14T09:00:00Z', celebratedAt: null })).toBeNull();
  });
  it('refuses non-ISO text, over-long strings and non-strings', () => {
    expect(patchError({ lastSeenAt: 'yesterday' })).toBe('Unknown time.');
    expect(patchError({ celebratedAt: '2026-12-14T09:00:00.000Z' + 'x'.repeat(10) })).toBe('Unknown time.');
    expect(patchError({ celebratedAt: 5 as never })).toBe('Unknown time.');
  });
});

// P126 follow-up on #447: a stamp must parse as a real instant, not only start like one.
describe('isStampText (full ISO, parseable, real calendar date)', () => {
  it('accepts UTC and offset ISO timestamps', () => {
    for (const ok of ['2026-12-14T09:00:00.000Z', '2026-12-14T09:00Z', '2026-12-14T09:00:00+05:30', '2024-02-29T00:00:00Z']) expect(isStampText(ok)).toBe(true);
  });
  it('refuses trailing junk, impossible dates and times, and missing zones', () => {
    for (const bad of ['2026-12-14T09:00<script>', '9999-99-99T99:99', '2026-02-30T09:00:00Z', '2025-02-29T00:00:00Z', '2026-12-14T25:00:00Z', '2026-12-14T09:60Z', '2026-12-14T09:00:00', '2026-12-14T09:00:00.000Zjunk', '']) expect(isStampText(bad)).toBe(false);
    expect(patchError({ lastSeenAt: '2026-12-14T09:00<script>' })).toBe('Unknown time.');
  });
});

// L3 public text (P125, after #450): the display name can be shown to parents and the public, so it passes the shared
// validator checkPublicText (src/coachpage) before saving: no contact details, claims or a child's name.
describe('patchError: display name uses the shared public-text validator', () => {
  it('a normal name passes', () => {
    expect(patchError({ displayName: "Ananya Ma'am" }, ['Ria Sharma'])).toBeNull();
  });
  it('contact details, claims and a child\'s name are refused with the shared message', () => {
    expect(patchError({ displayName: 'Call 9876543210' })).toMatch(/^No phone numbers, emails, handles or links/);
    expect(patchError({ displayName: 'Best rated tutor' })).toMatch(/^Keep it about your teaching/);
    expect(patchError({ displayName: 'Ria' }, ['Ria Sharma'])).toBe('Do not name children on anything parents or the public see.');
  });
  it('a reset (null) is never blocked', () => {
    expect(patchError({ displayName: null }, ['Ria Sharma'])).toBeNull();
  });
});

