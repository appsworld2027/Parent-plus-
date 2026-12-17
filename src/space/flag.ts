// Feature flag personalisedSpace (ARCHITECTURE.md section 4). V4+ is ON by default for every coach and parent (founder directive,
// 16 Dec). The env EXPO_PUBLIC_PERSONALISED_SPACE is only a KILL SWITCH that brings V4 behaviour back:
//   unset / empty        → on
//   on | true | 1        → on  (case and surrounding spaces ignored)
//   off                  → off
//   anything else        → off (fail closed: a mistyped kill switch still kills)
// There is no per-coach opt-in: coach_persona.prefs.space is ignored (kept in the type so existing callers compile).
export type SpaceFlagInput = { env?: string | null; prefs?: { space?: unknown } | null };

export function personalisedSpaceEnabled({ env }: SpaceFlagInput): boolean {
  const e = (env ?? '').trim().toLowerCase();
  if (e === '') return true;
  return e === 'on' || e === 'true' || e === '1';
}

// Expo inlines EXPO_PUBLIC_* only when read literally.
export const spaceEnv = (): string | undefined => process.env.EXPO_PUBLIC_PERSONALISED_SPACE;
