// FB16 UX onboarding: who is setting up. Maps onto existing data: every user owns a space (academy row); "teacher" is a home tutor (HT),
// "owner" an academy owner (AO), "both" an AO who also teaches. All three create the same academy row; only limits and later cards differ.
export type RoleKind = 'teacher' | 'owner' | 'both';
// FB19 C02: one "I am" label above short chips. The teacher radio keeps "I am a teacher" in its accessible name (a locked acceptance spec clicks it by that name) and still contains the visible text.
export const ROLE_OPTIONS: { kind: RoleKind; label: string; accessibleName: string; hint: string }[] = [
  { kind: 'teacher', label: 'Teacher / Coach', accessibleName: 'I am a teacher (Teacher / Coach)', hint: 'I teach students myself.' },
  { kind: 'owner', label: 'Academy Owner', accessibleName: 'Academy Owner', hint: 'I run an academy with other coaches.' },
  { kind: 'both', label: 'Both', accessibleName: 'Both', hint: 'I run an academy and teach too.' },
];
// FB19 C07: the step 2 heading follows the role chosen on step 1 (a resumed session defaults to teacher).
export function academyStepTitle(role: RoleKind | ''): string { return role === 'owner' || role === 'both' ? 'You are almost there!' : 'Your classes are almost set'; }
// FB19 C06: the "Other" subject. The stored code is the plain word "other" (the database only keeps [a-z_] codes, so no migration); the typed text stays in the wizard and names the first class.
export const OTHER_SUBJECT = 'other';
export const OTHER_SUBJECT_MAX = 40;
export const TEACHER_EXPERTISE_MAX = 3;
export const OWNER_EXPERTISE_MAX = 10; // matches the S4b invite limit and the database cap (20)
export const EXPERTISE_MIN = 1;
export function isRoleKind(v: unknown): v is RoleKind { return v === 'teacher' || v === 'owner' || v === 'both'; }
export function expertiseMax(role: RoleKind | ''): number { return role === 'owner' || role === 'both' ? OWNER_EXPERTISE_MAX : TEACHER_EXPERTISE_MAX; }
export function expertiseError(count: number, role: RoleKind | ''): string | null {
  if (count < EXPERTISE_MIN) return 'Choose at least 1 subject.';
  const max = expertiseMax(role);
  return count > max ? `Choose up to ${max} subjects.` : null;
}
// Toggle respecting the cap: at the cap an unselected chip is refused (caller shows the inline message), a selected one can always be removed.
export function toggleExpertise(current: string[], code: string, role: RoleKind | ''): { next: string[]; refused: boolean } {
  if (current.includes(code)) return { next: current.filter(c => c !== code), refused: false };
  if (current.length >= expertiseMax(role)) return { next: current, refused: true };
  return { next: [...current, code], refused: false };
}
// When the role changes to a smaller cap, keep the first picks.
export function clampExpertise(current: string[], role: RoleKind | ''): string[] { return current.slice(0, expertiseMax(role)); }
