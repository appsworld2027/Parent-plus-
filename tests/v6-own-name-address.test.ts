// Founder, 26 Dec 2026, "Keep link working" (05-DECISIONS section 23, GAP-12): the address made from the coach's own name stays when a child of that name joins later. The server says for which address that is so; the app never guesses.
// Coach Ananya, child Ananya Iyer, all fictional. Every other look at children's names stays.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { ownAddress } from '../src/coachpage/editorService';
import { hasAddress, linkOf } from '../src/coachpage/pageV2';
import { brochurePdf, pageQr, renderAsset, safePageUrl, type AssetSnapshot } from '../src/creative';
import { themeFor } from '../src/identity';
import { shipped } from '../src/library';
import { coachPageWhatsappLink } from '../src/outbound/coachPageWhatsapp';
import { facebookPageLink } from '../src/sharing/channels';
import { toAssetSnapshot } from '../src/space/mount/service';
import { assetSnapshot } from '../src/v6/identity/facts';

const origin = 'https://app.example.test', slug = 'ananya-drawing', url = `${origin}/c/${slug}`, token = 'ab'.repeat(32), names = ['Ananya Iyer', 'Riya Shah'], theme = themeFor(null);
const facts = { coachName: 'Ananya', ownName: 'Ananya', activity: 'Drawing', area: 'Indiranagar', ageGroup: '5 to 7', about: 'Small friendly batches.', timings: [] };
const snap = (more: Partial<AssetSnapshot> = {}): AssetSnapshot => ({ ...assetSnapshot(facts as never, url, slug), ...more });
const ctx = { learnerTokens: names, pageOrigin: origin };

describe('the server vouches for the address', () => {
  it('it stays the link, the code, the card, the brochure and what WhatsApp and Facebook get', () => {
    expect(linkOf(origin, slug, token, names, slug)).toBe(url); expect(hasAddress(slug, names, slug)).toBe(true); expect(safePageUrl(url, origin, names, slug)).toBe(url);
    expect(pageQr(snap(), 'plain', theme, origin, 320, names).ok).toBe(true); expect(renderAsset('card', snap(), theme, ctx)).toMatchObject({ ok: true }); expect(renderAsset('poster', snap(), theme, ctx)).toMatchObject({ ok: true }); expect(brochurePdf(snap(), theme, ctx)).toMatchObject({ ok: true });
    const page = { url, origin, names, ownAddress: slug }; expect(coachPageWhatsappLink(page, shipped)).toContain(encodeURIComponent(url)); expect(facebookPageLink(page)).toContain(encodeURIComponent(url));
  });
});
describe('everything else is as before', () => {
  it('without the server’s word (an older server) the address is closed to sharing', () => {
    for (const own of [undefined, null, '']) { expect(linkOf(origin, slug, token, names, own)).toBe(`${origin}/c/${token}`); expect(safePageUrl(url, origin, names, own)).toBeNull(); }
    expect(pageQr(snap({ ownAddress: undefined }), 'plain', theme, origin, 320, names)).toMatchObject({ ok: false }); expect(renderAsset('card', snap({ ownAddress: undefined }), theme, ctx)).toMatchObject({ ok: false, reason: 'unsafe_link' }); expect(coachPageWhatsappLink({ url, origin, names }, shipped)).toBeNull(); expect(facebookPageLink({ url, origin, names })).toBeNull();
  });
  it('the word holds for that one address only', () => { for (const other of ['riya-drawing', 'ananya-drawing-2', 'ananya']) { expect(safePageUrl(`${origin}/c/${other}`, origin, names, slug), other).toBeNull(); expect(hasAddress(other, names, slug), other).toBe(false); } });
  it('it opens no address of a wrong shape, a reserved one, or one with a phone number', () => { for (const bad of ['admin', 'call-9876543210', 'Ananya Drawing', 'an--anya']) { expect(safePageUrl(`${origin}/c/${bad}`, origin, names, bad), bad).toBeNull(); expect(hasAddress(bad, names, bad), bad).toBe(false); } expect(safePageUrl('https://evil.example.test/c/ananya-drawing', origin, names, slug)).toBeNull(); });
  it('without the children’s list nothing readable goes out', () => { expect(safePageUrl(url, origin, undefined, slug)).toBeNull(); });
  it('a child’s name in any other detail still stops the file', () => { for (const [field, text] of [['area', 'Near Riya Shah'], ['area', 'Ananya Iyer Road'], ['activity', 'Drawing with Riya']] as const) expect(renderAsset('card', snap({ [field]: text }), theme, ctx), text).toMatchObject({ ok: false, reason: 'unsafe_text' }); });
});
describe('the server’s word, address_made of get_my_coach_page', () => {
  const mine = (more = {}) => ({ status: 'shared', token, published: { slug, activity: 'Drawing', version: 1 }, v2: { slug: 'typed-later' }, address_made: true, ...more });
  it('speaks of the published address, or of the saved one while the page is off', () => { expect(ownAddress(mine())).toBe(slug); expect(ownAddress(mine({ status: 'off' }))).toBe('typed-later'); });
  it('only a plain yes counts: missing on an older server, no, or anything else is no', () => { for (const no of [undefined, false, null, 'true', 1]) expect(ownAddress(mine({ address_made: no })), String(no)).toBeNull(); expect(ownAddress(null)).toBeNull(); expect(ownAddress(mine({ published: null }))).toBeNull(); });
  it('the earlier studio shares the same address', () => { expect(toAssetSnapshot(mine(), 'Ananya', origin, names)).toMatchObject({ url, ownAddress: slug }); expect(toAssetSnapshot(mine({ address_made: false }), 'Ananya', origin, names)!.url).toBe(`${origin}/c/${token}`); });
});
