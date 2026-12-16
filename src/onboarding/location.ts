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
