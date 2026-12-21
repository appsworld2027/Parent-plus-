// ONB-R05 / ONB-S22 (W2): location is asked from the Create account tap, never blocks, keeps a coarse area, records consent only on allow.
import { describe, expect, it } from 'vitest';
import { askLocationOnce, LOCATION_KEY, LOCATION_LINE, locationAnswered, locationConsent, noteSetupFinished, type LocationStore } from '../src/onboarding/location';

const mem = () => { const m = new Map<string, string>(); const s: LocationStore = { getItem: async k => m.get(k) ?? null, setItem: async (k, v) => { m.set(k, v); }, removeItem: async k => { m.delete(k); } }; return { m, s }; };
describe('location line and consent', () => {
  it('uses the exact founder line', () => { expect(LOCATION_LINE).toBe('Allow location to fill in your area automatically. You can type it instead.'); });
  it('allow: stores only a coarse area plus a consent record with a time', async () => {
    noteSetupFinished(false); const { m, s } = mem();
    expect(await locationAnswered(s)).toBe(false);
    expect(await askLocationOnce(s, async () => ({ lat: 12.97, lng: 77.59 }), () => new Date('2026-12-21T10:00:00Z'))).toBe('granted');
    expect(JSON.parse(m.get(LOCATION_KEY)!)).toEqual({ state: 'granted', lat: 12.97, lng: 77.59, consentAt: '2026-12-21T10:00:00.000Z' });
    expect(await locationConsent(s)).toEqual({ granted: true, at: '2026-12-21T10:00:00.000Z' });
    expect(await locationAnswered(s)).toBe(true);
  });
  it('deny / unavailable: no consent recorded, sign-up is not blocked, and it is not asked again', async () => {
    noteSetupFinished(false); const { m, s } = mem(); let asked = 0;
    expect(await askLocationOnce(s, async () => { asked++; return null; })).toBe('denied');
    expect(await locationConsent(s)).toEqual({ granted: false });
    expect(JSON.parse(m.get(LOCATION_KEY)!)).toEqual({ state: 'denied' });
    expect(await askLocationOnce(s, async () => { asked++; return null; })).toBe('already');
    expect(asked).toBe(1); expect(await locationAnswered(s)).toBe(true);
  });
  it('a throwing prompt or a broken store never throws', async () => {
    noteSetupFinished(false);
    const broken: LocationStore = { getItem: async () => { throw new Error('x'); }, setItem: async () => { throw new Error('x'); }, removeItem: async () => {} };
    await expect(askLocationOnce(broken, async () => { throw new Error('denied'); })).resolves.toBe('denied');
    expect(await locationAnswered(broken)).toBe(false);
  });
});
