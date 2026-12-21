// FB16 UX onboarding, reworked by Onboarding v2 W3: step validation as pure functions (inline, per-field messages).
import { OTHER_SUBJECT, expertiseError, isRoleKind, type RoleKind } from './role';
import { ACADEMY_NAME_MAX, firstNameFor, validateOtherSubject } from './academyNaming';
import { EXPERTISE_OPTIONS, NAME_MAX } from './profile';
import { validatePhone } from './phone';
import type { SetupErrors, SetupValues } from './SetupSteps';

export const DISPLAY_NAME_MAX = 50;
const collapse = (s: string) => s.replace(/\s+/g, ' ').trim();
/** Labels of the listed subjects, used so a typed "Other" subject cannot repeat one of the chips. */
export const LISTED_SUBJECT_LABELS: string[] = EXPERTISE_OPTIONS.map(o => o.label);

export type ProfileStepOk = { name: string; gender: 'M' | 'F' | null; expertise: string[]; otherSubject: string; role: RoleKind; callName: string | null; e164: string | null; national10: string | null };
type ProfileFields = Pick<SetupValues, 'role' | 'owner' | 'callName' | 'gender' | 'expertise' | 'otherSubject' | 'iso' | 'phone'>;
/** Gender is optional (A5): "Prefer not to say" and no choice both give null. The display name is optional (A1, S28): empty means the first name. */
export function validateProfileStep(v: ProfileFields): { ok: true; value: ProfileStepOk } | { ok: false; errors: SetupErrors } {
  const errors: SetupErrors = {};
  if (!isRoleKind(v.role)) errors.role = 'Choose your role.';
  const name = collapse(v.owner);
  if (!name) errors.name = 'Enter your name.'; else if (name.length > NAME_MAX) errors.name = `Use up to ${NAME_MAX} characters for your name.`;
  const chosen = [...new Set(v.expertise)];
  const exp = expertiseError(chosen.length, isRoleKind(v.role) ? v.role : '');
  let other = '';
  if (exp) errors.expertise = exp;
  else if (chosen.includes(OTHER_SUBJECT)) { const o = validateOtherSubject(v.otherSubject, LISTED_SUBJECT_LABELS); if (o.ok) other = o.value; else errors.expertise = o.error; }
  const phone = validatePhone(v.iso, v.phone);
  if (!phone.ok) errors.phone = phone.error;
  if (Object.keys(errors).length || !phone.ok || !isRoleKind(v.role)) return { ok: false, errors };
  const call = collapse(v.callName);
  return { ok: true, value: { name, gender: v.gender === 'M' || v.gender === 'F' ? v.gender : null, expertise: chosen, otherSubject: other, role: v.role, callName: (call ? call.slice(0, DISPLAY_NAME_MAX) : firstNameFor(name)) || null, e164: phone.value?.e164 ?? null, national10: phone.value?.national10 ?? null } };
}
export function validateAcademyStep(v: Pick<SetupValues, 'owner' | 'academy'>, askName: boolean): SetupErrors {
  const errors: SetupErrors = {};
  if (askName && !collapse(v.owner)) errors.name = 'Enter your name.';
  const name = collapse(v.academy);
  if (!name) errors.academy = 'Enter your academy name.';
  else if (name.length > ACADEMY_NAME_MAX) errors.academy = `Use up to ${ACADEMY_NAME_MAX} characters for the academy name.`;
  return errors;
}
export function validateFinishStep(v: Pick<SetupValues, 'finish'>): SetupErrors {
  return v.finish ? {} : { finish: 'Choose Add a class or Add students.' };
}
