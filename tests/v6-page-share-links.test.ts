// V6.5 section 4.2, V6-R-67, V6-R-74: the only outside links for a coach's page. They carry the page's own address and, for WhatsApp, one library sentence; nothing else can be put in. Fictional data only.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { shipped } from '../src/library';
import { coachPageWhatsappLink } from '../src/outbound/coachPageWhatsapp';
import { facebookPageLink } from '../src/sharing/channels';

const origin = 'https://app.example.test', url = `${origin}/c/ananya-drawing`, token = `${origin}/c/${'ab'.repeat(32)}`, page = { url, origin, names: ['Riya Shah'] };
const BAD: [string, string][] = [['another site', 'https://evil.example.test/c/ananya-drawing'], ['no secure address', 'http://app.example.test/c/ananya-drawing'], ['another place in the app', `${origin}/parent`], ['something added', `${url}?child=Riya`], ['a fragment', `${url}#riya`], ['an address that names a child', `${origin}/c/riya-shah-art`], ['nothing', '']];

describe('WhatsApp', () => {
  it('opens with the library’s sentence and the page link; the coach picks the chat', () => {
    const link = new URL(coachPageWhatsappLink(page, shipped('pubshare.whatsapp-text'))!); expect(link.origin + link.pathname).toBe('https://wa.me/'); expect([...link.searchParams.keys()]).toEqual(['text']);
    expect(link.searchParams.get('text')).toBe(`Hello! Here is my class page. ${url}`); expect(coachPageWhatsappLink({ ...page, url: token }, 'Hello!')).toContain(encodeURIComponent(token));
  });
  it.each(BAD)('no link for %s', (_, bad) => { expect(coachPageWhatsappLink({ ...page, url: bad }, 'Hello!')).toBeNull(); });
  it('a sentence with a child’s name, a phone number or another address never goes out: the page link goes alone', () => { for (const s of ['Riya Shah loves it.', 'Call 9876543210.', 'See www.example.test', ' ']) expect(new URL(coachPageWhatsappLink(page, s)!).searchParams.get('text'), s).toBe(url); });
});
describe('Facebook', () => {
  it('its own share page, with the address and nothing else', () => { const link = new URL(facebookPageLink(page)!); expect(link.origin + link.pathname).toBe('https://www.facebook.com/sharer/sharer.php'); expect([...link.searchParams]).toEqual([['u', url]]); });
  it.each(BAD)('no link for %s', (_, bad) => { expect(facebookPageLink({ ...page, url: bad })).toBeNull(); });
});
it('nothing else in the app opens the two, and the sentences carry no gap that could be filled', () => {
  const walk = (d: string): string[] => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : []; }), src = walk('src').map(f => [f, readFileSync(f, 'utf8')] as const);
  expect(src.filter(([, t]) => /\bcoachPageWhatsappLink\(/.test(t)).map(([f]) => f).sort()).toEqual(['src/outbound/coachPageWhatsapp.ts', 'src/v6/identity/channels.ts']);
  expect(src.filter(([, t]) => /facebook\.com/.test(t)).map(([f]) => f)).toEqual(['src/sharing/channels.ts']);
  expect(src.filter(([, t]) => /wa\.me/.test(t)).map(([f]) => f).sort()).toEqual(['src/outbound/coachPageWhatsapp.ts', 'src/outbound/familyWhatsapp.ts']);
  for (const k of ['pubshare.whatsapp-text', 'pubshare.facebook-text'] as const) { expect(shipped(k)).not.toMatch(/[{}]|admission/i); } // GAP-19
});
