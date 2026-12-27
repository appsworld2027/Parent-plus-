// C1 (P316): Safari lets a page copy, open the share sheet or open a tab only in the tap itself, never after waiting for the network. Here that rule is strict: once the tap is over, each of them is refused. Fictional data only.
import { beforeEach, describe, expect, it, vi } from 'vitest';
const io = vi.hoisted(() => ({ guest: vi.fn(), draw: vi.fn(), names: vi.fn(async () => [] as string[]), save: vi.fn(() => true) }));
vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('react-native', () => ({ Platform: { OS: 'web' }, Share: { share: vi.fn() }, Linking: { openURL: vi.fn() } }));
vi.mock('../src/creative/ui', () => ({ brochureFile: vi.fn(), pictureName: (k: string) => k, saveFile: io.save }));
vi.mock('../src/v6/identity/art', () => ({ drawPicture: io.draw }));
vi.mock('../src/coachpage/service', () => ({ PublishRefused: class extends Error {}, loadChildNames: io.names, loadPublicPageV2: io.guest }));
import { shipped } from '../src/library';
import { handOver } from '../src/v6/identity/actions';
import { openPageIn } from '../src/v6/identity/channels';
import { giveLink } from '../src/v6/identity/give';

const url = 'https://app.example.test/c/ananya-drawing', page = { url, origin: 'https://app.example.test', names: [] };
let inTap = false, did: string[], tab: { opener: unknown; location: { href: string }; close: () => void };
const only = <A extends unknown[]>(name: string, then: (...a: A) => unknown) => (...a: A) => { if (!inTap) throw Object.assign(new Error('not in the tap'), { name: 'NotAllowedError' }); did.push(name); return then(...a); };
/** One tap: everything called before the first wait is in it. */
const tap = <T,>(work: () => Promise<T>): Promise<T> => { inTap = true; try { return work(); } finally { inTap = false; } };
const phone = (o: { clipboard?: boolean; blocked?: boolean; sheet?: boolean } = {}) => {
  did = []; tab = { opener: 1, location: { href: '' }, close: () => { did.push('close'); } };
  vi.stubGlobal('document', {}); vi.stubGlobal('File', class { constructor(public b: unknown[], public name: string) {} }); vi.stubGlobal('open', () => { if (!inTap || o.blocked) return null; did.push('open'); return tab; });
  vi.stubGlobal('navigator', { ...(o.sheet !== false && { share: async (d: any) => only(d.files ? 'share file' : 'share', () => undefined)(), canShare: () => true }), ...(o.clipboard !== false && { clipboard: { writeText: async (t: string) => only(`copy ${t}`, () => undefined)() } }) });
};
const later = <T,>(v: T) => new Promise<T>(r => setTimeout(() => r(v), 5));
beforeEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); io.guest.mockImplementation(() => later({ activity: 'Drawing' })); });

describe('the link', () => {
  it('is copied in the tap; the page is read meanwhile', async () => { phone(); expect(await tap(() => giveLink(url, 'Classes'))).toBe('copied'); expect(did).toEqual([`copy ${url}`]); expect(io.guest).toHaveBeenCalledTimes(1); });
  it('a closed page: not called copied', async () => { phone(); io.guest.mockImplementation(() => later(null)); expect(await tap(() => giveLink(url, 'Classes'))).toBe('closed'); });
  it('without a clipboard the sheet opens in the tap', async () => { phone({ clipboard: false }); expect(await tap(() => giveLink(url, 'Classes'))).toBe('shared'); expect(did).toEqual(['share']); });
  it('neither: says that it could not', async () => { phone({ clipboard: false, sheet: false }); expect(await tap(() => giveLink(url, 'Classes'))).toBe('failed'); });
});
describe('WhatsApp and Facebook', () => {
  it('the tab opens in the tap and gets the link afterwards; Facebook’s sentence is copied in the tap', async () => {
    phone(); expect(await tap(() => openPageIn('whatsapp', page, shipped, () => later(false)))).toBe('opened'); expect(tab.location.href).toMatch(/^https:\/\/wa\.me/); expect(did).toEqual(['open']);
    phone(); expect(await tap(() => openPageIn('facebook', page, shipped, () => later(false)))).toBe('opened-copied'); expect(did.sort()).toEqual([`copy ${shipped('pubshare.facebook-text')}`, 'open'].sort());
  });
  it.each(['whatsapp', 'facebook'] as const)('%s: the tab is blocked: the sheet opens in the same tap; a page that is closed is said', async app => {
    phone({ blocked: true }); expect(await tap(() => openPageIn(app, page, shipped, () => later(false)))).toBe('shared'); expect(did).toContain('share'); phone({ blocked: true }); expect(await tap(() => openPageIn(app, page, shipped, () => later(true)))).toBe('closed');
  });
});
describe('a picture', () => {
  const files = [{ name: 'story', blob: new Blob(['x']) }];
  it('that is ready goes to the sheet in the tap', async () => { phone(); expect(await tap(() => handOver(files))).toBe('shared'); expect(did).toEqual(['share file']); expect(io.save).not.toHaveBeenCalled(); });
  it('that was only made after the tap is refused by the sheet: it is saved, and called saved', async () => { phone(); expect(await tap(async () => { await later(0); return handOver(files); })).toBe('saved'); expect(io.save).toHaveBeenCalledTimes(1); });
});
