// S-29 (V5 money): the UPI link carries the right amount; invalid inputs return null. Pure, fictional data.
import { describe, expect, it } from 'vitest';
import { upiLink, validVpa } from '../../../../src/fees/upiLink';

const ok = { vpa: 'coach@examplebank', payee: 'Meera Pottery Studio', amountPaise: 120000, note: 'Pottery Nov 2026' };

describe('S-29 upiLink', () => {
  it('valid input gives the exact URL with two-decimal rupees and encoded fields', () => {
    expect(upiLink(ok)).toBe('upi://pay?pa=coach%40examplebank&pn=Meera%20Pottery%20Studio&am=1200.00&cu=INR&tn=Pottery%20Nov%202026');
  });
  it('paise become rupees with two decimals (1 paisa, 50 paise, 12345 paise)', () => {
    expect(upiLink({ ...ok, amountPaise: 1 })).toContain('am=0.01&');
    expect(upiLink({ ...ok, amountPaise: 50 })).toContain('am=0.50&');
    expect(upiLink({ ...ok, amountPaise: 12345 })).toContain('am=123.45&');
  });
  it('bad VPA returns null (no @, empty, spaces, two @, bad characters)', () => {
    for (const vpa of ['coach', '', 'coach @bank', 'a@b@c', '@bank', 'coach@', 'co<ach>@bank', 'x'.repeat(100) + '@bank']) expect(upiLink({ ...ok, vpa })).toBeNull();
    expect(validVpa('coach.name-1_x@okbank')).toBe(true);
    expect(validVpa('coach')).toBe(false);
  });
  it('zero, negative, fractional-paise, NaN and absurd amounts return null', () => {
    for (const amountPaise of [0, -100, 10.5, Number.NaN, Number.POSITIVE_INFINITY, 100_000_000_000]) expect(upiLink({ ...ok, amountPaise })).toBeNull();
  });
  it('empty payee returns null', () => {
    expect(upiLink({ ...ok, payee: '' })).toBeNull();
    expect(upiLink({ ...ok, payee: '   ' })).toBeNull();
  });
  it('long note is cut to 50 characters', () => {
    const url = upiLink({ ...ok, note: 'n'.repeat(80) })!;
    expect(decodeURIComponent(url.split('tn=')[1]).length).toBe(50);
  });
  it('a missing or blank note leaves the tn field out', () => {
    expect(upiLink({ ...ok, note: undefined })).not.toContain('tn=');
    expect(upiLink({ ...ok, note: '   ' })).not.toContain('tn=');
  });
  it('special characters in payee and note cannot inject extra fields', () => {
    const url = upiLink({ ...ok, payee: 'A&am=1', note: 'x&pa=evil@bank#' })!;
    expect(new URL(url.replace('upi://', 'https://')).searchParams.getAll('am')).toEqual(['1200.00']);
    expect(new URL(url.replace('upi://', 'https://')).searchParams.getAll('pa')).toEqual(['coach@examplebank']);
  });
});
