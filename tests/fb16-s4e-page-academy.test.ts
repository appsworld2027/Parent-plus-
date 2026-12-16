import { describe, expect, it } from 'vitest';
import { academyNameForPage, checkVenue, pageAcademyService, readPageAcademy, turnoffStateAt } from '../src/spaces/pageAcademy';

describe('FB16-S4e client rules', () => {
  it('the turn-off request lapses at exactly 24 hours and nothing else changes', () => {
    const t = '2026-12-16T10:00:00Z';
    expect(turnoffStateAt('open', t, new Date('2026-12-17T09:59:59Z'))).toBe('open'); expect(turnoffStateAt('open', t, new Date('2026-12-17T10:00:00Z'))).toBe('lapsed');
    expect(turnoffStateAt('declined', t, new Date('2027-01-01T00:00:00Z'))).toBe('declined');
  });
  it('the academy name shows only for an active link with the owner switch on and no lapsed or accepted turn-off', () => {
    const base = { name: 'Fictional Sunrise Academy', linkActive: true, showOnPage: true, requests: [] as { status: 'open' | 'accepted' | 'declined' | 'lapsed'; requestedAt: string }[] };
    const at = new Date('2026-12-17T10:01:00Z');
    expect(academyNameForPage(base, at)).toBe('Fictional Sunrise Academy');
    expect(academyNameForPage({ ...base, showOnPage: false }, at)).toBeNull(); expect(academyNameForPage({ ...base, linkActive: false }, at)).toBeNull();
    expect(academyNameForPage({ ...base, requests: [{ status: 'open', requestedAt: '2026-12-16T10:00:00Z' }] }, at)).toBeNull();
    expect(academyNameForPage({ ...base, requests: [{ status: 'open', requestedAt: '2026-12-16T10:00:00Z' }] }, new Date('2026-12-17T09:59:00Z'))).toBe('Fictional Sunrise Academy');
    expect(academyNameForPage({ ...base, requests: [{ status: 'declined', requestedAt: '2026-12-01T10:00:00Z' }] }, at)).toBe('Fictional Sunrise Academy');
  });
  it('reads the page key defensively and checks venue lengths', () => {
    expect(readPageAcademy({ academy: 'A' })).toBe('A'); expect(readPageAcademy({ academy: 5 })).toBeNull(); expect(readPageAcademy(null)).toBeNull(); expect(readPageAcademy({})).toBeNull();
    expect(checkVenue({ society: 'Fictional Society', wing: 'B', flat: '4B' })).toBeNull(); expect(checkVenue({ society: 'x'.repeat(101) })).not.toBeNull(); expect(checkVenue({ flat: ' ' })).not.toBeNull(); expect(checkVenue({ flat: 'x'.repeat(41) })).not.toBeNull();
  });
  it('service calls fail closed; a failed settle returns 0', async () => {
    expect(await pageAcademyService.requestTurnoff(null, 'l')).toMatchObject({ ok: false });
    expect(await pageAcademyService.decideTurnoff({ rpc: async () => ({ data: 'accepted', error: null }) }, 'r', true)).toEqual({ ok: true, value: 'accepted' });
    expect(await pageAcademyService.decideTurnoff({ rpc: async () => ({ data: null, error: { m: 1 } }) }, 'r', true)).toMatchObject({ ok: false });
    expect(await pageAcademyService.setShow({ rpc: async () => { throw new Error('x'); } }, 'l', true)).toMatchObject({ ok: false });
    expect(await pageAcademyService.settle({ rpc: async () => ({ data: -1, error: null }) }, 'a')).toBe(0); expect(await pageAcademyService.settle({ rpc: async () => ({ data: 2, error: null }) }, 'a')).toBe(2);
  });
});
