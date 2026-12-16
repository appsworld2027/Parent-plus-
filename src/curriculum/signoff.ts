// G+5 release gate (G4-VERDICT C-3; founder rule B5, 15 Dec 2026): a physical pack flagged `review.reviewRequired` is unusable for
// real families unless a qualified coach's sign-off (name + date) is recorded here. Fail closed: a missing, blank or malformed
// record, or an unreadable review on a physical pack, holds the pack. Sign-off is a LAUNCH blocker only: while
// REAL_FAMILIES_ENABLED is false (every build, preview and test with fictional data) nothing is held and behaviour is unchanged.
// Pure; no IO, clock or randomness. English keys below are for the strings owner (src/identity/strings.ts); the English text is
// the fallback until then.
import type { AnyPack, AnyPackCode } from './packs/manifests';

export type CoachSignOff = { name: string; date: string };
export type SignOffs = Partial<Record<AnyPackCode, CoachSignOff>>;
export type ReleaseOptions = { realFamilies?: boolean; signoffs?: SignOffs };
export type ReleaseState =
  | { usable: true; state: 'open' }
  | { usable: false; state: 'awaiting-sign-off'; titleKey: 'pack.awaitingSignOff.title'; bodyKey: 'pack.awaitingSignOff.body'; title: string; body: string };

// Founder-controlled launch switch. Flip to true only at launch, after sign-offs are recorded in COACH_SIGNOFFS.
export const REAL_FAMILIES_ENABLED = false;
// Recorded qualified-coach sign-offs, by pack code. Empty until a real qualified coach reviews a pack (never invented).
export const COACH_SIGNOFFS: Readonly<SignOffs> = Object.freeze({});

const OPEN: ReleaseState = { usable: true, state: 'open' };
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
export function validSignOff(v: unknown): v is CoachSignOff {
  if (!v || typeof v !== 'object') return false;
  const { name, date } = v as Record<string, unknown>;
  if (typeof name !== 'string' || name.trim().length < 2 || typeof date !== 'string') return false;
  const m = ISO.exec(date);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

export function packReleaseState(pack: Pick<AnyPack, 'code' | 'physical'> & { review?: { reviewRequired?: boolean } }, opts: ReleaseOptions = {}): ReleaseState {
  if (!(opts.realFamilies ?? REAL_FAMILIES_ENABLED)) return OPEN;
  if (!pack || pack.physical !== true) return OPEN;
  const review = pack.review as { reviewRequired?: boolean } | undefined;
  const required = !review || typeof review !== 'object' ? true : review.reviewRequired === true;
  if (!required) return OPEN;
  const record = (opts.signoffs ?? COACH_SIGNOFFS)[pack.code];
  if (validSignOff(record)) return OPEN;
  const subject = String(pack.code).replace(/_/g, ' ');
  return {
    usable: false, state: 'awaiting-sign-off', titleKey: 'pack.awaitingSignOff.title', bodyKey: 'pack.awaitingSignOff.body',
    title: 'Waiting for a qualified coach to review this subject',
    body: `Plans for ${subject} stay switched off until a qualified coach has reviewed them. Other subjects work as usual.`,
  };
}
