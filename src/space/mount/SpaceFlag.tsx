// L13 mount lane: the one personalisedSpace flag shared by every V4+ mount (Settings, studios, Today). V4+ is on by default for
// every signed-in coach and parent; the env EXPO_PUBLIC_PERSONALISED_SPACE is only a kill switch (src/space/flag.ts). There is no
// per-coach opt-in, so nothing is read from the database and the flag is never "still loading".
import React, { createContext, useContext } from 'react';
import type { PersonaReadClient } from '../../persona';
import { personalisedSpaceEnabled, spaceEnv } from '../flag';

export type SpaceFlagState = { enabled: boolean; ready: boolean };
const Ctx = createContext<SpaceFlagState | null>(null);

// client and userId are kept so the existing mount call sites compile; the flag no longer depends on them.
export function SpaceFlagProvider({ children }: { client?: PersonaReadClient | null; userId?: string | null; children?: React.ReactNode }) {
  const value: SpaceFlagState = { enabled: personalisedSpaceEnabled({ env: spaceEnv() }), ready: true };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// Without a provider (tests, isolated screens) the same default applies: on unless the kill switch is set.
export const useSpaceFlag = (): SpaceFlagState => useContext(Ctx) ?? { enabled: personalisedSpaceEnabled({ env: spaceEnv() }), ready: true };
