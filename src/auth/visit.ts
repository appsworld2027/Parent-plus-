import { Platform } from 'react-native';
import { deviceStorage } from '../deviceStorage';

// "Welcome" vs "Welcome back" comes from this device, never from a guess: the flag is set only after a real sign-in or sign-up on this device.
// Web uses localStorage (deviceStorage there is per tab); native uses the secure store. No personal data is stored.
export const VISIT_KEY = 'parentplus.visited.v1';
export type Visit = 'first' | 'returning';
const web = () => (Platform.OS === 'web' ? globalThis.localStorage : undefined);
export async function readVisit(): Promise<Visit> {
  try {
    const value = web() ? web()!.getItem(VISIT_KEY) : await deviceStorage.getItem(VISIT_KEY);
    return value === '1' ? 'returning' : 'first';
  } catch { return 'first'; }
}
export async function markVisited(): Promise<void> {
  try { if (web()) web()!.setItem(VISIT_KEY, '1'); else await deviceStorage.setItem(VISIT_KEY, '1'); } catch { /* the greeting just stays "Welcome" */ }
}
