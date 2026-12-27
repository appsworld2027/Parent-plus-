// Today has the facts of the whole week, Menu and Settings do not: they read here what Today worked out, without a request of their own. In memory only, for one coach in one academy.
import type { CoachTypeEntry, CoachTypeId } from '../../curriculum';
import { entryNow } from './useCoachEntry';

const known = new Map<string, CoachTypeId>(), key = (user: string, academy: string) => `${user}|${academy}`;
export const keepGuess = (user: string, academy: string, type: CoachTypeId | null): void => { if (type) known.set(key(user, academy), type); };
export const guessFor = (user: string, academy: string): CoachTypeId | null => known.get(key(user, academy)) ?? null;

const now = new Map<string, CoachTypeId>();
/** The type Today speaks to, for the other screens: they read it at once or keep V6's own words, so no line changes in front of the coach. */
export const keepType = (user: string, academy: string, type: CoachTypeId | null): void => { if (type) now.set(key(user, academy), type); else now.delete(key(user, academy)); };
export const wordsNow = (user: string, academy: string): CoachTypeEntry | null => entryNow(now.get(key(user, academy)) ?? null) ?? null;
