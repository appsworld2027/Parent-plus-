// V6.5 section 5.2 (GAP-13): a shared link shows the coach's own character, from ready-made files. Fictional data only.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { handleCoachHead } from '../../api/coach-head';
import { linkPicture } from '../../src/library/link';
import { OG_IMAGE_PATH } from '../../src/coachpage/pageV2';
import media from '../../src/library/data/media.json';
import files from '../../src/library/data/link-pictures.json';

const HTML = '<!doctype html><html><head><title>Coach Plus</title></head><body></body></html>', HOME = 'https://pp.example.app';
const PAGE = { coach_name: 'Fictional Ananya', activity: 'Drawing', age_group: '4 to 7', area: 'Fictional Nagar', slug: 'ananya-drawing' };
const EXTRA = { name: 'Ananya', called: false, subject: 'drawing', gender: 'F', look: {}, classes: [] };
type Answer = () => Promise<Response>;
const slow = (_: unknown, init?: RequestInit) => new Promise<Response>((_done, fail) => init?.signal?.addEventListener('abort', () => fail(new Error('timeout'))));
const open = async (extra: Answer | typeof slow, page: Answer = async () => Response.json(PAGE)) => {
  const f = vi.fn(async (url: string | URL | Request, init?: RequestInit) => { const u = String(url); return u.endsWith('/v6_page_extra') ? extra(url as never, init) : u.endsWith('/public_coach_page_v2') ? page() : new Response(HTML); });
  const r = await handleCoachHead(new Request(`${HOME}/c/ananya-drawing`, { headers: { host: 'pp.example.app' } }), { fetch: f as never, supabaseUrl: 'https://fake.supabase.test', key: 'sb_publishable_fake', trusted: [HOME], timeoutMs: 60 });
  const html = await r.text(), of = (k: string) => new RegExp(`(?:property|name)="${k}" content="([^"]*)"`).exec(html)?.[1];
  return { f, html, image: of('og:image'), twitter: of('twitter:image'), title: of('og:title'), status: r.status, cache: r.headers.get('cache-control') };
};
const jpegSize = (b: Buffer) => { for (let i = 2; i < b.length;) { const m = b[i + 1], n = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + n; } return []; };

