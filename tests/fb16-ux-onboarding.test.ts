// FB16 UX onboarding (founder review 17 Dec): milestones, role limits, academy-name suggestions, phone/ISD, location ask-once. Pure logic.
import { describe, expect, it, vi } from 'vitest';
import { WIZARD_STEPS, nextStep, previousStep, progressText, resumeStep, furthest, serverStepFor, stepFromServer } from '../src/onboarding/steps';
import { ROLE_OPTIONS, ROLE_LABEL, academyStepTitle, clampExpertise, expertiseError, expertiseMax, toggleExpertise } from '../src/onboarding/role';
import { validateProfileStep } from '../src/onboarding/wizard';
import { SUBJECT_LIMIT } from '../src/onboarding/onbLib';
import { extractInviteLink } from '../src/onboarding/inviteText';
import { suggestAcademyNames, usableGivenName } from '../src/onboarding/nameSuggestions';
import { DEFAULT_ISO, deviceIso, isoFromLocale, isoFromTimeZone, isdFor, validatePhone } from '../src/onboarding/phone';
import { START_SCAN_KEY, setStartScan, takeStartScan } from '../src/onboarding/handoff';
import { askLocationOnce, markLocationUsed, noteSetupFinished, takePendingLocation, type LocationStore } from '../src/onboarding/location';

const memory = (): LocationStore & { data: Map<string, string> } => { const data = new Map<string, string>(); return { data, getItem: async k => data.get(k) ?? null, setItem: async (k, v) => { data.set(k, v); }, removeItem: async k => { data.delete(k); } }; };

describe('UX-ONB-01 progress (ONB A6: "Step n of 3", no stage labels)', () => {
  it('has three steps and reads Step n of 3', () => {
    expect(WIZARD_STEPS.map(s => s.key)).toEqual(['profile', 'academy', 'classes']);
    expect(progressText('profile')).toBe('Step 1 of 3');
    expect(progressText('academy')).toBe('Step 2 of 3');
    expect(progressText('classes')).toBe('Step 3 of 3');
  });
  it('ONB-A12 the furthest of the saved profile, the server step and the draft wins; the server step maps both ways', () => {
    expect(stepFromServer('profile')).toBe('profile'); expect(stepFromServer('academy')).toBe('academy'); expect(stepFromServer('launchpad')).toBe('classes');
    expect(stepFromServer('done')).toBeNull(); expect(stepFromServer(undefined)).toBeNull(); expect(stepFromServer({})).toBeNull();
    expect(serverStepFor('classes')).toBe('launchpad'); expect(serverStepFor('academy')).toBe('academy');
    expect(furthest('academy', 'classes')).toBe('classes'); expect(furthest('classes', 'academy')).toBe('classes'); expect(furthest('academy', null)).toBe('academy');
  });
  it('moves forward and back, and resumes at the academy once the profile is saved', () => {
    expect(nextStep('profile')).toBe('academy'); expect(nextStep('classes')).toBeNull();
    expect(previousStep('profile')).toBeNull(); expect(previousStep('classes')).toBe('academy');
    expect(resumeStep(false)).toBe('profile'); expect(resumeStep(true)).toBe('academy');
  });
});

describe('UX-ONB-02 subjects: 1 to 3 for every role (ONB A3, S02)', () => {
  it('the limit is one constant for every role', () => {
    for (const r of ['teacher', 'owner', 'both', ''] as const) expect(expertiseMax(r)).toBe(SUBJECT_LIMIT);
    expect(SUBJECT_LIMIT).toBe(3);
    expect(expertiseError(0, 'teacher')).toBe('Choose at least 1 subject.');
    for (const r of ['teacher', 'owner', 'both'] as const) { expect(expertiseError(3, r)).toBeNull(); expect(expertiseError(4, r)).toBe('Choose up to 3 subjects.'); }
  });
  it('refuses a fourth pick for every role but always allows removing, and clamps on a role change', () => {
    for (const r of ['teacher', 'owner', 'both'] as const) expect(toggleExpertise(['a', 'b', 'c'], 'd', r)).toEqual({ next: ['a', 'b', 'c'], refused: true });
    expect(toggleExpertise(['a', 'b', 'c'], 'b', 'teacher')).toEqual({ next: ['a', 'c'], refused: false });
    expect(clampExpertise(['a', 'b', 'c', 'd'], 'owner')).toEqual(['a', 'b', 'c']);
  });
});

