// Today has the facts of the whole week, Menu and Settings do not: they read here what Today worked out, without a request of their own. In memory only, for one coach in one academy.
import type { CoachTypeId } from '../../curriculum';

const known = new Map<string, CoachTypeId>(), key = (user: string, academy: string) => `${user}|${academy}`;
export const keepGuess = (user: string, academy: string, type: CoachTypeId | null): void => { if (type) known.set(key(user, academy), type); };
export const guessFor = (user: string, academy: string): CoachTypeId | null => known.get(key(user, academy)) ?? null;
