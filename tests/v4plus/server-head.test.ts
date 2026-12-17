// 8.14 server-side head: pure builders (src/coachpage/serverHead.ts). Fictional data only.
import { describe, expect, it } from 'vitest';
import { buildServerHead, injectHead, parsePublishedSnapshot, escapeAttr, isSafeOrigin, robotsFor, trustedOrigins } from '../../src/coachpage/serverHead';

const ORIGIN = 'https://parentplus.example.vercel.app';
const snap = { coach_name: 'Fictional Ananya', activity: 'Clay modelling', age_group: '4 to 7', area: 'Fictional Nagar', slug: 'fictional-clay', about: 'x'.repeat(30), published: true,
  contact_channels: ['whatsapp'], photo_path: 'secret/photo.png', price_note: 'Fictional 1500' };
const HTML = '<!doctype html><html><head><meta charset="utf-8"><title>Parent Plus</title><meta name="description" content="Default"/><meta property="og:title" content="Default"></head><body><div id="root"></div></body></html>';

describe('escaping', () => {
  it('escapes quotes, angle brackets and ampersands', () => { expect(escapeAttr(`"><script>alert(1)</script>&'`)).toBe('&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;&amp;&#39;'); });
  it('a hostile coach name cannot break out of a tag', () => {
    const head = buildServerHead(parsePublishedSnapshot({ ...snap, coach_name: '"><script>alert(1)</script>' }), ORIGIN, 'slug')!;
    expect(head).not.toContain('<script'); expect(head).toContain('&lt;script&gt;');
  });
});
describe('fail closed', () => {
  it('null, unpublished, malformed and error payloads give no head', () => {
    for (const bad of [null, undefined, 'x', 5, [], {}, { ...snap, published: false }, { ...snap, coach_name: 5 }, { ...snap, activity: '' }]) expect(parsePublishedSnapshot(bad)).toBeNull();
    expect(buildServerHead(null, ORIGIN, 'slug')).toBeNull();
  });
  it('an unsafe origin gives no head', () => { for (const o of ['', 'javascript:alert(1)', 'http://evil.com"x', 'https://a b']) expect(isSafeOrigin(o)).toBe(false); expect(buildServerHead(parsePublishedSnapshot(snap), 'javascript:1', 'slug')).toBeNull(); });
});
describe('published page head', () => {
  const head = buildServerHead(parsePublishedSnapshot(snap), ORIGIN, 'slug')!;
  it('has title, description, og and twitter tags with an absolute image', () => {
    expect(head).toContain('<title>Fictional Ananya · Clay modelling</title>');
    expect(head).toContain(`property="og:image" content="${ORIGIN}/og-coach-page.png"`);
    expect(head).toContain('name="twitter:card" content="summary_large_image"'); expect(head).toContain('name="twitter:title"');
    expect(head).toContain('Clay modelling for ages 4 to 7 in Fictional Nagar.');
  });
  it('QA-DEF-6311: a published slug page is index,follow on the server, same as the client head (D-V4P-03 decided 14 Dec)', () => { expect(head).toContain('name="robots" content="index,follow"'); expect(head).not.toContain('noindex'); });
  it('QA-DEF-6311: a token page is noindex even by default', () => { expect(buildServerHead(parsePublishedSnapshot(snap), ORIGIN, 'token')).toContain('content="noindex,nofollow"'); });
  it('carries no photo, contact, price or about text, and no token', () => { for (const s of ['secret', 'photo', 'whatsapp', '1500', 'xxxxx']) expect(head).not.toContain(s); });
});
describe('indexing and trusted origins', () => {
  it('a token page is never indexable, even if indexing is switched on; a slug page only then', () => {
    expect(robotsFor('token', true)).toBe('noindex,nofollow'); expect(robotsFor('slug', true)).toBe('index,follow'); expect(robotsFor('slug', false)).toBe('noindex,nofollow');
    expect(buildServerHead(parsePublishedSnapshot(snap), ORIGIN, 'token', true)).toContain('noindex,nofollow');
    expect(buildServerHead(parsePublishedSnapshot(snap), ORIGIN, 'slug', true)).toContain('content="index,follow"');
  });
  it('trusted origins come from env only; http:// and unsafe entries are refused', () => {
    expect(trustedOrigins({ SERVER_HEAD_ORIGINS: 'https://a.example.app, B.example.app,http://evil.example,https://x y', VERCEL_URL: 'pp-abc.vercel.app', VERCEL_BRANCH_URL: 'http://nope.app' }))
      .toEqual(['https://a.example.app', 'https://b.example.app', 'https://pp-abc.vercel.app']);
    expect(trustedOrigins({})).toEqual([]);
  });
});
describe('injectHead', () => {
  it('replacement patterns in a coach name ($&, $\', $1) are inserted literally', () => {
    const head = buildServerHead(parsePublishedSnapshot({ ...snap, coach_name: "A $& B $' C $1 $` D" }), ORIGIN, 'slug')!;
    const out = injectHead(HTML, head);
    expect(out).toContain("A $&amp; B $&#39; C $1 $` D · Clay modelling"); expect(out.match(/<\/head>/g)).toHaveLength(1); expect(out).not.toContain('Parent Plus');
  });
  const head = buildServerHead(parsePublishedSnapshot(snap), ORIGIN, 'slug')!;
  it('replaces default title/description/og and keeps the rest', () => {
    const out = injectHead(HTML, head);
    expect(out.match(/<title>/g)).toHaveLength(1); expect(out).not.toContain('content="Default"'); expect(out).toContain('<div id="root">'); expect(out).toContain('charset="utf-8"');
  });
  it('returns the html unchanged when there is no head or no <head>', () => { expect(injectHead(HTML, null)).toBe(HTML); expect(injectHead('<p>x</p>', head)).toBe('<p>x</p>'); });
});
