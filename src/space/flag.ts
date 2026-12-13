// Feature flag personalisedSpace (ARCHITECTURE.md section 4). Source order: env EXPO_PUBLIC_PERSONALISED_SPACE (on/off)
// → per-coach coach_persona.prefs.space → off. Anything unexpected is off (fail closed), so V4 stays unchanged.
export type SpaceFlagInput = { env?: string | null; prefs?: { space?: unknown } | null };

export function personalisedSpaceEnabled({ env, prefs }: SpaceFlagInput): boolean {
  const e = (env ?? '').trim().toLowerCase();
  if (e === 'on') return true;
  if (e === 'off') return false;
  return prefs?.space === true;
}

// Expo inlines EXPO_PUBLIC_* only when read literally.
export const spaceEnv = (): string | undefined => process.env.EXPO_PUBLIC_PERSONALISED_SPACE;
