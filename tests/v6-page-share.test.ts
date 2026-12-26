// V6.5 section 4.2: what each of the three buttons does, and every way out when it cannot. Nothing is said to have happened that did not. Fictional data only.
import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('react-native', () => ({ Platform: { OS: 'web' }, Share: { share: vi.fn() }, Linking: { openURL: vi.fn() } }));
vi.mock('../src/creative/ui', () => ({ brochureFile: vi.fn(), pictureName: (k: string) => k, saveFile: vi.fn() }));
vi.mock('../src/v6/identity/art', () => ({ drawPicture: vi.fn() }));
import { openPageIn } from '../src/v6/identity/channels';

const page = { url: 'https://app.example.test/c/ananya-drawing', origin: 'https://app.example.test', names: [] as string[] }, words = { whatsapp: 'Hello! Here is my class page.', facebook: 'My class page is live.', title: 'Coaching page' };
let open: ReturnType<typeof vi.fn>, share: ReturnType<typeof vi.fn> | undefined, copied: string[];
const phone = (o: { opens?: boolean; share?: 'yes' | 'no' | 'cancelled'; copy?: boolean } = {}) => {
  copied = []; open = vi.fn(() => (o.opens === false ? null : { opener: 'x' })); share = o.share && vi.fn(async () => { if (o.share !== 'yes') throw Object.assign(new Error('x'), { name: o.share === 'cancelled' ? 'AbortError' : 'NotAllowedError' }); });
  vi.stubGlobal('document', {}); vi.stubGlobal('open', open); vi.stubGlobal('navigator', { ...(share && { share }), clipboard: { writeText: async (t: string) => { if (o.copy === false) throw new Error('x'); copied.push(t); } } });
};
beforeEach(() => { vi.unstubAllGlobals(); });

describe('WhatsApp', () => {
  it('opens, with the coach to choose who gets it', async () => { phone(); expect(await openPageIn('whatsapp', page, words)).toBe('opened'); expect(open).toHaveBeenCalledTimes(1); expect(open.mock.calls[0][0]).toMatch(/^https:\/\/wa\.me\/\?text=/); expect(copied).toEqual([]); });
  it('cannot open: the phone’s share sheet, then the copied link, then says so', async () => {
    phone({ opens: false, share: 'yes' }); expect(await openPageIn('whatsapp', page, words)).toBe('shared');
    phone({ opens: false, share: 'cancelled' }); expect(await openPageIn('whatsapp', page, words)).toBe('shared'); expect(copied).toEqual([]);
    phone({ opens: false, share: 'no' }); expect(await openPageIn('whatsapp', page, words)).toBe('copied'); expect(copied).toEqual([page.url]);
    phone({ opens: false, copy: false }); expect(await openPageIn('whatsapp', page, words)).toBe('failed');
  });
});
describe('Facebook', () => {
  it('opens its share page and copies the sentence, because Facebook takes no ready text', async () => { phone(); expect(await openPageIn('facebook', page, words)).toBe('opened-copied'); expect(open.mock.calls[0][0]).toMatch(/^https:\/\/www\.facebook\.com\/sharer\//); expect(copied).toEqual([words.facebook]); });
  it('a sentence that names a child is not copied', async () => { phone(); expect(await openPageIn('facebook', { ...page, names: ['Riya Shah'] }, { ...words, facebook: 'Riya Shah loves it.' })).toBe('opened'); expect(copied).toEqual([]); });
  it('the sentence could not be copied: nothing says that it was', async () => { phone({ copy: false }); expect(await openPageIn('facebook', page, words)).toBe('opened'); });
  it('cannot open: the share sheet, then the link', async () => { phone({ opens: false, share: 'yes' }); expect(await openPageIn('facebook', page, words)).toBe('shared'); phone({ opens: false }); expect(await openPageIn('facebook', page, words)).toBe('copied'); expect(copied.at(-1)).toBe(page.url); });
});
it('an address that may not go out opens and copies nothing', async () => { phone({ share: 'yes' }); for (const c of ['whatsapp', 'facebook'] as const) expect(await openPageIn(c, { ...page, url: 'https://evil.example.test/c/x' }, words)).toBe('failed'); expect(open).not.toHaveBeenCalled(); expect(share).not.toHaveBeenCalled(); expect(copied).toEqual([]); });
it('the opened page cannot steer this one', async () => { const tab = { opener: 'x' as unknown }; phone(); open.mockReturnValue(tab); await openPageIn('whatsapp', page, words); expect(tab.opener).toBeNull(); });
