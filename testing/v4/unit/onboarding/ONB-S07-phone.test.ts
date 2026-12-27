// ONB-S07 (not separately approved, AI-drafted): phone per-country length and the +91 default. Extends the coverage in tests/fb16-ux-onboarding.test.ts.
import { describe, expect, it } from 'vitest';
import { DEFAULT_ISO, ISD_OPTIONS, isdFor, isoFromLocale, validatePhone } from '../../../../src/onboarding/phone';

const IN = { ok: true, value: { e164: '+919876543210', national10: '9876543210' } };
describe('ONB-S07 phone', () => {
  it('default country is India +91', () => { expect(DEFAULT_ISO).toBe('IN'); expect(isdFor(DEFAULT_ISO).dial).toBe('+91'); expect(isoFromLocale('')).toBe('IN'); expect(isoFromLocale('en')).toBe('IN'); });
  it('blank is fine for every country', () => { for (const o of ISD_OPTIONS) { expect(validatePhone(o.iso, '')).toEqual({ ok: true, value: null }); expect(validatePhone(o.iso, ' \t ')).toEqual({ ok: true, value: null }); } });
  it('India: 10 digits and the pasted forms normalise to one stored form', () => {
    for (const raw of ['9876543210', '98765 43210', '+91 98765 43210', '+91-9876543210', '+91 (98765) 43210', '919876543210', '09876543210', ' 98765-43210 ']) expect(validatePhone('IN', raw)).toEqual(IN);
  });
  it('India: wrong lengths are rejected with a message', () => {
    for (const raw of ['987654321', '98765432101', '+91 987654321', '+91 98765432101', '12345', '5876543210', '0000000000']) { const r = validatePhone('IN', raw); expect(r.ok).toBe(false); if (!r.ok) expect(r.error).toMatch(/10-digit/); }
  });
  it('letters are ignored as non-digits, so letters only count as blank (known behaviour)', () => { expect(validatePhone('IN', 'abc')).toEqual({ ok: true, value: null }); });
  it('other countries use their own 6 to 12 digit rule and keep their dial code', () => {
    expect(validatePhone('GB', '7700 900123')).toMatchObject({ ok: true, value: { e164: '+447700900123' } });
    expect(validatePhone('US', '+1 555 123 4567')).toEqual({ ok: true, value: { e164: '+15551234567', national10: null } });
    expect(validatePhone('AE', '501234567')).toMatchObject({ ok: true, value: { e164: '+971501234567' } });
    expect(validatePhone('SG', '91234567')).toMatchObject({ ok: true, value: { e164: '+6591234567' } });
    for (const iso of ['GB', 'US', 'AE', 'SG']) { expect(validatePhone(iso, '12345').ok).toBe(false); expect(validatePhone(iso, '1234567890123').ok).toBe(false); expect(validatePhone(iso, '123456').ok).toBe(true); expect(validatePhone(iso, '123456789012').ok).toBe(true); }
  });
  it('changing the country re-validates the same digits', () => { expect(validatePhone('IN', '9876543210').ok).toBe(true); expect(validatePhone('GB', '9876543210')).toMatchObject({ ok: true, value: { e164: '+449876543210' } }); expect(validatePhone('IN', '123456').ok).toBe(false); expect(validatePhone('GB', '123456').ok).toBe(true); });
  it('national10 is only ever set for India', () => { for (const o of ISD_OPTIONS.filter(o => o.iso !== 'IN')) { const r = validatePhone(o.iso, '700123456'); expect(r).toMatchObject({ ok: true }); if (r.ok && r.value) expect(r.value.national10).toBeNull(); } });
  it('a pasted dial code of another country is not silently accepted for India', () => { expect(validatePhone('IN', '+44 7911 123456').ok).toBe(false); });
  it('unknown country falls back to India', () => { expect(validatePhone('ZZ', '9876543210')).toEqual(IN); });
});
