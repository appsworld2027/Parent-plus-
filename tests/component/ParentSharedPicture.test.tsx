// @vitest-environment happy-dom
// V6.6-CHG-42, V6-R-87: a picture the coach shared, as the parent sees it in the feed. The picture itself stands on the card, over a link of ten seconds; whether the parent may still see it is asked again every half minute. Fictional data, a drawn picture.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ChildFeedbackList } from '../../src/parent/ChildFeedbackList';
import { SharedPicture } from '../../src/parent/SharedPicture';
import type { ParentFeedback } from '../../src/parent/model';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement, row: { data: unknown; error: unknown }, signed: { data: unknown; error: unknown }; const looked = vi.fn(), links = vi.fn(), gone = vi.fn();
const client = { from: () => ({ select: () => ({ eq: (_c: string, id: string) => ({ maybeSingle: async () => { looked(id); return row; } }) }) }), storage: { from: () => ({ createSignedUrl: async (path: string, seconds: number) => { links(path, seconds); return signed; } }) } };
const at = '2026-12-27T10:00:00Z', moment = { share: 'sh1', activity: 'Colour table', class_name: 'Little Artists', class_at: at, coach_name: 'Ananya' };
const item = (more: object = {}, card: object | null = moment): ParentFeedback => ({ id: 'h1', child_id: 'c1', reviewed_at: at, snapshot: { schema_version: 1, note: 'Mixed green all alone', academy_name: 'Fictional Arts', student_name: 'Fictional Ria', recorded_at: at, session_id: 's1', media_ids: ['m1'], ...(card && { moment: card }), ...more } }) as ParentFeedback;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); }, pass = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); await tick(); };
const show = async (one = item()) => { await act(async () => { root.render(<ChildFeedbackList feedback={[one]} childId="c1" timezone="Asia/Kolkata" renderPicture={i => <SharedPicture item={i} client={client as never} onGone={() => gone(i.id)} />} renderExtra={i => <span>{`extra ${i.id}`}</span>} />); }); await tick(); };
const pic = () => host.querySelector('img');
/** The browser's own eye: tells at once whether the card is in view, and again when the test scrolls. */
let watched: unknown; let inView = true, scroll = (_: boolean) => {};
vi.stubGlobal('IntersectionObserver', class { constructor(cb: (all: { isIntersecting: boolean }[]) => void, how: unknown) { watched = how; scroll = v => cb([{ isIntersecting: v }]); } observe() { scroll(inView); } disconnect() {} });
beforeEach(() => { inView = true; vi.useFakeTimers(); [looked, links, gone].forEach(f => f.mockClear()); row = { data: { object_path: 'a/s/m1.jpg', kind: 'photo' }, error: null }; signed = { data: { signedUrl: 'https://example.test/x?token=1' }, error: null }; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); vi.useRealTimers(); });

it('the card shows coach, class and activity, the picture without a tap, and the caption; reactions stand under it', async () => {
  await show(); expect(pic()).toBeTruthy(); expect(links).toHaveBeenCalledWith('a/s/m1.jpg', 10); const words = host.textContent!; for (const w of ['Ananya · Little Artists · Colour table', 'Mixed green all alone', 'extra h1']) expect(words).toContain(w); expect(words).not.toContain('Prepare private');
});
it('what the server left out because it names another child is not shown as a gap', async () => { await show(item({}, { ...moment, activity: null, coach_name: null })); expect(host.textContent).toContain('Little Artists'); expect(host.textContent).not.toContain('·  ·'); expect(host.textContent).not.toMatch(/^ ·|null/); });
it('a message without a picture card looks as before and asks for no picture', async () => { await show(item({}, null)); expect(host.textContent).toContain('COACH FEEDBACK'); expect(pic()).toBeNull(); expect(looked).not.toHaveBeenCalled(); });
it('no way to save it: no link, no button, and the picture gives no menu and cannot be dragged', async () => {
  await show(); expect(host.querySelector('a, [role=button], button, [download]')).toBeNull(); expect(pic()!.getAttribute('draggable')).toBe('false'); const menu = new Event('contextmenu', { bubbles: true, cancelable: true }); pic()!.parentElement!.dispatchEvent(menu); expect(menu.defaultPrevented).toBe(true);
});
it('taken back while it is open: within half a minute picture and caption are gone, and the list is told', async () => { await show(); row = { data: null, error: null }; await pass(30_000); expect(pic()).toBeNull(); expect(host.textContent).not.toContain('Mixed green'); expect(host.textContent).toContain('This picture is no longer shared with you.'); expect(gone).toHaveBeenCalledWith('h1'); });
it('a refusal of the question itself says the same; back in the app it asks at once', async () => { await show(); row = { data: null, error: { code: '42501' } }; await act(async () => { document.dispatchEvent(new Event('visibilitychange')); }); await tick(); expect(gone).toHaveBeenCalledTimes(1); });
it('no answer is no withdrawal: the picture stays', async () => { await show(); row = { data: null, error: { message: 'Failed to fetch' } }; await pass(30_000); expect(pic()).toBeTruthy(); expect(gone).not.toHaveBeenCalled(); });
it('it could not be opened: the parent reads it, the caption stays, and it comes by itself when it can', async () => { signed = { data: null, error: { message: 'Failed to fetch' } }; await show(); expect(pic()).toBeNull(); expect(host.textContent).toContain('Mixed green'); expect(host.querySelector('[role=alert]')!.textContent).toBe('This picture could not be opened just now.'); signed = { data: { signedUrl: 'https://example.test/y' }, error: null }; await pass(30_000); expect(pic()).toBeTruthy(); });
it('a card far down the feed asks for nothing until it comes near, and stops asking when it is gone from view', async () => {
  inView = false; await show(); await pass(60_000); expect(looked).not.toHaveBeenCalled(); await act(async () => { scroll(true); }); await tick(); expect(pic()).toBeTruthy(); expect(looked).toHaveBeenCalledTimes(1); await act(async () => { scroll(false); }); await pass(120_000); expect(looked).toHaveBeenCalledTimes(1); expect(pic()).toBeTruthy();
  row = { data: null, error: null }; await act(async () => { scroll(true); }); await tick(); expect(gone).toHaveBeenCalledTimes(1);
});
it('a picture that keeps failing: the words stay, are said once, and go when it is there', async () => {
  signed = { data: null, error: { message: 'Failed to fetch' } }; await show(); const said = host.querySelector('[role=alert]')!; expect(said).toBeTruthy(); await pass(90_000); expect(host.querySelector('[role=alert]')).toBe(said);
  signed = { data: { signedUrl: 'https://example.test/y' }, error: null }; await pass(30_000); expect(host.querySelector('[role=alert]')).toBe(said); await act(async () => { pic()!.dispatchEvent(new Event('load')); }); expect(host.querySelector('[role=alert]')).toBeNull(); expect(pic()).toBeTruthy();
});
it('the connection is back: asked at once', async () => { signed = { data: null, error: { message: 'Failed to fetch' } }; await show(); const before = looked.mock.calls.length; await act(async () => { window.dispatchEvent(new Event('online')); }); await tick(); expect(looked.mock.calls.length).toBe(before + 1); });
it('it is near while it is still below the edge of the feed’s own scroll box', async () => { const scroller = document.createElement('div'); scroller.style.overflowY = 'auto'; document.body.appendChild(scroller); scroller.appendChild(host); await show(); expect(watched).toMatchObject({ root: scroller, rootMargin: '200px' }); scroller.remove(); });