describe('the ready-made files', () => {
  it('there is one for every drawn character and every avatar, 1200 x 630, under 300 KB, under the fingerprint of its content', () => {
    const drawn = media.filter(m => m.kind === 'scene').map(m => m.id.replace('scene/', 'link/')).sort();
    const faces = media.filter(m => m.kind === 'avatar').map(m => m.id.replace('avatar/', 'link/avatar-')); expect(faces).toHaveLength(18);
    expect(files.map(f => f.id).sort()).toEqual([...drawn, ...faces].sort()); expect(drawn).toHaveLength(50);
    for (const f of files) {
      expect(f.files).toHaveLength(1); const { path, width, height } = f.files[0], bytes = readFileSync(`public${path}`);
      expect([f.id, bytes[0], bytes[1], ...jpegSize(bytes)]).toEqual([f.id, 0xff, 0xd8, 1200, 630]); expect([width, height]).toEqual([1200, 630]);
      expect(bytes.length, f.id).toBeLessThan(300_000); expect(path).toContain(createHash('sha256').update(bytes).digest('hex').slice(0, 10));
    }
  });
});
describe('which picture', () => {
  it('goes by subject and gender', () => {
    expect(linkPicture({ subject: 'drawing', gender: 'F' })).toMatch(/^\/library\/link-drawing-female\.\w{10}\.jpg$/);
    expect(linkPicture({ subject: 'martial_arts', gender: 'M' })).toMatch(/link-martial_arts-male/);
  });
  it('a subject drawn under another name shows the character of the app', () => { expect(linkPicture({ subject: 'singing', gender: 'M' })).toMatch(/link-music-male/); expect(linkPicture({ subject: 'craft', gender: 'F' })).toMatch(/link-arts-female/); });
  it('shows the avatar the app shows inside when no gender is chosen: the neutral one, or the one the coach picked (V6-R-46, QA-DEF-15052)', () => {
    const neutral = /^\/library\/link-avatar-n1\.\w{10}\.jpg$/;
    for (const x of [{ gender: null }, {}, { gender: null, look: null }, { gender: null, look: {} }, { gender: null, look: { avatar: null } }, { gender: null, look: { avatar: 'avatar:gone' } }, { gender: null, look: { avatar: 5 } }, { gender: 'X' }]) expect(linkPicture({ subject: 'drawing', ...x }), JSON.stringify(x)).toMatch(neutral);
    for (const id of ['avatar:n3', 'n3'] /* as the database says it, and as the page holds it */) expect(linkPicture({ subject: 'singing', gender: null, look: { avatar: id } }), id).toMatch(/link-avatar-n3\./);
    expect(linkPicture({ subject: 'drawing', gender: 'F', look: { avatar: 'avatar:n3' } }), 'a gender is chosen: the character').toMatch(/link-drawing-female/);
  });
  it('stays the present picture for a subject nobody drew, or an answer that is not one', () => {
    for (const x of [null, undefined, 'x', [], {}, { subject: 'general', gender: 'F' }, { subject: 'general', gender: null }, { gender: null, look: { avatar: 'n1' } }, { subject: 'avatar', gender: null }, { subject: 'any', gender: null }, { subject: '__proto__', gender: null }, { subject: 5, gender: 'F' }, { subject: '../drawing', gender: 'F' }, { subject: '__proto__', gender: 'M' }]) expect(linkPicture(x), JSON.stringify(x)).toBeNull();
  });
});
describe('the link', () => {
  it('carries the character in both tags, with its size, and asks for the page by its address only', async () => {
    const r = await open(async () => Response.json(EXTRA)), want = `${HOME}${linkPicture(EXTRA)}`;
    expect([r.image, r.twitter]).toEqual([want, want]); expect(r.html).toContain('property="og:image:width" content="1200"'); expect(r.html).toContain('property="og:image:height" content="630"');
    const call = r.f.mock.calls.find(c => String(c[0]).endsWith('/rpc/v6_page_extra'))!; expect(JSON.parse(String(call[1]!.body))).toEqual({ p_ref: 'ananya-drawing' });
  });
  it('of a coach without a gender carries the avatar in both tags, and is kept like any other page', async () => {
    const r = await open(async () => Response.json({ ...EXTRA, gender: null, look: { avatar: 'avatar:n2' } })); expect(r.image).toMatch(/\/library\/link-avatar-n2\.\w{10}\.jpg$/); expect([r.twitter, r.title]).toEqual([r.image, 'Ananya · Drawing']); expect(r.cache).toContain('s-maxage=30');
  });
  it('keeps its words and shows the present picture when the character cannot be read: refused, broken, empty, too slow', async () => {
    for (const bad of [async () => new Response('no', { status: 500 }), async () => { throw new Error('net'); }, async () => new Response('<', { status: 200 }), async () => Response.json(null), slow]) {
      const r = await open(bad); expect([r.status, r.title, r.image]).toEqual([200, 'Fictional Ananya · Drawing', `${HOME}${OG_IMAGE_PATH}`]);
    }
  });
  it('a closed page, or a page that cannot be read, tells nothing: the default page with the present picture, whatever the other answer says', async () => {
    for (const page of [async () => Response.json(null), async () => new Response('no', { status: 500 }), async () => { throw new Error('net'); }]) {
      const r = await open(async () => Response.json(EXTRA), page); expect([r.status, r.image, r.twitter, r.title]).toEqual([200, `${HOME}${OG_IMAGE_PATH}`, `${HOME}${OG_IMAGE_PATH}`, undefined]);
      expect(r.html).toContain('<title>Coach Plus</title>'); expect(r.html).not.toMatch(/Ananya|Drawing/);
    }
  });
  it('nothing else of that answer reaches the page', async () => {
    const r = await open(async () => Response.json({ ...EXTRA, look: { theme: 'zebra' }, classes: [{ name: 'Zebra class' }] })); expect(r.html).not.toMatch(/zebra/i);
  });
  it('a V6 page has a title and its picture without an area, an age group or a name on the page (V6-R-37)', async () => {
    const said = async (page: object) => { const r = await open(async () => Response.json(EXTRA), async () => Response.json({ ...PAGE, ...page })); return [r.title, /name="description" content="([^"]*)"/.exec(r.html)?.[1], r.image === `${HOME}${linkPicture(EXTRA)}`]; };
    expect(await said({})).toEqual(['Ananya · Drawing', 'Drawing for ages 4 to 7 in Fictional Nagar.', true]);
    expect(await said({ area: '' })).toEqual(['Ananya · Drawing', 'Drawing for ages 4 to 7.', true]);
    expect(await said({ age_group: ' ' })).toEqual(['Ananya · Drawing', 'Drawing in Fictional Nagar.', true]);
    expect(await said({ area: '', age_group: '', coach_name: null })).toEqual(['Ananya · Drawing', 'Drawing.', true]);
  });
  it('when only the character could not be read, that answer is not kept, so the next look can show it (P316 L2)', async () => {
    for (const bad of [async () => new Response('no', { status: 500 }), async () => { throw new Error('net'); }, slow]) { const r = await open(bad); expect([r.title, r.cache]).toEqual(['Fictional Ananya · Drawing', 'no-store']); }
    expect((await open(async () => Response.json({ ...EXTRA, subject: 'maths' }))).cache, 'read, but nobody drew it').toContain('s-maxage=30');
  });
  it('without a name anywhere the title is the subject alone', async () => {
    const r = await open(async () => Response.json({ ...EXTRA, name: '' }), async () => Response.json({ ...PAGE, coach_name: null })); expect(r.title).toBe('Drawing'); expect(r.html).toContain('property="og:image:alt" content="Drawing"');
  });
  it('an answer without a page is not kept by the network, so a page just published is seen at once; one with a page is kept a minute at most, so a closed page is soon silent', async () => {
    const kept = async (page: Answer) => (await open(async () => Response.json(EXTRA), page)).cache;
    expect(await kept(async () => Response.json(PAGE))).toBe('public, s-maxage=30, stale-while-revalidate=30'); expect(await kept(async () => Response.json(null))).toBe('no-store'); expect(await kept(async () => { throw new Error('net'); })).toBe('no-store');
  });
});
