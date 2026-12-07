// QA-PC-011 (PROVISIONAL, 7 Dec 2026): a coach shares a tap-to-open invite link instead of a bare 64-character code.
// The link carries the same single-use, 48-hour, guardian-email-bound secret in the URL fragment (never sent to a server
// or in a Referer), the parent page removes it from the address bar at once, and coach approval is still required.
import { describe, expect, it, vi } from 'vitest';
import { clearPendingInvite, inviteLink, readPendingInvite, takeInviteFromUrl } from '../src/parent/inviteLink';
import { inviteMessage } from '../src/roster/families';

const code = 'ab'.repeat(32);
function memory() { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); }, m }; }
function page(hash: string) { const loc = { hash, pathname: '/parent', search: '?x=1' }; const replaceState = vi.fn(); return { loc, history: { replaceState, state: null } }; }

describe('QA-PC-011 invite link', () => {
  it('builds a link with the code in the fragment, never in the path or query', () => {
    expect(inviteLink('https://coach.example.test/parent', code)).toBe(`https://coach.example.test/parent#invite=${code}`);
    expect(inviteLink('https://coach.example.test/parent', code)).not.toContain('?');
  });
  it('refuses to build a link from anything but a complete 64-character code', () => {
    for (const bad of ['', 'abc', 'g'.repeat(64), code + 'a', code.toUpperCase()]) expect(() => inviteLink('https://x.test/parent', bad)).toThrow();
  });
  it('the shared message is one tap-to-open link with the same code and still no child content', () => {
    const text = inviteMessage('Meera', 'Creative Hands', code, 'https://coach.example.test/parent');
    expect(text).toBe(`Hi! Meera invites you to join Creative Hands on Parent Plus. Open this link to connect: https://coach.example.test/parent#invite=${code}`);
    expect(text).not.toMatch(/Ria|feedback|progress|attendance|photo/i);
  });
  it('without a web link the message keeps the code fallback', () => {
    expect(inviteMessage('Meera', 'Creative Hands', code)).toContain(`code: ${code}`);
  });
});

describe('QA-PC-011 parent page takes the invite out of the URL', () => {
  it('stores a valid code for this tab and strips the fragment from the address bar', () => {
    const store = memory(); const { loc, history } = page(`#invite=${code}`);
    expect(takeInviteFromUrl(loc, history, store, 1_000)).toBe(code);
    expect(history.replaceState).toHaveBeenCalledWith(null, '', '/parent?x=1');
    expect(readPendingInvite(store, 2_000)).toBe(code);
  });
  it('a malformed or partial code is stripped and never stored (fail closed)', () => {
    for (const hash of ['#invite=abc', `#invite=${code}zz`, `#invite=${code.toUpperCase()}`, '#invite=', `#other=${code}`]) {
      const store = memory(); const { loc, history } = page(hash);
      expect(takeInviteFromUrl(loc, history, store, 1_000)).toBeNull();
      expect(store.m.size).toBe(0);
      if (hash.startsWith('#invite')) expect(history.replaceState).toHaveBeenCalled();
    }
  });
  it('no fragment: nothing happens', () => {
    const store = memory(); const { loc, history } = page('');
    expect(takeInviteFromUrl(loc, history, store, 1_000)).toBeNull(); expect(history.replaceState).not.toHaveBeenCalled();
  });
  it('a pending invite expires after 48 hours and a tampered store is cleared', () => {
    const store = memory(); const { loc, history } = page(`#invite=${code}`);
    takeInviteFromUrl(loc, history, store, 0);
    expect(readPendingInvite(store, 48 * 3600_000 - 1)).toBe(code);
    expect(readPendingInvite(store, 48 * 3600_000 + 1)).toBeNull(); expect(store.m.size).toBe(0);
    store.setItem('parentplus.invite-link.v1', JSON.stringify({ code: 'nope', expires: 10 }));
    expect(readPendingInvite(store, 1)).toBeNull(); expect(store.m.size).toBe(0);
    store.setItem('parentplus.invite-link.v1', '{bad json');
    expect(readPendingInvite(store, 1)).toBeNull();
  });
  it('clearPendingInvite removes it, and a throwing storage never crashes the page', () => {
    const store = memory(); const { loc, history } = page(`#invite=${code}`);
    takeInviteFromUrl(loc, history, store, 0); clearPendingInvite(store); expect(readPendingInvite(store, 1)).toBeNull();
    const broken = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => { throw new Error('x'); } };
    expect(takeInviteFromUrl(page(`#invite=${code}`).loc, page('').history, broken, 0)).toBeNull();
    expect(readPendingInvite(broken, 0)).toBeNull(); expect(() => clearPendingInvite(broken)).not.toThrow();
  });
});
