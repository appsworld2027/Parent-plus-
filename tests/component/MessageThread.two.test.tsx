// @vitest-environment happy-dom
// QA-DEF-14952 and 14954: a private message lost while another one is being written, and one whose fate nobody knows (P311's cases on #895, P312). Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { MessageThread } from '../../src/messages/MessageThread';
import { seen } from '../../src/v6/shell/seen';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const tick = async () => { for (let i = 0; i < 14; i++) await act(async () => { await Promise.resolve(); }); };
let host: HTMLElement, root: Root, answers: ((how: 'lost' | 'refused' | 'answer') => void)[], rows: any[], readable: boolean, sent: string[]; const onLost = vi.fn();
const client = { from: (t: string) => { const c: any = { select: () => c, eq: () => c, order: () => c, limit: () => c, maybeSingle: () => c, then: (f: any, g: any) => Promise.resolve(readable ? { data: t === 'family_messages' ? [...rows].reverse() : null, error: null } : { data: null, error: { message: 'TypeError: Failed to fetch' } }).then(f, g) }; return c; },
  rpc: (n: string, a: any) => n !== 'send_family_message' ? Promise.resolve({ data: true, error: null }) : new Promise(done => { sent.push(a.body_in); answers.push(how => { if (how === 'answer') rows.push({ id: `m${rows.length}`, sender: 'coach', body: a.body_in, created_at: '2026-12-24T10:00:00Z' }); done(how === 'answer' ? { data: 'x', error: null } : { data: null, error: how === 'lost' ? { message: 'TypeError: Failed to fetch' } : { code: '42501', message: 'x' } }); }); }) } as any;
