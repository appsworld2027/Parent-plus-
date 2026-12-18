// FB16 S3 (CP-A5, CP-A6, CP-B1, CP-A2): lean profile rules, suggested names and reopen step. Pure logic, no I/O.
import { describe, expect, it } from 'vitest';
import { EXPERTISE_OPTIONS, nextSetupStep, suggestNames, validateProfile } from '../src/onboarding/profile';

const ok = { name: 'Asha Rao', gender: 'F', expertise: ['drawing'], phone: '' };

describe('FB16-S3-01 name and gender', () => {
  it('accepts name, F and one expertise', () => {
    const r = validateProfile(ok);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toEqual({ name: 'Asha Rao', gender: 'F', expertise: ['drawing'], phone: null });
  });
  it('requires a name', () => {
    const r = validateProfile({ ...ok, name: '   ' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.name).toBe('Enter your name.');
  });
  it('requires gender M or F and refuses anything else', () => {
    for (const g of ['', 'X', 'f', undefined]) {
      const r = validateProfile({ ...ok, gender: g as never });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errors.gender).toBe('Choose M or F.');
    }
    expect(validateProfile({ ...ok, gender: 'M' }).ok).toBe(true);
  });
  it('FB18: no gender justification line is exported or shown', async () => {
    const mod = await import('../src/onboarding/profile');
    expect('GENDER_PURPOSE_NOTE' in mod).toBe(false);
  });
});

describe('FB16-S3-02 expertise from curriculum packs', () => {
  it('offers pack labels but never the catch-all general pack', () => {
    const codes = EXPERTISE_OPTIONS.map(o => o.code);
    expect(codes).toContain('drawing');
    expect(codes).toContain('gymnastics');
    expect(codes).not.toContain('general');
    expect(EXPERTISE_OPTIONS.find(o => o.code === 'drawing')?.label).toBe('Drawing');
  });
  it('needs at least one and refuses unknown codes', () => {
    const none = validateProfile({ ...ok, expertise: [] });
    expect(none.ok).toBe(false);
    if (!none.ok) expect(none.errors.expertise).toBe('Choose at least one area of expertise.');
    expect(validateProfile({ ...ok, expertise: ['astrology'] }).ok).toBe(false);
  });
  it('removes duplicates', () => {
    const r = validateProfile({ ...ok, expertise: ['drawing', 'drawing', 'music'] });
    if (r.ok) expect(r.value.expertise).toEqual(['drawing', 'music']); else throw new Error('expected ok');
  });
});

describe('FB16-S3-03 phone is optional', () => {
  it('accepts blank, 10 digits and +91 forms', () => {
    for (const p of ['', undefined, '9876543210', '+91 98765 43210', '098765 43210']) expect(validateProfile({ ...ok, phone: p }).ok).toBe(true);
  });
  it('stores digits only and refuses a bad number', () => {
    const r = validateProfile({ ...ok, phone: '+91 98765 43210' });
    if (r.ok) expect(r.value.phone).toBe('9876543210'); else throw new Error('expected ok');
    const bad = validateProfile({ ...ok, phone: '12345' });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors.phone).toBe('Enter a 10-digit mobile number or leave it blank.');
  });
});

describe('FB16-S3-05 no time zone or currency', () => {
  it('the profile value carries neither', () => {
    const r = validateProfile(ok);
    if (r.ok) { expect(Object.keys(r.value)).not.toContain('timezone'); expect(Object.keys(r.value)).not.toContain('currency'); }
  });
});

describe('FB16-S3-06 suggested class and batch names', () => {
  it('suggests separate class and batch names from expertise, age band and schedule', () => {
    const s = suggestNames({ expertise: ['drawing'], ageBand: '6_8', schedule: { days: ['sat'], time: '17:00' } });
    expect(s.className).toBe('Drawing');
    expect(s.batchName).toBe('Drawing 6-8 yrs, Sat 5 pm');
    expect(s.className).not.toBe(s.batchName);
  });
  it('falls back safely with no expertise, age or schedule', () => {
    expect(suggestNames({ expertise: [] })).toEqual({ className: 'My class', batchName: 'Batch 1' });
    expect(suggestNames({ expertise: ['music'] }).batchName).toBe('Music batch');
  });
  it('uses the first expertise only for a multi-select', () => {
    expect(suggestNames({ expertise: ['music', 'drawing'] }).className).toBe('Music');
  });
});

describe('FB16-S3-07 reopen at the next step for a known user', () => {
  const base = { signedIn: true, hasProfile: false, hasWorkspace: false, hasClass: false };
  it('never asks a signed-in user to sign in or start again', () => {
    expect(nextSetupStep(base)).toBe('profile');
    expect(nextSetupStep({ ...base, hasProfile: true })).toBe('workspace');
    expect(nextSetupStep({ ...base, hasProfile: true, hasWorkspace: true })).toBe('class');
    expect(nextSetupStep({ ...base, hasProfile: true, hasWorkspace: true, hasClass: true })).toBe('home');
  });
  it('a user with a workspace but no profile is asked only for the profile', () => {
    expect(nextSetupStep({ ...base, hasWorkspace: true })).toBe('profile');
  });
  it('signed out goes to sign-in', () => {
    expect(nextSetupStep({ ...base, signedIn: false })).toBe('sign-in');
  });
});

import { suggestSetup } from '../src/onboarding/profile';
describe('FB16-S3-06 one suggestion for the whole setup form', () => {
  it('suggests business, class and batch names from name and first expertise', () => {
    expect(suggestSetup({ owner: 'Meera Iyer', expertise: ['drawing'] })).toEqual({ academy: "Meera's Drawing classes", className: 'Drawing', batchName: 'Drawing batch' });
  });
  it('suggests nothing until there is an expertise', () => {
    expect(suggestSetup({ owner: 'Meera', expertise: [] })).toEqual({ academy: '', className: '', batchName: '' });
  });
  it('still suggests a business name when the owner name is blank', () => {
    expect(suggestSetup({ owner: '  ', expertise: ['music'] }).academy).toBe('My Music classes');
  });
});
