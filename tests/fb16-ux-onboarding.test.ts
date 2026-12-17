// FB16 UX onboarding (founder review 17 Dec): milestones, role limits, academy-name suggestions, phone/ISD, location ask-once. Pure logic.
import { describe, expect, it, vi } from 'vitest';
import { WIZARD_STEPS, nextStep, previousStep, progressText, resumeStep, stepsToGo } from '../src/onboarding/steps';
import { clampExpertise, expertiseError, expertiseMax, toggleExpertise } from '../src/onboarding/role';
import { suggestAcademyNames, usableGivenName } from '../src/onboarding/nameSuggestions';
import { deviceIso, isoFromLocale, isdFor, validatePhone } from '../src/onboarding/phone';
import { START_SCAN_KEY, setStartScan, takeStartScan } from '../src/onboarding/handoff';
import { askLocationOnce, markLocationUsed, noteSetupFinished, takePendingLocation, type LocationStore } from '../src/onboarding/location';

const memory = (): LocationStore & { data: Map<string, string> } => { const data = new Map<string, string>(); return { data, getItem: async k => data.get(k) ?? null, setItem: async (k, v) => { data.set(k, v); }, removeItem: async k => { data.delete(k); } }; };

describe('UX-ONB-01 milestone bar', () => {
  it('has three named steps and counts steps to go', () => {
    expect(WIZARD_STEPS.map(s => s.label)).toEqual(['Your profile', 'Your academy', 'Classes']);
    expect(progressText('profile')).toBe('Step 1 of 3 · 2 steps to go');
    expect(progressText('academy')).toBe('Step 2 of 3 · 1 step to go');
    expect(progressText('classes')).toBe('Step 3 of 3 · last step');
    expect(stepsToGo('classes')).toBe(0);
  });
  it('moves forward and back, and resumes at the academy once the profile is saved', () => {
    expect(nextStep('profile')).toBe('academy'); expect(nextStep('classes')).toBeNull();
    expect(previousStep('profile')).toBeNull(); expect(previousStep('classes')).toBe('academy');
    expect(resumeStep(false)).toBe('profile'); expect(resumeStep(true)).toBe('academy');
  });
});

describe('UX-ONB-02 subjects: 1 to 3 for a teacher, more for an academy owner', () => {
  it('limits', () => {
    expect(expertiseMax('teacher')).toBe(3); expect(expertiseMax('')).toBe(3); expect(expertiseMax('owner')).toBe(10); expect(expertiseMax('both')).toBe(10);
    expect(expertiseError(0, 'teacher')).toBe('Choose at least 1 subject.');
    expect(expertiseError(3, 'teacher')).toBeNull(); expect(expertiseError(4, 'teacher')).toBe('Choose up to 3 subjects.');
    expect(expertiseError(10, 'owner')).toBeNull(); expect(expertiseError(11, 'both')).toBe('Choose up to 10 subjects.');
  });
  it('refuses a fourth pick for a teacher but always allows removing, and clamps on a role change', () => {
    expect(toggleExpertise(['a', 'b', 'c'], 'd', 'teacher')).toEqual({ next: ['a', 'b', 'c'], refused: true });
    expect(toggleExpertise(['a', 'b', 'c'], 'b', 'teacher')).toEqual({ next: ['a', 'c'], refused: false });
    expect(toggleExpertise(['a', 'b', 'c'], 'd', 'owner').next).toHaveLength(4);
    expect(clampExpertise(['a', 'b', 'c', 'd'], 'teacher')).toEqual(['a', 'b', 'c']);
  });
});

describe('UX-ONB-03 academy name suggestions', () => {
  it('gives the founder examples for Priya and Drawing', () => {
    const r = suggestAcademyNames({ fullName: 'Priya Nair', expertise: ['drawing'] });
    expect(r).toContain('Priya’s Drawing Classes'); expect(r).toContain('Priya Drawing Academy'); expect(r).toContain('Priya Art Tuitions');
  });
  it('uses the name students call you first, at most five, no duplicates, within 100 characters', () => {
    const r = suggestAcademyNames({ callName: 'Pri', fullName: 'Priyadarshini Nair', expertise: ['drawing', 'music'] });
    expect(r[0]).toBe('Pri’s Drawing Classes'); expect(r.length).toBeLessThanOrEqual(5);
    expect(new Set(r.map(x => x.toLowerCase())).size).toBe(r.length);
    expect(suggestAcademyNames({ fullName: 'A'.repeat(300), expertise: ['drawing'] }).every(x => x.length <= 100)).toBe(true);
  });
  it('never repeats Tuition Tuitions, handles names ending in s, and has no result without a subject', () => {
    expect(suggestAcademyNames({ fullName: 'Ravi', expertise: ['tuition'] }).some(x => /tuition tuitions/i.test(x))).toBe(false);
    expect(suggestAcademyNames({ fullName: 'James', expertise: ['chess'] })[0]).toBe('James’ Chess Classes');
    expect(suggestAcademyNames({ fullName: 'Ravi', expertise: [] })).toEqual([]);
    expect(suggestAcademyNames({ fullName: 'Ravi', expertise: ['general'] })).toEqual([]);
  });
  it('drops profanity and brands from the name and falls back to a neutral form', () => {
    for (const bad of ['Google', 'Byjus', 'Shit']) {
      expect(usableGivenName(bad)).toBe('');
      const r = suggestAcademyNames({ fullName: bad, expertise: ['drawing'] });
      expect(r.length).toBeGreaterThan(0); expect(r.join(' ').toLowerCase()).not.toContain(bad.toLowerCase());
    }
  });
  it('keeps letters only from the first word', () => { expect(usableGivenName('  Mary-Ann 3 Rose ')).toBe('Mary-Ann'); expect(usableGivenName('R2D2')).toBe('RD'); expect(usableGivenName('')).toBe(''); });
});