const box = () => host.querySelector('[aria-label="Message"]') as HTMLTextAreaElement, text = () => host.textContent ?? '';
const open = async () => { root = createRoot(host); await act(async () => { root.render(<MessageThread link="l1" role="coach" otherName="Fictional" timezone="Asia/Kolkata" client={client} onLost={onLost} />); }); await tick(); };
const close = async () => { await act(async () => { root.unmount(); }); };
const type = async (v: string) => { await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(box(), v); box().dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
const press = async (name: string) => { const b = host.querySelector(`[aria-label="${name}"]`) as HTMLElement; expect(b, `${name} in ${text()}`).toBeTruthy(); await act(async () => { b.click(); }); await tick(); };
const answer = async (n: number, how: 'lost' | 'refused' | 'answer') => { answers[n](how); await tick(); };
const FIRST = 'Yes, at 4 PM.', SECOND = 'And bring a hat.', BACK = 'Put it back in the box';
beforeEach(() => { seen.forget(); onLost.mockClear(); answers = []; rows = []; sent = []; readable = true; host = document.createElement('div'); document.body.appendChild(host); });
afterEach(async () => { await close(); host.remove(); });
const begun = async () => { await open(); await type(FIRST); await press('Send message'); await close(); await open(); await type(SECOND); await answer(0, 'lost'); };

it('it is shown in the conversation, and the next letter does not overwrite it', async () => {
  await begun(); expect(onLost).toHaveBeenCalledTimes(1); expect(box().value).toBe(SECOND); expect(text()).toContain(FIRST); expect(text()).toContain('Your message did not arrive. It is kept here; try again.');
  await type(`${SECOND} Please`); expect(text()).toContain(FIRST); await close(); await open(); expect(box().value).toBe(FIRST);
});
it('the second message goes and the first is still there, and can then go too', async () => {
  await begun(); expect(host.querySelector(`[aria-label="${BACK}"]`)).toBeNull(); await press('Send message'); await answer(1, 'answer'); expect(text()).toContain(FIRST); await press(BACK); expect(box().value).toBe(FIRST); await press('Send message'); await answer(2, 'answer');
  expect(rows.map(r => r.body)).toEqual([SECOND, FIRST]); await close(); await open(); expect(box().value).toBe(''); expect(host.querySelector(`[aria-label="${BACK}"]`)).toBeNull();
});
it('both are lost: both are kept', async () => { await begun(); await press('Send message'); await answer(1, 'lost'); expect(box().value).toBe(SECOND); expect(text()).toContain(FIRST); await close(); await open(); expect(box().value + text()).toContain(FIRST); expect(box().value + text()).toContain(SECOND); });
it('put back in the box and deleted: it is gone', async () => { await begun(); await type(''); await press(BACK); await type(''); expect(text()).not.toContain(FIRST); await close(); await open(); expect(box().value).toBe(''); expect(text()).not.toContain(FIRST); });
it('it had arrived after all: put back and sent again, it is stored once', async () => { await begun(); rows.push({ id: 'late', sender: 'coach', body: FIRST, created_at: '2026-12-24T10:00:00Z' }); await type(''); await press(BACK); await press('Send message'); expect(sent).toEqual([FIRST]); expect(text()).toContain('Message saved.'); });
it('nobody knows whether it arrived: that is what the screen is told, not that it is lost (QA-DEF-14954)', async () => {
  await open(); await type(FIRST); await press('Send message'); await close(); readable = false; await answer(0, 'lost'); expect(onLost.mock.calls).toEqual([['unknown']]); readable = true; await open();
});
it('known to be lost: told so', async () => { await open(); await type(FIRST); await press('Send message'); await close(); await answer(0, 'refused'); expect(onLost.mock.calls).toEqual([['lost']]); await open(); });

const ARRIVED = 'Your first message had arrived: it is above. Tap Send message to send these words too.', UNKNOWN = 'We can’t check right now whether your first message arrived, so these words were not sent. Try again in a moment, or send them anyway: the family may then get both.', NEW = 'Yes, at 5 PM.';
/** Neither the answer nor the conversation could be read; then the words are put right. */
const doubted = async () => { await open(); await type(FIRST); await press('Send message'); readable = false; await answer(0, 'lost'); expect(box().value).toBe(FIRST); await type(NEW); };
it('nobody knew whether it arrived, the words are changed, and it had: the new words do not go unasked (QA-DEF-14960)', async () => {
  await doubted(); readable = true; rows.push({ id: 'late', sender: 'coach', body: FIRST, created_at: '2026-12-24T10:00:00Z' }); await press('Send message'); expect(sent).toEqual([FIRST]); expect(text()).toContain(ARRIVED); expect(text()).toContain(FIRST); expect(box().value).toBe(NEW);
  await press('Send message'); await answer(1, 'answer'); expect(rows.map(r => r.body)).toEqual([FIRST, NEW]); expect(box().value).toBe('');
});
it('it had not arrived: the new words go at once', async () => { await doubted(); readable = true; await press('Send message'); expect(sent).toEqual([FIRST, NEW]); await answer(1, 'answer'); expect(rows.map(r => r.body)).toEqual([NEW]); });
it('it still cannot be read: the coach decides, and a second tap on Send does not', async () => {
  await doubted(); await press('Send message'); expect(sent).toEqual([FIRST]); expect(text()).toContain(UNKNOWN); await press('Send message'); expect(sent).toEqual([FIRST]); await press('Send anyway'); expect(sent).toEqual([FIRST, NEW]); readable = true; await answer(1, 'answer'); expect(text()).toContain('Message saved.'); expect(host.querySelector('[aria-label="Send anyway"]')).toBeNull();
});
it('changed, left and opened again: what is not known stays not known', async () => { await doubted(); await close(); readable = true; rows.push({ id: 'late', sender: 'coach', body: FIRST, created_at: '2026-12-24T10:00:00Z' }); await open(); expect(box().value).toBe(NEW); await press('Send message'); expect(sent).toEqual([FIRST]); expect(text()).toContain(ARRIVED); });
it('changed, sent while it cannot be read, left and opened again: still looked for', async () => { await doubted(); await press('Send message'); await close(); readable = true; rows.push({ id: 'late', sender: 'coach', body: FIRST, created_at: '2026-12-24T10:00:00Z' }); await open(); await press('Send message'); expect(sent).toEqual([FIRST]); expect(text()).toContain(ARRIVED); });
it('the box is emptied and the words are written anew: looked for too', async () => { await doubted(); await type(''); await type(NEW); readable = true; rows.push({ id: 'late', sender: 'coach', body: FIRST, created_at: '2026-12-24T10:00:00Z' }); await press('Send message'); expect(sent).toEqual([FIRST]); expect(text()).toContain(ARRIVED); });
