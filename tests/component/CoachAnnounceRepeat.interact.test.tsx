// @vitest-environment happy-dom
// QA-DEF-1906 / QA-DEF-2603 (S-39): a repeat of today's announcement says it was already sent (no retry advice);
// offline posts nothing and says so; a real failure keeps the retry wording.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const fake = vi.hoisted(() => ({ calls: [] as string[], post: { data: null, error: null } as { data: unknown; error: unknown } }));
vi.mock('../../src/auth/client', () => {
  const q: any = { select: () => q, eq: () => q, is: () => q, order: () => q, limit: () => Promise.resolve({ data: [{ id: 'b1', name: 'Fictional Clay' }], error: null }) };
  return { supabase: { from: () => q, rpc: async (n: string) => { fake.calls.push(n); return n === 'announcement_audience' ? { data: [], error: null } : fake.post; } } };
});
vi.mock('../../src/today/pushNotify', () => ({ notifyFamilies: async () => {} }));
import { CoachAnnounce } from '../../src/today/CoachAnnounce';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const setOnline = (v: boolean) => Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => v });
async function post(message: string) {
  const input = host.querySelector('[aria-label="Announcement message"]') as HTMLTextAreaElement;
  await act(async () => { const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value')!.set!; set.call(input, message); input.dispatchEvent(new Event('input', { bubbles: true })); });
  await act(async () => { (host.querySelector('[aria-label="Post announcement"]') as HTMLElement).click(); }); await tick();
}
beforeEach(async () => { fake.calls = []; fake.post = { data: null, error: null }; setOnline(true); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<CoachAnnounce academyId="ac" />); }); await tick(); });
afterEach(async () => { await act(async () => { root.unmount(); }); setOnline(true); });

describe('CoachAnnounce repeat and offline', () => {
  it('ANN-REP-01 server 23505 (same text today) reads "This announcement was already sent." with no retry advice', async () => {
    fake.post = { data: null, error: { code: '23505', message: 'This message was already sent to this class today' } };
    await post('Bring an apron on Saturday. Fictional notice.');
    expect(host.textContent).toContain('This announcement was already sent.');
    expect(host.textContent).not.toContain('Retry failed only');
  });
  it('ANN-REP-02 an HTTP 409 without a code is treated the same way', async () => {
    fake.post = { data: null, error: { status: 409, message: 'Conflict' } };
    await post('Bring an apron on Saturday. Fictional notice.');
    expect(host.textContent).toContain('This announcement was already sent.');
  });
  it('ANN-REP-03 offline: "You are offline. Nothing was sent." and no request is made; the text is kept', async () => {
    setOnline(false);
    await post('Bring an apron on Saturday. Fictional notice.');
    expect(host.textContent).toContain('You are offline. Nothing was sent.');
    expect(fake.calls).not.toContain('post_batch_announcement');
    expect((host.querySelector('[aria-label="Announcement message"]') as HTMLTextAreaElement).value).toContain('Bring an apron');
  });
  it('ANN-REP-04 any other failure keeps the retry wording', async () => {
    fake.post = { data: null, error: { code: 'PGRST000', message: 'down' } };
    await post('Bring an apron on Saturday. Fictional notice.');
    expect(host.textContent).toContain('Could not post. Your text is kept.');
  });
});
