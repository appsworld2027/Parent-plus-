// The parts the app is fetched in (QA-DEF-1101). The first file holds what every way in needs; then one part for the way in, and the rest behind the person's back or when it is asked for.
// Why these and what they weigh: docs/engineering/architecture/ARCHITECTURE.md, "How the web app is fetched"; scripts/check-first-load.mjs fails when a first download grows past its limit.
import { loadAsync } from 'expo-font';
import { earlierFont } from './fonts';
import { filesOnTheirWay } from './files';
import { part as made } from './part';

export function part<M>(name: string, get: () => Promise<M>) { return made(name, get, filesOnTheirWay); }
const LETTERS_MS = 10_000;
/** Without them the part is still readable, so it does not wait for them for ever. */
const letters = () => Promise.race([(async () => { await loadAsync([earlierFont()]); })(), new Promise<void>(r => { setTimeout(r, LETTERS_MS); })]);
/** Only the app before V6 comes with its letters. No V6 screen asks for them: it would wait for 400 KB (P314, 28 Dec 2026). */
export function withLetters<M>(get: () => Promise<M>) { return async (): Promise<M> => (await Promise.all([get(), letters().catch(() => undefined)]))[0]; }

/** A coach's way in: Welcome, account, sign-in. */
export const COACH = part('coach', () => import('./Coach'));
/** A parent's way in. */
export const PARENT = part('parent', () => import('../parent/ParentStart'));
/** The page behind a coach's link, and the one before V6. */
export const GUEST = part('guest', () => import('../v6/parent/PublicPage'));
export const GUEST_EARLIER = part('guest-earlier', () => import('../coachpage/PublicCoachPage'));
/** Between a coach's sign-in and the app. */
export const INSIDE = part('inside', () => import('../auth/inside'));
/** The app itself, with Today. Its other screens are parts of their own (src/v6/shell/registry.ts). */
export const HOME = part('home', () => import('../v6/shell/V6Shell'));
export const PARENT_HOME = part('parent-home', () => import('../parent/ParentApp'));
/** The app before V6, in its own letters. Without them it is still readable (src/ui/Typography.tsx). */
export const EARLIER = part('earlier', withLetters(() => import('../earlier/EarlierApp')));
/** Every V6 part on one page, only outside production: ?v6parts */
export const SAMPLE = part('sample', () => import('../ui/v6/Sample'));
