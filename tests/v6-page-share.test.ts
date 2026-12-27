// V6.5 section 4.2: what each of the three buttons does, and every way out when it cannot. Nothing is said to have happened that did not. Fictional data only.
import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('react-native', () => ({ Platform: { OS: 'web' }, Share: { share: vi.fn() }, Linking: { openURL: vi.fn() } }));
vi.mock('../src/creative/ui', () => ({ brochureFile: vi.fn(), pictureName: (k: string) => k, saveFile: vi.fn() }));
vi.mock('../src/v6/identity/art', () => ({ drawPicture: vi.fn() }));
import type { Words } from '../src/library';
import { openPageIn } from '../src/v6/identity/channels';

const page = { url: 'https://app.example.test/c/ananya-drawing', origin: 'https://app.example.test', names: [] as string[] }, SAYS: Record<string, string> = { 'pubshare.whatsapp-text': 'Hello! Here is my class page.', 'pubshare.facebook-text': 'My class page is live.', 'share.page-invite': 'Coaching page' };
const words = ((k: string) => SAYS[k]) as Words, there = async () => false;
let tab: { opener: unknown; location: { href: string }; close: ReturnType<typeof vi.fn> }, open: ReturnType<typeof vi.fn>, share: ReturnType<typeof vi.fn> | undefined, copied: string[];
const phone = (o: { opens?: boolean; share?: 'yes' | 'no' | 'cancelled'; copy?: boolean } = {}) => {
  copied = []; open = vi.fn(() => (o.opens === false ? null : (tab = { opener: 'x', location: { href: '' }, close: vi.fn() }))); share = o.share && vi.fn(async () => { if (o.share !== 'yes') throw Object.assign(new Error('x'), { name: o.share === 'cancelled' ? 'AbortError' : 'NotAllowedError' }); });
  vi.stubGlobal('document', {}); vi.stubGlobal('open', open); vi.stubGlobal('navigator', { ...(share && { share }), clipboard: { writeText: async (t: string) => { if (o.copy === false) throw new Error('x'); copied.push(t); } } });
};
beforeEach(() => { vi.unstubAllGlobals(); });

describe('WhatsApp', () => {
  it('opens, with the coach to choose who gets it', async () => { phone(); expect(await openPageIn('whatsapp', page, words, there)).toBe('opened'); expect(open).toHaveBeenCalledTimes(1); expect(tab.location.href).toMatch(/^https:\/\/wa\.me\/\?text=/); expect(copied).toEqual([]); });
  it('cannot open: the phone’s share sheet, then the copied link, then says so', async () => {
    phone({ opens: false, share: 'yes' }); expect(await openPageIn('whatsapp', page, words, there)).toBe('shared');
    phone({ opens: false, share: 'cancelled' }); expect(await openPageIn('whatsapp', page, words, there)).toBe('shared'); expect(copied).toEqual([]);
    phone({ opens: false, share: 'no' }); expect(await openPageIn('whatsapp', page, words, there)).toBe('copied'); expect(copied).toEqual([page.url]);
    phone({ opens: false, copy: false }); expect(await openPageIn('whatsapp', page, words, there)).toBe('failed');
  });
});
describe('Facebook', () => {
  it('opens its share page and copies the sentence, because Facebook takes no ready text', async () => { phone(); expect(await openPageIn('facebook', page, words, there)).toBe('opened-copied'); expect(tab.location.href).toMatch(/^https:\/\/www\.facebook\.com\/sharer\//); expect(copied).toEqual(['My class page is live.']); });
  it('a sentence that names a child is not copied', async () => { phone(); expect(await openPageIn('facebook', { ...page, names: ['Riya Shah'] }, (k => (k === 'pubshare.facebook-text' ? 'Riya Shah loves it.' : words(k))) as Words, there)).toBe('opened'); expect(copied).toEqual([]); });
  it('the sentence could not be copied: nothing says that it was', async () => { phone({ copy: false }); expect(await openPageIn('facebook', page, words, there)).toBe('opened'); });
  it('cannot open: the share sheet, then the link', async () => { phone({ opens: false, share: 'yes' }); expect(await openPageIn('facebook', page, words, there)).toBe('shared'); phone({ opens: false }); expect(await openPageIn('facebook', page, words, there)).toBe('copied'); expect(copied.at(-1)).toBe(page.url); });
});
it('an address that may not go out opens and copies nothing', async () => { phone({ share: 'yes' }); for (const c of ['whatsapp', 'facebook'] as const) expect(await openPageIn(c, { ...page, url: 'https://evil.example.test/c/x' }, words, there)).toBe('failed'); expect(open).not.toHaveBeenCalled(); expect(share).not.toHaveBeenCalled(); expect(copied).toEqual([]); });
it('the opened page cannot steer this one', async () => { phone(); await openPageIn('whatsapp', page, words, there); expect(tab.opener).toBeNull(); });
describe('the page was closed on another phone (QA-DEF-15003)', () => {
  it('the tab opens with the tap itself, waits for the page to be read again, and only then gets the link', async () => {
    phone(); let answer = (_: boolean) => undefined as void; const did = openPageIn('whatsapp', page, words, () => new Promise(r => { answer = r as never; })); expect(open.mock.calls[0][0]).toBe(''); expect(tab.location.href).toBe(''); answer(false); expect(await did).toBe('opened'); expect(tab.location.href).toMatch(/^https:\/\/wa\.me/);
  });
  it('closed: the empty tab goes away; where the tab was blocked the sheet is open already (Safari: only in the tap), and the coach is told', async () => { for (const opens of [true, false]) { phone({ opens, share: 'yes' }); expect(await openPageIn('whatsapp', page, words, async () => true)).toBe('closed'); if (opens) { expect(tab.location.href).toBe(''); expect(tab.close).toHaveBeenCalledTimes(1); expect(share).not.toHaveBeenCalled(); } expect(copied).toEqual([]); } });
});
