// QA-DEF-2404 (Indian phone formats) and QA-DEF-2405 (file signature, not just the browser MIME) for the provider profile. Fictional data.
import { describe, expect, it } from 'vitest';
import { documentSignatureError, missingForSubmit, normalizePhone, validateProfile, type ProviderView } from '../src/provider/model';
const base = { name: 'Asha Rao', phone: '9000000024', bio: 'Football coach for children aged 8 to 14.', sports: 'Football', experience: '6' };
describe('normalizePhone (QA-DEF-2404)', () => {
  it.each([['+91 90000 00024'], ['90000 00024'], ['+91-90000-00024'], ['919000000024'], ['09000000024'], [' 9000000024 ']])('%s → 9000000024', raw => {
    expect(normalizePhone(raw)).toBe('9000000024');
  });
  it('keeps unusable numbers unusable', () => {
    expect(normalizePhone('12345')).toBe('12345'); expect(normalizePhone('+44 20 7946 0958')).not.toMatch(/^\d{10}$/); expect(normalizePhone('')).toBe('');
  });
  it('validateProfile accepts +91 and spaced numbers and still refuses short ones', () => {
    expect(validateProfile({ ...base, phone: '+91 90000 00024' }).phone).toBeUndefined();
    expect(validateProfile({ ...base, phone: '90000 00024' }).phone).toBeUndefined();
    expect(validateProfile({ ...base, phone: '90000' }).phone).toBe('Enter a phone number with 10 digits.');
  });
  it('a saved normalised number is not reported as an unsaved change', () => {
    const view: ProviderView = { status: 'draft', reason: null, decided_at: null, is_admin: false, documents: [],
      profile: { name: base.name, phone: '9000000024', bio: base.bio, sports: ['Football'], experience: 6 } };
    expect(missingForSubmit(view, { ...base, phone: '+91 90000 00024' })).not.toContain('save your profile changes');
  });
});
describe('documentSignatureError (QA-DEF-2405)', () => {
  const bytes = (...b: number[]) => new Uint8Array([...b, 0, 0, 0, 0]);
  it('accepts real JPEG, PNG and PDF signatures', () => {
    expect(documentSignatureError(bytes(0xff, 0xd8, 0xff, 0xe0), 'image/jpeg')).toBe('');
    expect(documentSignatureError(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a), 'image/png')).toBe('');
    expect(documentSignatureError(new TextEncoder().encode('%PDF-1.7\n'), 'application/pdf')).toBe('');
  });
  it('refuses a text file renamed .png, and a type that does not match its content', () => {
    expect(documentSignatureError(new TextEncoder().encode('not an image at all'), 'image/png')).toBe('Use a JPG, PNG or PDF file.');
    expect(documentSignatureError(bytes(0x89, 0x50, 0x4e, 0x47), 'application/pdf')).toBe('Use a JPG, PNG or PDF file.');
    expect(documentSignatureError(new Uint8Array(), 'image/jpeg')).toBe('Use a JPG, PNG or PDF file.');
  });
});
