// FB16 S3 (CP-B1): location only after the user taps to allow it; never blocks setup. Rounded to 2 decimals (about 1 km) for data minimisation.
export type Coarse = { lat: number; lng: number };
const round = (n: number) => Math.round(n * 100) / 100;
export function requestLocation(): Promise<Coarse | null> {
  const geo = (globalThis as { navigator?: { geolocation?: { getCurrentPosition: (ok: (p: { coords: { latitude: number; longitude: number } }) => void, no: () => void, o?: object) => void } } }).navigator?.geolocation;
  if (!geo) return Promise.resolve(null);
  return new Promise(resolve => {
    try { geo.getCurrentPosition(p => resolve({ lat: round(p.coords.latitude), lng: round(p.coords.longitude) }), () => resolve(null), { timeout: 8000, maximumAge: 600000 }); }
    catch { resolve(null); }
  });
}

// FB16 UX onboarding (founder: "the permission popup comes automatically at Create account, and at Sign in where it was not given earlier").
// askLocationOnce is called by the sign-up and sign-in screens; it fires the browser prompt only if no earlier answer is stored, never throws and never blocks:
// denied, unsupported or slow all resolve to null. The coarse result waits on the device until the profile is saved (takePendingLocation).
export type LocationStore = { getItem: (k: string) => Promise<string | null>; setItem: (k: string, v: string) => Promise<void>; removeItem: (k: string) => Promise<void> };
export const LOCATION_KEY = 'pp.location.v1';
export const LOCATION_LINE = 'Allow location to fill in your area automatically. You can type it instead.'; // founder-chosen line (21 Dec 2026), shown before the browser prompt
type Stored = { state: 'granted'; lat: number; lng: number; consentAt?: string } | { state: 'denied' } | { state: 'asked' }; // 'asked' = coordinates already used and wiped; do not ask again
async function read(store: LocationStore): Promise<Stored | null> {
  try { const raw = await store.getItem(LOCATION_KEY); if (!raw) return null; const v = JSON.parse(raw) as Stored; return v && (v.state === 'granted' || v.state === 'denied' || v.state === 'asked') ? v : null; } catch { return null; }
}
// A person who already has an academy has finished set-up: coordinates would have no use on this device. The shell tells us (AuthGate), and an answer that arrives later is stored as "asked" only.
let setupFinished = false;
export function noteSetupFinished(v: boolean): void { setupFinished = v; }
export async function askLocationOnce(store: LocationStore, ask: () => Promise<Coarse | null> = requestLocation, now: () => Date = () => new Date()): Promise<'granted' | 'denied' | 'already'> {
  const before = await read(store);
  if (before?.state === 'granted') return 'already';
  // A denial is remembered for this device so a refused user is not asked at every sign in; the browser's own setting can still change it.
  if (before?.state === 'denied' || before?.state === 'asked') return 'already';
  let got: Coarse | null = null;
  try { got = await ask(); } catch { got = null; }
  try { await store.setItem(LOCATION_KEY, JSON.stringify(got && setupFinished ? { state: 'asked' } : got ? { state: 'granted', lat: got.lat, lng: got.lng, consentAt: now().toISOString() } : { state: 'denied' })); } catch { /* storage unavailable: still never blocks */ }
  return got ? 'granted' : 'denied';
}
export async function takePendingLocation(store: LocationStore): Promise<Coarse | null> {
  const v = await read(store);
  return v?.state === 'granted' ? { lat: v.lat, lng: v.lng } : null;
}
export async function clearPendingLocation(store: LocationStore): Promise<void> { try { await store.removeItem(LOCATION_KEY); } catch { /* ignore */ } }
// Once the profile holds the coarse value, the device copy is wiped but the fact that we asked is kept, so nobody is asked again at every sign in.
export async function markLocationUsed(store: LocationStore): Promise<void> { try { await store.setItem(LOCATION_KEY, JSON.stringify({ state: 'asked' })); } catch { /* ignore */ } }
// A person who already has an academy has no use for coordinates on this device: replace any stored value by the asked marker (an answer arriving later is handled by noteSetupFinished).
export async function wipeForFinishedUser(store: LocationStore): Promise<void> {
  const v = await read(store);
  if (v?.state === 'granted') await markLocationUsed(store);
}
// ONB-R05: the consent record is the stored "granted" answer with its time; a denial or an unavailable fix records no consent. Only a coarse area is kept (2 decimals).
export async function locationConsent(store: LocationStore): Promise<{ granted: boolean; at?: string }> {
  const v = await read(store);
  return v?.state === 'granted' && v.consentAt ? { granted: true, at: v.consentAt } : { granted: false };
}
// ONB-S22: sign-in asks again only when this device never recorded an answer.
export async function locationAnswered(store: LocationStore): Promise<boolean> { return (await read(store)) !== null; }
