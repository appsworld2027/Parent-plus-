// Coach Plus V6 screens. ON by default; EXPO_PUBLIC_COACH_V6 is only a kill switch (anything but empty, on, true or 1 turns V6 off).
// The V4 browser and component tests pin the earlier screens, so they run with it off; V6 has its own (testing/v6, playwright.v6.config.ts).
export function coachV6Enabled(env?: string | null): boolean {
  const e = (env ?? '').trim().toLowerCase();
  return e === '' || e === 'on' || e === 'true' || e === '1';
}
export const coachV6 = (): boolean => coachV6Enabled(process.env.EXPO_PUBLIC_COACH_V6); // Expo inlines this only when read literally
