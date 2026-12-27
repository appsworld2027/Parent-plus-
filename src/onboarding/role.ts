// FB16 UX onboarding: who is setting up. Maps onto existing data: every user owns a space (academy row); "teacher" is a home tutor (HT),
// "owner" an academy owner (AO), "both" an AO who also teaches. All three create the same academy row; only limits and later cards differ.
import { shipped, type Words } from '../library';
import { OTHER_SUBJECT_MAX_CHARS, SUBJECT_LIMIT } from './academyNaming';
export type RoleKind = 'teacher' | 'owner' | 'both';
// ONB A4: the label is "Your role" and the three options are Teacher, Academy Owner, Both. The Teacher segment keeps "I am a teacher" as its accessible name
// (a locked acceptance spec clicks the radio by that name); the visible text stays "Teacher".
export const ROLE_LABEL = 'Your role';
export const ROLE_OPTIONS: { kind: RoleKind; label: string; accessibleName: string; hint: string }[] = [
  { kind: 'teacher', label: 'Teacher', accessibleName: 'I am a teacher', hint: 'I teach students myself.' },
  { kind: 'owner', label: 'Academy Owner', accessibleName: 'Academy Owner', hint: 'I run an academy with other coaches.' },
  { kind: 'both', label: 'Both', accessibleName: 'Both', hint: 'I run an academy and teach too.' },
];
// ONB A8: step 2 has one heading for every role (it replaces the FB19 role-dependent titles).
export const ACADEMY_STEP_TITLE = 'Name your academy';
export function academyStepTitle(_role?: RoleKind | ''): string { return ACADEMY_STEP_TITLE; }
// FB19 C06: the "Other" subject. The stored code is the plain word "other" (the database only keeps [a-z_] codes, so no migration); the typed text stays in the wizard and names the first class.
export const OTHER_SUBJECT = 'other';
export const OTHER_SUBJECT_MAX = OTHER_SUBJECT_MAX_CHARS; // 30, one place (academyNaming.ts)
// ONB A3: the limit is one constant for every role.
export const TEACHER_EXPERTISE_MAX = SUBJECT_LIMIT;
export const OWNER_EXPERTISE_MAX = SUBJECT_LIMIT;
export const EXPERTISE_MIN = 1;
export function isRoleKind(v: unknown): v is RoleKind { return v === 'teacher' || v === 'owner' || v === 'both'; }
export function expertiseMax(role: RoleKind | ''): number { return role === 'owner' || role === 'both' ? OWNER_EXPERTISE_MAX : TEACHER_EXPERTISE_MAX; } // both constants are SUBJECT_LIMIT
export function expertiseError(count: number, role: RoleKind | '', t: Words = shipped): string | null {
  if (count < EXPERTISE_MIN) return t('b_profile.choose-a-subject');
  const max = expertiseMax(role);
  return count > max ? t('b_profile.choose-fewer-subjects', { limit: max }) : null;
}
// Toggle respecting the cap: at the cap an unselected chip is refused (caller shows the inline message), a selected one can always be removed.
export function toggleExpertise(current: string[], code: string, role: RoleKind | ''): { next: string[]; refused: boolean } {
  if (current.includes(code)) return { next: current.filter(c => c !== code), refused: false };
  if (current.length >= expertiseMax(role)) return { next: current, refused: true };
  return { next: [...current, code], refused: false };
}
// When the role changes to a smaller cap, keep the first picks.
export function clampExpertise(current: string[], role: RoleKind | ''): string[] { return current.slice(0, expertiseMax(role)); }
