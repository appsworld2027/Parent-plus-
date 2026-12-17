// FB16 UX onboarding: "Add students" at the end of set-up should land on the student-list scan, not just Home.
// The wizard leaves a one-shot note on this device naming the new academy; the app shell reads it once and opens the scan. Pure helpers over a store.
export type HandoffStore = { getItem: (k: string) => Promise<string | null>; setItem: (k: string, v: string) => Promise<void>; removeItem: (k: string) => Promise<void> };
export const START_SCAN_KEY = 'pp.setup.start-scan.v1';
export async function setStartScan(store: HandoffStore, academyId: string): Promise<void> {
  try { await store.setItem(START_SCAN_KEY, academyId); } catch { /* the Home card still offers the scan */ }
}
// True once, only for the academy the note names; always forgets the note so a later sign-in never reopens the scan.
export async function takeStartScan(store: HandoffStore, academyId: string): Promise<boolean> {
  try {
    const v = await store.getItem(START_SCAN_KEY);
    if (v === null) return false;
    await store.removeItem(START_SCAN_KEY).catch(() => undefined);
    return v === academyId;
  } catch { return false; }
}
