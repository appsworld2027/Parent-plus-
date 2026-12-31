// Every way the gate can say no, in plain words. The server's own codes keep the words of the Voice lab.
import { LAB_ERRORS } from '../../supabase/functions/_shared/voice-lab/contract.ts';

export const WORDS = {
  WRONG_PASSWORD: 'That e-mail and password do not match.',
  TOO_MANY_TRIES: 'Too many tries. Wait a minute.',
  SIGN_IN_DOWN: 'Signing in does not work just now. Try again.',
  NOT_SIGNED_OUT: 'The sign-in could not be removed: it is still on this phone. Sign out again.',
  NO_TAP: 'Nothing was sent. Press “Send this piece” for each sending.',
  NO_PIECE: 'This piece could not be read from the recording. Nothing was sent.',
  NOT_THERE_YET: 'Our server cannot write class summaries: this part is not there yet.',
  NAMES_NOT_HIDDEN: 'A name was not hidden, so nothing was sent.',
  UNAVAILABLE: 'Our own check could not be made. Nothing was sent on.',
} as const;
export type GateCode = keyof typeof LAB_ERRORS | keyof typeof WORDS;
export function say(code: string): string {
  if (Object.hasOwn(WORDS, code)) return WORDS[code as keyof typeof WORDS];
  return Object.hasOwn(LAB_ERRORS, code) ? LAB_ERRORS[code as keyof typeof LAB_ERRORS].say : 'This did not work. Try again.';
}
