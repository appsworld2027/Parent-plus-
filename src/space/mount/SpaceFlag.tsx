// L13 mount lane: the one personalisedSpace flag read per signed-in coach, shared by every V4+ mount (Settings, studios,
// Today). Source order is src/space/flag.ts: env on/off first, then coach_persona.prefs.space, else off.
// Fail closed: no client, no coach, a read error, a thrown client or a still-loading read → off, so V4 is unchanged.
// env 'off' and env 'on' never read the database.
import React, { createContext, useContext, useEffect, useState } from 'react';
import { loadPersona, type PersonaReadClient } from '../../persona';
import { personalisedSpaceEnabled, spaceEnv } from '../flag';

export type SpaceFlagState = { enabled: boolean; ready: boolean };
const OFF: SpaceFlagState = { enabled: false, ready: true };
const Ctx = createContext<SpaceFlagState>(OFF);

export function SpaceFlagProvider({ client, userId, children }: { client: PersonaReadClient | null | undefined; userId: string | null | undefined; children?: React.ReactNode }) {
  const env = (spaceEnv() ?? '').trim().toLowerCase();
  const fixed = env === 'on' || env === 'off' || !client || !userId;
  const [state, setState] = useState<{ user: string; value: SpaceFlagState } | null>(null);
  useEffect(() => {
    if (fixed) return;
    let live = true;
    loadPersona(client!, userId!)
      .then(r => r.error ? OFF : { enabled: personalisedSpaceEnabled({ env, prefs: r.prefs }), ready: true }, () => OFF)
      .then(value => { if (live) setState({ user: userId!, value }); });
    return () => { live = false; };
  }, [client, userId, env, fixed]);
  const value: SpaceFlagState = fixed
    ? { enabled: env === 'on', ready: true }
    : state && state.user === userId ? state.value : { enabled: false, ready: false };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSpaceFlag = (): SpaceFlagState => useContext(Ctx);
