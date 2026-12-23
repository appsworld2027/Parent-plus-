// V4P-W0-06, V4P-W0-07: requirements 1.01, 1.04, 1.05, 1.06.
import { describe, expect, it } from 'vitest';
import { DECLARED_COACH_TYPES, declaredCoachType, derivePersona, isStampText, loadNameContext, patchError, savePersonaPatch, storedToOverrides } from '../../src/persona';
import { ananya, arjun, batch, neha } from './fixtures';

describe('derivePersona', () => {
  it('works from the first batch alone and fills every field (1.06)', () => {
    const p = derivePersona({ profileName: neha.name, batches: neha.batches });
    expect(p.displayName).toBe('Neha');
    expect(p.primary).toBe('phonetics');
    expect(p.expertise).toEqual(['phonetics']);
    expect(p.specialisations).toEqual(['sounds with actions']);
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
    expect(derivePersona({ activityText: 'I teach watercolour painting', batches: [batch('x', 'Batch A')] }).primary).toBe('painting');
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
  const ctx = (roster: string[], profileName = 'Ananya Rao') => ({ roster, profileName });
  it('a normal name passes', () => {
    expect(patchError({ displayName: "Ananya Ma'am" }, ctx(['Ria Sharma']))).toBeNull();
  });
  it('contact details, claims and a child\'s name are refused; contact has the display-name copy (no "Express interest")', () => {
    const contact = patchError({ displayName: 'Call 9876543210' }, ctx([]));
    expect(contact).toBe('Your display name cannot include phone numbers, emails, handles or links.');
    expect(contact).not.toMatch(/Express interest/);
    expect(patchError({ displayName: 'Best rated tutor' }, ctx([]))).toMatch(/^Keep it about your teaching/);
    expect(patchError({ displayName: 'Ria' }, ctx(['Ria Sharma']))).toBe('Do not name children on anything parents or the public see.');
  });
  it('a reset (null) is never blocked', () => {
    expect(patchError({ displayName: null }, ctx(['Ria Sharma']))).toBeNull();
  });
  // QA #477 HIGH, D-V4P-L3-09: the coach's own account/profile name tokens are exempt; nothing else is.
  it('the coach can save their own name even when a learner shares a first name', () => {
    expect(patchError({ displayName: 'Ria Kapoor' }, ctx(['Ria Sharma'], 'Ria Kapoor'))).toBeNull();
    expect(patchError({ displayName: 'Ria Ma\'am' }, ctx(['Ria Sharma'], 'Ria Kapoor'))).toBeNull();
  });
  it('only profile-name tokens are exempt: another learner\'s name typed by the coach is still refused', () => {
    expect(patchError({ displayName: 'Ria and Kabir' }, ctx(['Ria Sharma', 'Kabir Mehta'], 'Ria Kapoor'))).toBe('Do not name children on anything parents or the public see.');
    expect(patchError({ displayName: 'Sharma Coaching' }, ctx(['Ria Sharma'], 'Ria Kapoor'))).toBe('Do not name children on anything parents or the public see.');
  });
  // QA #477 MEDIUM: the child check can never be silently off.
  it('a display name with no name context is refused (fail closed); other fields need none', () => {
    expect(patchError({ displayName: 'Ananya' })).toBe('Could not check this name. Try again.');
    expect(patchError({ themeKey: 'rose' })).toBeNull();
  });
  // QA #477 LOW: the check runs on the trimmed name.
  it('surrounding spaces never hide a child\'s name or contact details', () => {
    expect(patchError({ displayName: '  Ria  ' }, ctx(['Ria Sharma']))).toBe('Do not name children on anything parents or the public see.');
    expect(patchError({ displayName: ' 9876543210 ' }, ctx([]))).toBe('Your display name cannot include phone numbers, emails, handles or links.');
  });
});



// QA #477 LOW: pin the roster at the service (service.ts savePersonaPatch) and the trimmed save.
describe('savePersonaPatch passes the name context to the check and saves the trimmed name', () => {
  const fake = () => { const calls: unknown[] = []; return { calls, client: { rpc: async (_n: string, a?: Record<string, unknown>) => { calls.push(a?.patch); return { data: null, error: null }; } } }; };
  it('a child\'s name is refused before any call', async () => {
    const f = fake();
    expect(await savePersonaPatch(f.client as never, { displayName: 'Ria' }, { roster: ['Ria Sharma'], profileName: 'Ananya Rao' })).toEqual({ ok: false, error: 'Do not name children on anything parents or the public see.' });
    expect(f.calls).toEqual([]);
  });
  it('the own name is saved, trimmed', async () => {
    const f = fake();
    expect(await savePersonaPatch(f.client as never, { displayName: '  Ria Kapoor  ' }, { roster: ['Ria Sharma'], profileName: 'Ria Kapoor' })).toEqual({ ok: true });
    expect(f.calls).toEqual([{ displayName: 'Ria Kapoor' }]);
  });
});

// QA #477 round 2 (P147): the name context comes from one loader: the coach's learners and provider_profiles.name (the same
// source the server exempts, candidate 1831). Any failure returns null (fail closed: the settings screen does not open).
describe('loadNameContext', () => {
  const fake = (tables: Record<string, { data: unknown; error: unknown }>) => ({
    from: (t: string) => { const r = tables[t] ?? { data: null, error: { message: 'no table' } };
      const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => Promise.resolve(r); b.then = (ok: (x: unknown) => unknown, bad?: (e: unknown) => unknown) => Promise.resolve(r).then(ok, bad); return b; },
  });
  it('returns the learners\' names and the provider profile name', async () => {
    const c = fake({ students: { data: [{ name: 'Ria Sharma' }, { name: 'Kabir Mehta' }], error: null }, provider_profiles: { data: { name: 'Ria Kapoor' }, error: null } });
    expect(await loadNameContext(c, 'u1', 'a1')).toEqual({ roster: ['Ria Sharma', 'Kabir Mehta'], profileName: 'Ria Kapoor' });
  });
  it('no provider profile: profile name is empty (nothing exempt)', async () => {
    const c = fake({ students: { data: [], error: null }, provider_profiles: { data: null, error: null } });
    expect(await loadNameContext(c, 'u1', 'a1')).toEqual({ roster: [], profileName: '' });
  });
  it('a failed read returns null (fail closed)', async () => {
    expect(await loadNameContext(fake({ students: { data: null, error: { message: 'offline' } }, provider_profiles: { data: { name: 'A' }, error: null } }), 'u1', 'a1')).toBeNull();
    expect(await loadNameContext(fake({ students: { data: [], error: null }, provider_profiles: { data: null, error: { message: 'offline' } } }), 'u1', 'a1')).toBeNull();
  });
});
