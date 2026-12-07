// Contract C1.2 (PV-02, PV-05, PV-06). Pure rules shared by the screen and unit tests; the database enforces the same limits.
export type ProviderStatus = 'draft' | 'pending' | 'verified' | 'rejected';
export type ProviderValues = { name: string; phone: string; bio: string; sports: string; experience: string };
export type ProviderErrors = Partial<Record<keyof ProviderValues, string>>;
export type ProviderView = { status: ProviderStatus; reason: string | null; decided_at: string | null; is_admin: boolean;
  profile: { name: string; phone: string; bio: string; sports: string[]; experience: number | null }; documents: { kind: DocumentKind; file_name: string }[] };
export type DocumentKind = 'photo_id' | 'qualification';
export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
// QA-DEF-2404: accept "+91 90000 00024", "90000 00024", "0900…" etc. Keep digits; drop a leading 91 (12 digits) or 0 (11 digits).
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}
// QA-DEF-2405: the file's first bytes must match its declared type (the browser type comes from the file name only).
const SIGNATURES: Record<string, number[]> = { 'image/jpeg': [0xff, 0xd8, 0xff], 'image/png': [0x89, 0x50, 0x4e, 0x47], 'application/pdf': [0x25, 0x50, 0x44, 0x46] };
export function documentSignatureError(bytes: Uint8Array, mime: string): string {
  const sig = SIGNATURES[mime];
  return sig && bytes.length >= sig.length && sig.every((b, i) => bytes[i] === b) ? '' : 'Use a JPG, PNG or PDF file.';
}
export const splitSports = (text: string) => text.split(',').map(part => part.trim()).filter(Boolean);
export function validateProfile(v: ProviderValues): ProviderErrors {
  const errors: ProviderErrors = {};
  if (!v.name.trim()) errors.name = 'Enter your full name.';
  if (!/^\d{10}$/.test(normalizePhone(v.phone))) errors.phone = 'Enter a phone number with 10 digits.';
  if (v.bio.trim().length < 20) errors.bio = 'Write at least 20 characters about yourself.';
  if (splitSports(v.sports).length === 0) errors.sports = 'Add at least one sport.';
  if (!/^\d{1,2}$/.test(v.experience.trim()) || Number(v.experience) > 60) errors.experience = 'Enter years of experience as a whole number.';
  return errors;
}
export function validateDocument(file: { mime: string; size: number }): string {
  if (!ALLOWED_TYPES.includes(file.mime)) return 'Use a JPG, PNG or PDF file.';
  if (file.size === 0) return 'This file is empty.';
  if (file.size > MAX_DOCUMENT_BYTES) return 'This file is larger than 5 MB.';
  return '';
}
export const toValues = (view: ProviderView): ProviderValues => ({ name: view.profile.name, phone: view.profile.phone, bio: view.profile.bio,
  sports: view.profile.sports.join(', '), experience: view.profile.experience === null ? '' : String(view.profile.experience) });
export function missingForSubmit(view: ProviderView, current: ProviderValues): string[] {
  const saved = toValues(view), items: string[] = [];
  if (Object.keys(validateProfile(saved)).length) items.push('complete your profile');
  else if ((Object.keys(saved) as (keyof ProviderValues)[]).some(key => key === 'phone' ? normalizePhone(saved.phone) !== normalizePhone(current.phone) : saved[key] !== current[key])) items.push('save your profile changes');
  if (!view.documents.some(d => d.kind === 'photo_id')) items.push('add your photo ID');
  if (!view.documents.some(d => d.kind === 'qualification')) items.push('add your qualification');
  return items;
}
export const statusLabel: Record<ProviderStatus, string> = { draft: 'Not submitted', pending: 'Pending review', verified: 'Verified', rejected: 'Rejected' };
export const approvalDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