describe('UX-ONB-04 phone with an ISD code', () => {
  it('prefills the country from the device locale, India by default', () => {
    expect(isoFromLocale('en-IN')).toBe('IN'); expect(isoFromLocale('en-GB')).toBe('GB'); expect(isoFromLocale('en')).toBe('IN'); expect(isoFromLocale('fr-FR')).toBe('IN'); expect(isoFromLocale(undefined)).toBe('IN');
    expect(isdFor('IN').dial).toBe('+91'); expect(isdFor('ZZ').dial).toBe('+91');
    expect(['IN', 'GB', 'US']).toContain(deviceIso());
  });
  it('is optional and normalises an Indian number from autofill', () => {
    expect(validatePhone('IN', '  ')).toEqual({ ok: true, value: null });
    for (const raw of ['9876543210', '09876543210', '+91 98765 43210', '919876543210']) expect(validatePhone('IN', raw)).toEqual({ ok: true, value: { e164: '+919876543210', national10: '9876543210' } });
    expect(validatePhone('IN', '12345').ok).toBe(false); expect(validatePhone('IN', '5876543210').ok).toBe(false);
  });
  it('accepts other countries as E.164 without a 10-digit legacy value', () => {
    expect(validatePhone('GB', '7700 900123')).toEqual({ ok: true, value: { e164: '+447700900123', national10: null } });
    expect(validatePhone('GB', '+44 7700 900123')).toEqual({ ok: true, value: { e164: '+447700900123', national10: null } });
    expect(validatePhone('GB', '12')).toEqual({ ok: false, error: 'Enter your mobile number without the country code, or leave it blank.' });
  });
});

describe('UX-ONB-05 location is asked once and never blocks', () => {
  it('stores a grant and does not ask again', async () => {
    const store = memory(), ask = vi.fn(async () => ({ lat: 12.97, lng: 77.59 }));
    expect(await askLocationOnce(store, ask)).toBe('granted'); expect(await askLocationOnce(store, ask)).toBe('already');
    expect(ask).toHaveBeenCalledTimes(1); expect(await takePendingLocation(store)).toEqual({ lat: 12.97, lng: 77.59 });
  });
  it('treats denial, a throwing browser and a broken store as a quiet no', async () => {
    const s1 = memory(); expect(await askLocationOnce(s1, async () => null)).toBe('denied'); expect(await takePendingLocation(s1)).toBeNull();
    expect(await askLocationOnce(memory(), async () => { throw new Error('x'); })).toBe('denied');
    const broken: LocationStore = { getItem: async () => { throw new Error('x'); }, setItem: async () => { throw new Error('x'); }, removeItem: async () => { throw new Error('x'); } };
    expect(await askLocationOnce(broken, async () => ({ lat: 1, lng: 2 }))).toBe('granted');
  });
  it('keeps nothing finer than the coarse value it was given and ignores corrupt storage', async () => {
    const store = memory(); store.data.set('pp.location.v1', '{bad'); expect(await takePendingLocation(store)).toBeNull();
    expect(await askLocationOnce(store, async () => ({ lat: 1.23, lng: 4.56 }))).toBe('granted');
  });
});

describe('UX-ONB-05b location privacy on a shared phone', () => {
  it('a denial is remembered and not asked again', async () => {
    const store = memory(), ask = vi.fn(async () => null);
    expect(await askLocationOnce(store, ask)).toBe('denied'); expect(await askLocationOnce(store, ask)).toBe('already');
    expect(ask).toHaveBeenCalledTimes(1);
  });
  it('after the profile is saved the coordinates are gone from the device but we do not ask again', async () => {
    const store = memory(), ask = vi.fn(async () => ({ lat: 12.97, lng: 77.59 }));
    await askLocationOnce(store, ask); await markLocationUsed(store);
    expect(await takePendingLocation(store)).toBeNull();
    expect(store.data.get('pp.location.v1')).not.toMatch(/12\.97|77\.59/);
    expect(await askLocationOnce(store, ask)).toBe('already'); expect(ask).toHaveBeenCalledTimes(1);
  });
});

describe('UX-ONB-05c a finished user keeps no coordinates', () => {
  it('when the browser answers after an academy is already open, only the asked marker is stored', async () => {
    const store = memory(); noteSetupFinished(true);
    try { expect(await askLocationOnce(store, async () => ({ lat: 12.97, lng: 77.59 }))).toBe('granted'); } finally { noteSetupFinished(false); }
    expect(store.data.get('pp.location.v1')).toBe(JSON.stringify({ state: 'asked' })); expect(await takePendingLocation(store)).toBeNull();
  });
});

describe('UX-ONB-09 Add students hand-off', () => {
  it('opens the scan once, only for the academy named, and forgets the note', async () => {
    const store = memory();
    await setStartScan(store, 'a1');
    expect(await takeStartScan(store, 'a2')).toBe(false); // wrong academy: also forgotten
    expect(store.data.has(START_SCAN_KEY)).toBe(false);
    await setStartScan(store, 'a1');
    expect(await takeStartScan(store, 'a1')).toBe(true); expect(await takeStartScan(store, 'a1')).toBe(false);
  });
  it('never throws when storage is broken', async () => {
    const broken: LocationStore = { getItem: async () => { throw new Error('x'); }, setItem: async () => { throw new Error('x'); }, removeItem: async () => { throw new Error('x'); } };
    await expect(setStartScan(broken, 'a1')).resolves.toBeUndefined(); expect(await takeStartScan(broken, 'a1')).toBe(false);
  });
});
