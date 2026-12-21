// FB16 UX onboarding: step validation as pure functions (inline, per-field messages).
import { validateProfile } from './profile';
import { OTHER_SUBJECT, expertiseError, isRoleKind, type RoleKind } from './role';
import { cleanOtherSubject } from './nameSuggestions';
import { validatePhone } from './phone';
import { ACADEMY_NAME_MAX } from './nameSuggestions';
import type { SetupErrors, SetupValues } from './SetupSteps';

export type ProfileStepOk = { name: string; gender: 'M' | 'F'; expertise: string[]; otherSubject: string; role: RoleKind; callName: string | null; e164: string | null; national10: string | null };
export function validateProfileStep(v: Pick<SetupValues, 'role' | 'owner' | 'callName' | 'gender' | 'expertise' | 'otherSubject' | 'iso' | 'phone'>): { ok: true; value: ProfileStepOk } | { ok: false; errors: SetupErrors } {
  const errors: SetupErrors = {};
  if (!isRoleKind(v.role)) errors.role = 'Choose one.';
  const listed = v.expertise.filter(c => c !== OTHER_SUBJECT); // 'other' is checked below; the shared validator only knows the listed packs
  const base = validateProfile({ name: v.owner, gender: v.gender, expertise: listed.length ? listed : ['drawing'], phone: '' });
  if (!base.ok) { if (base.errors.name) errors.name = base.errors.name; if (base.errors.gender) errors.gender = base.errors.gender; }
  const exp = expertiseError(new Set(v.expertise).size, isRoleKind(v.role) ? v.role : '');
  const other = cleanOtherSubject(v.otherSubject);
  if (exp) errors.expertise = exp; else if (v.expertise.includes(OTHER_SUBJECT) && !other) errors.expertise = 'Type your subject.';
  const phone = validatePhone(v.iso, v.phone);
  if (!phone.ok) errors.phone = phone.error;
  if (Object.keys(errors).length || !base.ok || !phone.ok || !isRoleKind(v.role)) return { ok: false, errors };
  const call = v.callName.trim();
  return { ok: true, value: { name: base.value.name, gender: base.value.gender, expertise: [...new Set(v.expertise)], otherSubject: other, role: v.role, callName: call ? call.slice(0, 50) : null, e164: phone.value?.e164 ?? null, national10: phone.value?.national10 ?? null } };
}
export function validateAcademyStep(v: Pick<SetupValues, 'owner' | 'academy'>, askName: boolean): SetupErrors {
  const errors: SetupErrors = {};
  if (askName && !v.owner.trim()) errors.name = 'Enter your name.';
  const name = v.academy.trim();
  if (!name) errors.academy = 'Enter your academy name.';
  else if (name.length > ACADEMY_NAME_MAX) errors.academy = `Use up to ${ACADEMY_NAME_MAX} characters for the academy name.`;
  return errors;
}
export function validateFinishStep(v: Pick<SetupValues, 'finish'>): SetupErrors {
  return v.finish ? {} : { finish: 'Choose Add a class or Add students.' };
}