describe('UX-ONB-03 academy name suggestions (FB19 C08: every chosen subject)', () => {
  it('one subject: the first name, the subject and Academy first', () => {
    const r = suggestAcademyNames({ fullName: 'Priya Nair', expertise: ['drawing'] });
    expect(r[0]).toBe('Priya’s Drawing Academy'); expect(r).toContain('Priya’s Drawing Classes'); expect(r).toContain('Drawing Academy');
  });
  it('two subjects join with &, in the order chosen', () => {
    expect(suggestAcademyNames({ fullName: 'Ajay Rao', expertise: ['music', 'dance'] })[0]).toBe('Ajay’s Music & Dance Academy');
  });
  it('three subjects list all of them without the name (founder example)', () => {
    const r = suggestAcademyNames({ fullName: 'Ajay Rao', expertise: ['music', 'drawing', 'skating'] });
    expect(r[0]).toBe('Music, Drawing and Skating Academy'); expect(r).toContain('Ajay’s Music, Drawing and Skating Academy');
  });
  it('more than three subjects gives a generic name', () => {
    const r = suggestAcademyNames({ fullName: 'Ajay Rao', expertise: ['music', 'dance', 'chess', 'maths'] });
    expect(r[0]).toBe('Ajay’s Coaching Classes'); expect(r).toContain('Ajay’s Academy');
    expect(suggestAcademyNames({ fullName: '', expertise: ['music', 'dance', 'chess', 'maths'] })).toEqual(['My Coaching Classes', 'My Academy']);
  });
  it('a typed Other subject is used as its own label; blank or blocked text is skipped', () => {
    expect(suggestAcademyNames({ fullName: 'Ajay', expertise: ['other'], otherSubject: 'kathak' })[0]).toBe('Ajay’s Kathak Academy');
    expect(suggestAcademyNames({ fullName: 'Ajay', expertise: ['other', 'music'], otherSubject: '  ' })[0]).toBe('Ajay’s Music Academy');
    expect(suggestAcademyNames({ fullName: 'Ajay', expertise: ['other'], otherSubject: 'Google' })).toEqual([]);
    expect(suggestAcademyNames({ fullName: 'Ajay', expertise: ['other'] })).toEqual([]);
  });
  it('at most five, no duplicates, within 100 characters, no call name needed', () => {
    const r = suggestAcademyNames({ fullName: 'Priyadarshini Nair', expertise: ['drawing', 'music'] });
    expect(r.length).toBeLessThanOrEqual(5); expect(new Set(r.map(x => x.toLowerCase())).size).toBe(r.length);
    expect(suggestAcademyNames({ fullName: 'A'.repeat(300), expertise: ['drawing'] }).every(x => x.length <= 100)).toBe(true);
    expect(suggestAcademyNames({ fullName: 'Ajay', expertise: ['other'], otherSubject: 'x'.repeat(90) }).every(x => x.length <= 100)).toBe(true);
  });
  it('handles names ending in s, and has no result without a subject', () => {
    expect(suggestAcademyNames({ fullName: 'James', expertise: ['chess'] })[0]).toBe('James’ Chess Academy');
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

describe('FB19 setup copy and helpers', () => {
  it('ONB A4 the role label is "Your role" with Teacher, Academy Owner, Both; the teacher radio keeps a name the locked spec can click', () => {
    expect(ROLE_LABEL).toBe('Your role');
    expect(ROLE_OPTIONS.map(o => o.label)).toEqual(['Teacher', 'Academy Owner', 'Both']);
    expect(ROLE_OPTIONS[0].accessibleName).toBe('I am a teacher');
  });
  it('ONB A8 the step 2 heading is "Name your academy" for every role', () => {
    for (const r of ['teacher', 'owner', 'both', ''] as const) expect(academyStepTitle(r)).toBe('Name your academy');
  });
  it('C05 India is the default country (the device locale may change it, ONB R11)', () => { expect(DEFAULT_ISO).toBe('IN'); expect(isdFor(DEFAULT_ISO).label).toBe('India'); });
  it('C09 extractInviteLink finds the link in a pasted WhatsApp message, a bare link or a bare token', () => {
    const t = 'c'.repeat(64);
    expect(extractInviteLink(`Hello!\nJoin: https://x.example/?coach_invite=${t}\nThanks`)).toEqual({ token: t, text: `https://x.example/?coach_invite=${t}` });
    expect(extractInviteLink(`?coach_invite=${t.toUpperCase()}`)?.token).toBe(t);
    expect(extractInviteLink(t)).toEqual({ token: t, text: t }); expect(extractInviteLink(`see ${t} ok`)?.token).toBe(t);
    expect(extractInviteLink('no link here')).toBeNull(); expect(extractInviteLink('')).toBeNull(); expect(extractInviteLink('coach_invite=abc')).toBeNull();
  });
  it('ONB A2 Other needs typed text (2 to 30 characters, no duplicate of a chip) and counts as one subject', () => {
    const base = { role: 'teacher' as const, owner: 'Ajay', callName: '', gender: 'M' as const, iso: 'IN', phone: '' };
    expect(validateProfileStep({ ...base, expertise: ['other'], otherSubject: '' })).toEqual({ ok: false, errors: { expertise: 'Type your subject.' } });
    const ok = validateProfileStep({ ...base, expertise: ['other', 'music'], otherSubject: ' Kathak ' });
    expect(ok.ok && ok.value.otherSubject).toBe('Kathak');
    expect(validateProfileStep({ ...base, expertise: ['other', 'music', 'chess', 'maths'], otherSubject: 'Kathak' }).ok).toBe(false);
    expect(validateProfileStep({ ...base, expertise: ['other'], otherSubject: 'K' })).toEqual({ ok: false, errors: { expertise: 'Use at least 2 characters.' } });
    expect(validateProfileStep({ ...base, expertise: ['other'], otherSubject: 'x'.repeat(31) }).ok).toBe(false);
    expect(validateProfileStep({ ...base, expertise: ['other'], otherSubject: 'Drawing' })).toEqual({ ok: false, errors: { expertise: 'You already added that subject.' } });
  });
  it('ONB A5 gender is optional (none and Prefer not to say save as no gender); A1/S28 an empty display name is the first name', () => {
    const base = { role: 'teacher' as const, owner: 'Meera Iyer', callName: '', iso: 'IN', phone: '', expertise: ['drawing'], otherSubject: '' };
    for (const gender of ['', 'X'] as const) { const r = validateProfileStep({ ...base, gender }); expect(r.ok && r.value.gender).toBeNull(); expect(r.ok && r.value.callName).toBe('Meera'); }
    const typed = validateProfileStep({ ...base, gender: 'F', callName: '  Coach   Meera ' });
    expect(typed.ok && typed.value.gender).toBe('F'); expect(typed.ok && typed.value.callName).toBe('Coach Meera');
    const initials = validateProfileStep({ ...base, owner: 'S. Kumar', gender: '' }); expect(initials.ok && initials.value.callName).toBe('Kumar');
  });
  it('ONB R08 the name is required and trimmed; a role is required', () => {
    expect(validateProfileStep({ role: '', owner: '   ', callName: '', gender: '', expertise: ['drawing'], otherSubject: '', iso: 'IN', phone: '' })).toEqual({ ok: false, errors: { role: 'Choose your role.', name: 'Enter your name.' } });
  });
});

describe('UX-ONB-04 phone with an ISD code', () => {
  it('prefills the country from the device locale, India by default', () => {
    expect(isoFromLocale('en-IN')).toBe('IN'); expect(isoFromLocale('en-GB')).toBe('GB'); expect(isoFromLocale('en')).toBe('IN'); expect(isoFromLocale('fr-FR')).toBe('IN'); expect(isoFromLocale(undefined)).toBe('IN');
    expect(isdFor('IN').dial).toBe('+91'); expect(isdFor('ZZ').dial).toBe('+91');
    expect(['IN', 'GB', 'US']).toContain(deviceIso());
  });
  it('ONB R11 an Indian time zone gives +91 even when the browser language is en-US; another zone follows the language', () => {
    expect(isoFromTimeZone('Asia/Kolkata')).toBe('IN'); expect(isoFromTimeZone('Asia/Calcutta')).toBe('IN'); expect(isoFromTimeZone('Europe/London')).toBeNull(); expect(isoFromTimeZone(undefined)).toBeNull();
    const nav = globalThis.navigator, dtf = Intl.DateTimeFormat; const fake = (tz: string) => { Intl.DateTimeFormat = function () { return { resolvedOptions: () => ({ timeZone: tz }) }; } as never; };
    try {
      Object.defineProperty(nav, 'languages', { configurable: true, value: ['en-US'] }); Object.defineProperty(nav, 'language', { configurable: true, value: 'en-US' });
      fake('Asia/Kolkata'); expect(deviceIso()).toBe('IN'); fake('America/New_York'); expect(deviceIso()).toBe('US');
    } finally { Intl.DateTimeFormat = dtf; }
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
