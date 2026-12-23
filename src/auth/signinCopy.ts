import { validateAuth, MIN_PASSWORD_CHARS, PASSWORD_SHORT, PASSWORD_TOO_LONG, PASSWORDS_DIFFER, type AuthMode } from './rules';
import { shipped } from '../library';
import type { Visit } from './visit';

// Plain, specific sign-in copy (founder review of 16 Dec 2026). One short greeting from the device state, one line of benefit.
export function greeting(mode: AuthMode, visit: Visit, parent: boolean): { title: string; line: string } {
  if (mode === 'signup') return { title: 'Create your account', line: parent ? 'Use your email or Google. Your coach adds you to classes.' : 'Use your email or Google to start.' };
  if (mode === 'recover') return { title: shipped('auth.lets-get-you-back-in'), line: shipped('auth.recover-line') };
  if (mode === 'updatePassword') return { title: shipped('auth.choose-a-new-password'), line: shipped('auth.new-password-line') };
  if (visit === 'returning') return { title: 'Welcome back.', line: 'Sign in to continue.' };
  return { title: 'Welcome to ' + (parent ? 'Parent Plus' : 'Coach Plus'), line: parent ? 'See your child’s classes and updates from the coach.' : '' }; // coach tagline lives in the shared header (ONB-R16)
}

export type FieldErrors = { email?: string; password?: string; confirm?: string };
const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
// Each problem belongs to the field the user must fix (founder: errors sit just below that field).
export function fieldErrors(mode: AuthMode, email: string, password: string, confirm: string, min = MIN_PASSWORD_CHARS): FieldErrors {
  const out: FieldErrors = {};
  if (mode !== 'updatePassword' && !looksLikeEmail(email)) out.email = shipped('auth.enter-valid-email');
  const rest = validateAuth(mode, 'a@b.co', password, confirm, min); // password rules only; the email is judged above
  if (mode !== 'recover' && rest) {
    if (rest === PASSWORDS_DIFFER) out.confirm = rest; else out.password = rest;
  }
  return out;
}
// What a person still has to do, in the order of the form, for the help line when a not-ready button is tapped.
export function missingSteps(mode: AuthMode, email: string, password: string, confirm: string, min = MIN_PASSWORD_CHARS): string[] {
  const steps: string[] = [];
  if (mode !== 'updatePassword' && !looksLikeEmail(email)) steps.push(shipped('auth.step-email'));
  if (mode !== 'recover') {
    if (!password) steps.push(mode === 'login' ? shipped('auth.step-password') : shipped('auth.step-choose-password', { count: min }));
    else if (mode !== 'login' && fieldErrors(mode, 'a@b.co', password, confirm, min).password) steps.push(shipped('auth.step-choose-password-limit', { count: min }));
    if (mode === 'signup' || mode === 'updatePassword') if (password && password !== confirm) steps.push(shipped('auth.step-confirm'));
  }
  return steps;
}
// ONB-R20: a failure that no retry can fix (the session ended or was refused). The screen offers Sign in and never Retry or the word "unauthorized".
export const AUTH_FAILURE_LINE = shipped('reconnect.session-ended');
export const isAuthFailure = (text: string) => /session ended|sign in again|unauthori[sz]ed|jwt|not signed in/i.test(text);
export const isReady = (mode: AuthMode, email: string, password: string, confirm: string) => validateAuth(mode, email, password, confirm) === null;
export const helpLine = (steps: string[]) => steps.length ? shipped('auth.to-continue', { steps: steps.reduce((first, next) => shipped('auth.step-then', { first, next })) }) : '';
export { PASSWORD_SHORT, PASSWORD_TOO_LONG };
