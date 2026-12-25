// What a lane gives the shell. Each lane exports one `lane` from src/v6/<lane>/index.ts; nothing else is needed to appear in the app.
import type React from 'react';
import type { PageRef } from '../../coachpage/pageV2';
import type { CoachLook } from '../../library';
import type { Params } from './nav';
import type { RouteName } from './routes';

export type V6Screen = React.ComponentType<{ params: Params }>;
/** Who the coach is, as far as the look needs it (V6-R-34). `subjects`: codes in the order chosen, the first one leads (V6-R-09). gender: 'F', 'M' or ''. specialisation: an id from SPECIALISATIONS in src/library, when known. */
export type CoachIdentity = { name: string; called?: string; subjects: readonly string[]; gender: string; specialisation?: string };
export type LookStore = {
  /** The signed-in coach's identity and saved choices. A failure keeps the standard look; it never blocks a screen. */
  load(userId: string): Promise<{ coach: CoachIdentity; saved: CoachLook }>;
  save(userId: string, look: CoachLook): Promise<void>;
};
export type LaneModule = {
  /** Screens that are ready. A route left out keeps showing the earlier screen. */
  screens: Partial<Record<RouteName, V6Screen>>;
  /** Asked once when the workspace opens, in lane order: a route here is opened instead of Today (an unfinished step, an invitation). null: nothing to do. */
  start?: (who: { userId: string; academyId: string | null; role: string }) => Promise<RouteName | null>;
  /** Lane "look" only. */
  lookStore?: LookStore;
  /** Lane "parent" only: the page behind /c/<ref>, opened without an account (V6-R-32). */
  publicPage?: React.ComponentType<{ pageRef: PageRef }>;
};
