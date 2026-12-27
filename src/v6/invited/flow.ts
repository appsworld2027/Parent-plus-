// The invited coach's path (V6-SCR-10 to 14): which screen comes next, and what the classes screen says. Pure.
import type { AppTextKey } from '../../library';
/** OD-5: a text-message code costs money, so the private link plus the coach's own sign-in proves who they are. V6-SCR-11 is built and kept out of the path. */
export const VERIFY_BY_CODE: boolean = false;

/** Development builds only: lets the comparison test open V6-SCR-11. Production ignores it. */
export const verifyByCode = (): boolean => VERIFY_BY_CODE || (typeof __DEV__ !== 'undefined' && __DEV__ && (globalThis as { __PP_VERIFY_PREVIEW?: boolean }).__PP_VERIFY_PREVIEW === true);

export type Screen = 'invite' | 'verify' | 'role' | 'profile' | 'classes' | 'done';
export type SavedStep = 'verify' | 'role' | 'profile' | 'classes' | 'done';
const order = (verify: boolean): Screen[] => verify ? ['invite', 'verify', 'role', 'profile', 'classes', 'done'] : ['invite', 'role', 'profile', 'classes', 'done'];
export const screenFor = (step: SavedStep, verify = verifyByCode()): Screen => step === 'verify' && !verify ? 'role' : step;
export function goNext(at: Screen, verify = verifyByCode()): Screen { const o = order(verify); return o[Math.min(o.indexOf(at) + 1, o.length - 1)]; }
export function goBack(at: Screen, verify = verifyByCode()): Screen { const o = order(verify); return o[Math.max(o.indexOf(at) - 1, 0)]; }

export type AssignedClass = { name: string; days: number[]; sessions: number; ageMin: number | null; ageMax: number | null };
/** The content library's `text`, so no words live here. */
export type Words = (key: AppTextKey, vars?: Record<string, string | number>) => string;
const DAY = ['a_assigned.mon', 'a_assigned.tue', 'a_assigned.wed', 'a_assigned.thu', 'a_assigned.fri', 'a_assigned.sat', 'a_assigned.sun'] as const;
/** "Mon · Wed · Fri · Ages 5–7". Only what is known: no students means no ages. */
export function classLine(c: AssignedClass, t: Words): string {
  const days = [...c.days].sort((a, b) => a - b).map(d => t(DAY[d - 1]));
  const ages = c.ageMin === null || c.ageMax === null ? null : c.ageMin === c.ageMax ? t('a_assigned.age', { ages: c.ageMin }) : t('a_assigned.ages', { ages: `${c.ageMin}–${c.ageMax}` });
  return [...(days.length ? days : [t('a_assigned.no-sessions')]), ...(ages ? [ages] : [])].join(' · ');
}
export function classSummary(classes: readonly AssignedClass[], t: Words): string {
  const sessions = classes.reduce((n, c) => n + c.sessions, 0);
  return [sessions === 1 ? t('a_assigned.one-session-a-week') : t('a_assigned.sessions-a-week', { sessions }), classes.length === 1 ? t('a_assigned.one-class') : t('a_assigned.classes', { classes: classes.length })].join(' · ');
}
export type BadInvite = 'expired' | 'used' | 'revoked' | 'wrong' | 'offline';
/** V6 draws no message for these, so they are written in its calm voice, in the content library. */
export const badInviteText = (why: BadInvite, t: Words): string => t(`a_invite.${why}`);
