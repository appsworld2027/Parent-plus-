// Onboarding v2 W3 (A12, R25): what the wizard keeps as a draft, and how a stored draft is read back. Pure.
// Only form values the coach typed. Never a password, a token, an invite link or pasted text (the invite token lives in spaces/inviteCapture).
import type { SetupValues } from './SetupSteps';
import { DEFAULT_ISO } from './phone';
import { SUBJECT_LIMIT } from './academyNaming';

export type DraftExtra = { academyEdited: boolean };
const str = (x: unknown, max: number): string => (typeof x === 'string' ? x.slice(0, max) : '');

export function toDraftValues(v: SetupValues, extra: DraftExtra): Record<string, unknown> {
  return { role: v.role, owner: v.owner, callName: v.callName, gender: v.gender, expertise: v.expertise, otherSubject: v.otherSubject, iso: v.iso, phone: v.phone, academy: v.academy, academyEdited: extra.academyEdited };
}
export function fromDraftValues(raw: Record<string, unknown>, base: SetupValues): { values: SetupValues; academyEdited: boolean } {
  const role = raw.role === 'teacher' || raw.role === 'owner' || raw.role === 'both' ? raw.role : '';
  const gender = raw.gender === 'M' || raw.gender === 'F' || raw.gender === 'X' ? raw.gender : '';
  const expertise = Array.isArray(raw.expertise) ? [...new Set(raw.expertise.filter((x): x is string => typeof x === 'string' && /^[a-z_]{1,40}$/.test(x)))].slice(0, SUBJECT_LIMIT) : [];
  return {
    values: { ...base, role, owner: str(raw.owner, 100), callName: str(raw.callName, 50), gender, expertise, otherSubject: str(raw.otherSubject, 40), iso: str(raw.iso, 2) || DEFAULT_ISO, phone: str(raw.phone, 20), academy: str(raw.academy, 60) },
    academyEdited: raw.academyEdited === true,
  };
}
