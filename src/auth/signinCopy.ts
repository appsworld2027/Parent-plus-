import { validateAuth, MIN_PASSWORD_CHARS, PASSWORD_SHORT, PASSWORD_TOO_LONG, type AuthMode } from './rules';
import type { Visit } from './visit';

// Plain, specific sign-in copy (founder review of 16 Dec 2026). One short greeting from the device state, one line of benefit.
export function greeting(mode: AuthMode, visit: Visit, parent: boolean): { title: string; line: string } {
  if (mode === 'signup') return { title: 'Create your account', line: parent ? 'Use your email or Google. Your coach adds you to classes.' : 'Use your email or Google to start.' };
  if (mode === 'recover') return { title: 'Let’s get you back in.', line: 'We will email you a link to choose a new password.' };
  if (mode === 'updatePassword') return { title: 'Choose a new password.', line: 'Enter your new password twice to finish resetting it.' };
  if (visit === 'returning') return { title: 'Welcome back.', line: 'Sign in to continue.' };
  return { title: 'Welcome to ' + (parent ? 'Parent Plus' : 'Coach Plus'), line: parent ? 'See your child’s classes and updates from the coach.' : '' }; // coach tagline lives in the shared header (ONB-R16)
}

export type FieldErrors = { email?: string; password?: string; confirm?: string };
const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
// Each problem belongs to the field the user must fix (founder: errors sit just below that field).
export function fieldErrors(mode: AuthMode, email: string, password: string, confirm: string, min = MIN_PASSWORD_CHARS): FieldErrors {
  const out: FieldErrors = {};
  if (mode !== 'updatePassword' && !looksLikeEmail(email)) out.email = 'Enter a valid email address.';
  const rest = validateAuth(mode, 'a@b.co', password, confirm, min); // password rules only; the email is judged above
  if (mode !== 'recover' && rest) {
    if (rest === 'The passwords do not match.') out.confirm = rest; else out.password = rest;
  }
  return out;
}
// What a person still has to do, in the order of the form, for the help line when a not-ready button is tapped.
export function missingSteps(mode: AuthMode, email: string, password: string, confirm: string, min = MIN_PASSWORD_CHARS): string[] {
  const steps: string[] = [];
  if (mode !== 'updatePassword' && !looksLikeEmail(email)) steps.push('enter a valid email address');
  if (mode !== 'recover') {
    if (!password) steps.push(mode === 'login' ? 'enter your password' : `choose a password of at least ${min} characters`);
    else if (mode !== 'login' && fieldErrors(mode, 'a@b.co', password, confirm, min).password) steps.push(`choose a password of at least ${min} characters, up to 72 bytes`);
    if (mode === 'signup' || mode === 'updatePassword') if (password && password !== confirm) steps.push('type the same password again to confirm it');
  }
  return steps;
}
// ONB-R20: a failure that no retry can fix (the session ended or was refused). The screen offers Sign in and never Retry or the word "unauthorized".
export const AUTH_FAILURE_LINE = 'Your session ended. Please sign in again.';
export const isAuthFailure = (text: string) => /session ended|sign in again|unauthori[sz]ed|jwt|not signed in/i.test(text);
export const isReady = (mode: AuthMode, email: string, password: string, confirm: string) => validateAuth(mode, email, password, confirm) === null;
export const helpLine = (steps: string[]) => steps.length ? `To continue, ${steps.join(', then ')}.` : '';
export { PASSWORD_SHORT, PASSWORD_TOO_LONG };
