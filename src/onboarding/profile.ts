// FB16 S3 (CP-A5, CP-A6, CP-B1, CP-A2): lean first-run profile. Pure: no I/O, no clock.
// Time zone and currency are never asked (IST and INR are database defaults; later from location).
import { ALL_PACK_CODES, PACK_MANIFESTS } from '../curriculum';
import { cleanOtherSubject } from './nameSuggestions';

export type Gender = 'M' | 'F';

export const EXPERTISE_OPTIONS: { code: string; label: string }[] = ALL_PACK_CODES.filter(c => c !== 'general').map(c => ({ code: c, label: PACK_MANIFESTS[c].label }));
const EXPERTISE_CODES = new Set(EXPERTISE_OPTIONS.map(o => o.code));

export type ProfileInput = { name?: string; gender?: string; expertise?: string[]; phone?: string };
export type Profile = { name: string; gender: Gender; expertise: string[]; phone: string | null };
export type ProfileResult = { ok: true; value: Profile } | { ok: false; errors: Partial<Record<'name' | 'gender' | 'expertise' | 'phone', string>> };

export const NAME_MAX = 100;

export function validateProfile(i: ProfileInput): ProfileResult {
  const errors: Partial<Record<'name' | 'gender' | 'expertise' | 'phone', string>> = {};
  const name = (i.name ?? '').trim();
  if (!name) errors.name = 'Enter your name.';
  else if (name.length > NAME_MAX) errors.name = `Use up to ${NAME_MAX} characters for your name.`;
  if (i.gender !== 'M' && i.gender !== 'F') errors.gender = 'Choose M or F.';
  const expertise = [...new Set(i.expertise ?? [])];
  if (expertise.length === 0) errors.expertise = 'Choose at least one area of expertise.';
  else if (expertise.some(c => !EXPERTISE_CODES.has(c))) errors.expertise = 'Choose areas of expertise from the list.';
  let phone: string | null = null;
  const raw = (i.phone ?? '').trim();
  if (raw) {
    const digits = raw.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
    if (/^\d{10}$/.test(digits)) phone = digits; else errors.phone = 'Enter a 10-digit mobile number or leave it blank.';
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { name, gender: i.gender as Gender, expertise, phone } };
}

const DAYS: Record<string, string> = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };
function clock(t: string): string | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t); if (!m) return null;
  const h = Number(m[1]), min = m[2];
  if (h > 23) return null;
  return `${h % 12 || 12}${min === '00' ? '' : ':' + min} ${h < 12 ? 'am' : 'pm'}`;
}
export type NameInput = { expertise: string[]; ageBand?: string; schedule?: { days: string[]; time?: string }; otherSubject?: string };
// Class name and batch name are separate fields; both are suggestions the user edits before saving.
export function suggestNames(i: NameInput): { className: string; batchName: string } {
  const first = i.expertise.find(c => EXPERTISE_CODES.has(c));
  const other = i.expertise.includes('other') ? cleanOtherSubject(i.otherSubject) : ''; // FB19 C06: a typed subject names the first class when no listed subject was chosen
  if (!first && !other) return { className: 'My class', batchName: 'Batch 1' };
  const label = first ? PACK_MANIFESTS[first as keyof typeof PACK_MANIFESTS].label : other;
  const age = i.ageBand && /^\d+_\d+$/.test(i.ageBand) ? `${i.ageBand.replace('_', '-')} yrs` : '';
  const days = (i.schedule?.days ?? []).map(d => DAYS[d]).filter(Boolean).join('/');
  const time = i.schedule?.time ? clock(i.schedule.time) : null;
  const when = [days, time].filter(Boolean).join(' ');
  if (!age && !when) return { className: label, batchName: `${label} batch` };
  return { className: label, batchName: [age ? `${label} ${age}` : label, when].filter(Boolean).join(', ') };
}

export type SetupState = { signedIn: boolean; hasProfile: boolean; hasWorkspace: boolean; hasClass: boolean };
export type SetupStep = 'sign-in' | 'profile' | 'workspace' | 'class' | 'home';
// A known user reopens at the first incomplete step; never asked to sign in again or start over.
export function nextSetupStep(s: SetupState): SetupStep {
  if (!s.signedIn) return 'sign-in';
  if (!s.hasProfile) return 'profile';
  if (!s.hasWorkspace) return 'workspace';
  if (!s.hasClass) return 'class';
  return 'home';
}

// One suggestion for the whole setup form: business name, class name and first batch name. Pure; editable by the user.
export function suggestSetup(i: { owner: string; expertise: string[] }): { academy: string; className: string; batchName: string } {
  const first = i.expertise.find(c => EXPERTISE_CODES.has(c));
  if (!first) return { academy: '', className: '', batchName: '' };
  const n = suggestNames({ expertise: i.expertise });
  const given = i.owner.trim().split(/\s+/)[0];
  return { academy: `${given ? `${given}'s` : 'My'} ${n.className} classes`, className: n.className, batchName: n.batchName };
}
