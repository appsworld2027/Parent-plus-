// L13 mount 4: toAssetSnapshot maps the owner's get_my_coach_page result to the asset engine's input. Only a published
// snapshot of a shared page with a link renders (fail closed); the draft values are never used. Fictional data only.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { toAssetSnapshot } from '../../src/space/mount/service';

const mine = (over: Record<string, unknown> = {}) => ({
  eligible: true, status: 'shared', token: 'tok123', values: { activity: 'DRAFT activity', about: 'DRAFT', age_group: '', area: '', price_note: '' },
  published: { activity: 'Drawing', about: 'Small friendly batches.', age_group: '6 to 10', area: 'Indiranagar', price_note: '₹1,500 a month', version: 4 }, ...over,
});
describe('toAssetSnapshot', () => {
  it('maps the published snapshot (not the draft) with its version and the page link', () => {
    expect(toAssetSnapshot(mine(), 'Ananya Rao', 'https://coachplus.in')).toEqual({
      status: 'published', version: 4, url: 'https://coachplus.in/c/tok123', coachName: 'Ananya Rao', activity: 'Drawing', area: 'Indiranagar',
      ageGroup: '6 to 10', about: 'Small friendly batches.', timings: [], feeText: '₹1,500 a month',
    });
  });
  it('the page’s readable address, as everywhere else (V6-R-71); one that names a child is closed, so then the long link', () => {
    const at = (slug: string, names?: string[]) => toAssetSnapshot(mine({ published: { ...mine().published, slug } }), 'A', 'https://o', names)!.url;
    expect(at('ananya-drawing')).toBe('https://o/c/ananya-drawing'); expect(at('ananya-drawing', ['Ravi Kumar'])).toBe('https://o/c/ananya-drawing');
    expect(at('ananya-drawing', ['Ananya Iyer'])).toBe('https://o/c/tok123'); expect(at('')).toBe('https://o/c/tok123');
  });
  it('no fee text when the coach left it empty', () => {
    expect(toAssetSnapshot(mine({ published: { activity: 'Drawing', about: 'x', age_group: '', area: '', price_note: '', version: 1 } }), 'A', 'https://o')!.feeText).toBeUndefined();
  });
  it('fails closed: nothing published, page switched off, no link, or an unexpected shape → null', () => {
    expect(toAssetSnapshot(mine({ published: null }), 'A', 'https://o')).toBeNull();
    expect(toAssetSnapshot(mine({ status: 'off' }), 'A', 'https://o')).toBeNull();
    expect(toAssetSnapshot(mine({ token: null }), 'A', 'https://o')).toBeNull();
    expect(toAssetSnapshot(mine({ published: true }), 'A', 'https://o')).toBeNull();
    expect(toAssetSnapshot(null, 'A', 'https://o')).toBeNull();
  });
});
