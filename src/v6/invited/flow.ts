// The invited coach's path (V6-SCR-10 to 14): which screen comes next, and what the classes screen says. Pure.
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
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** "Mon · Wed · Fri · Ages 5–7". Only what is known: no students means no ages. */
export function classLine(c: AssignedClass): string {
  const days = [...c.days].sort((a, b) => a - b).map(d => DAY[d - 1]);
  const ages = c.ageMin === null || c.ageMax === null ? null : c.ageMin === c.ageMax ? `Age ${c.ageMin}` : `Ages ${c.ageMin}–${c.ageMax}`;
  return [...(days.length ? days : ['No sessions this week']), ...(ages ? [ages] : [])].join(' · ');
}
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export function classSummary(classes: readonly AssignedClass[]): string {
  return `${count(classes.reduce((n, c) => n + c.sessions, 0), 'session', 'sessions')} a week · ${count(classes.length, 'class', 'classes')}`;
}
export type BadInvite = 'expired' | 'used' | 'revoked' | 'wrong' | 'offline';
/** V6 draws no message for these, so they are written in its calm voice. To move into the content library. */
const BAD: Record<BadInvite, string> = {
  expired: 'This invite has expired. Ask the academy to send a new one.',
  used: 'This invite was already used.',
  revoked: 'The academy has withdrawn this invite. Ask them if you were expecting to join.',
  wrong: 'This invite is not for this account, or the link is not complete. Check it or ask the academy for a new one.',
  offline: 'We could not check your invite just now. Your link is safe: try again when you are connected.',
};
export const badInviteText = (why: BadInvite): string => BAD[why];
