// The parts the app is fetched in (QA-DEF-1101). The first file holds what every way in needs; then one part for the way in, and the rest behind the person's back or when it is asked for.
// Why these and what they weigh: docs/engineering/architecture/ARCHITECTURE.md, "How the web app is fetched"; scripts/check-first-load.mjs fails when a first download grows past its limit.
import { loadAsync } from 'expo-font';
import { earlierFont } from './fonts';
import { filesOnTheirWay } from './files';
import { part as made } from './part';

export function part<M>(name: string, get: () => Promise<M>) { return made(name, get, filesOnTheirWay); }
/** The letters of the app before V6 (400 KB): asked for when one of its screens is opened, never ahead and never by a V6 screen, and nothing waits for them (P314, 28 Dec 2026). A list: a bare object makes expo-font take the name for an address (QA-DEF-15043). */
export const earlierLetters = (): Promise<void> => (async () => { await loadAsync([earlierFont()]); })().catch(() => undefined);

/** A coach's way in: Welcome, account, sign-in. */
export const COACH = part('coach', () => import('./Coach'));
/** A parent's way in. */
export const PARENT = part('parent', () => import('../parent/ParentStart'));
/** The page behind a coach's link, and the one before V6. */
export const GUEST = part('guest', () => import('../v6/parent/PublicPage'));
export const GUEST_EARLIER = part('guest-earlier', () => import('../coachpage/PublicCoachPage'));
/** Between a coach's sign-in and the app: for every coach, and for those who set up, were invited or assist. */
export const INSIDE = part('inside', () => import('../auth/inside'));
export const SET_UP = part('set-up', () => import('../auth/setUp'));
/** The app itself, with Today. Its other screens are parts of their own (src/v6/shell/registry.ts). */
export const HOME = part('home', () => import('../v6/shell/V6Shell'));
export const PARENT_HOME = part('parent-home', () => import('../parent/ParentApp'));
/** The app before V6. Its letters come after it (earlierLetters); without them it is still readable (src/ui/Typography.tsx). */
export const EARLIER = part('earlier', () => import('../earlier/EarlierApp'));
/** Every V6 part on one page, only outside production: ?v6parts */
export const SAMPLE = part('sample', () => import('../ui/v6/Sample'));
