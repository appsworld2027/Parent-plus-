// A request whose answer never came is neither "sent" nor "not sent": the state is read again, and only then is anything claimed (QA-DEF-14603, 14604, 14614). Fictional data.
import { beforeEach, describe, expect, it, vi } from 'vitest';
const page = vi.hoisted(() => ({ status: 'off' as 'off' | 'shared', publish: vi.fn(), unpublish: vi.fn(), read: vi.fn(), guest: vi.fn() }));
const phone = vi.hoisted(() => ({ share: vi.fn() }));
vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('../src/roster/service', () => ({ saveStudent: vi.fn() }));
vi.mock('react-native', () => ({ Share: { share: phone.share, dismissedAction: 'dismissedAction' } }));
vi.mock('../src/creative/ui', () => ({})); vi.mock('../src/v6/identity/art', () => ({}));
vi.mock('../src/coachpage/service', () => ({ PublishRefused: class extends Error { constructor(public fieldErrors: Record<string, string>) { super(); } }, loadChildNames: async () => [], savePage: async () => undefined, setBatchOnPage: async () => undefined, publishPage: page.publish, unpublishPage: page.unpublish, loadMyPage: page.read, loadPublicPageV2: page.guest }));
import { sendApproved, type Outgoing } from '../src/v6/students/send';
import { sendMessage } from '../src/messages/rules';
import { copy, pageGone, publish, shareLink, unpublish } from '../src/v6/identity/actions';
import type { ReviewClient } from '../src/voice/service';

const LOST = { message: 'TypeError: Failed to fetch', code: '' };
const msg: Outgoing = { id: 'm1', academy: 'a', batch: 'b', child: null, text: 'Today the group worked on shapes.', starts: [], inClass: [{ id: 'k1', name: 'Aarav Rao' }], everyone: [{ id: 'k1', name: 'Aarav Rao' }], skills: [], milestone: '' };
const server = (queue: (() => unknown)[]) => { const asked: any[] = []; const rc: ReviewClient = { pending: async () => [], coachId: async () => 'coach', notify: async () => undefined, rpc: async (name, a: any) => {
  if (name === 'save_observation') return { error: null, data: { id: a.target_observation, status: 'recorded', revision: 1 } }; if (name !== 'queue_parent_feedback') return { error: null, data: null };
  asked.push(a); const error = queue.shift()?.() ?? null; return { error, data: error ? null : a.selected_students } as any; } }; return { rc, asked }; };

describe('feedback to parents (QA-DEF-14603)', () => {
  it('a lost answer is asked once more under the same number, and the coach hears nothing of it', async () => { const s = server([() => LOST]); await sendApproved(msg, s.rc); expect(s.asked.map(a => a.target_request)).toEqual(['m1', 'm1']); });
  it('with no answer at all, nobody claims it was not sent', async () => { const s = server([() => LOST, () => LOST]); await expect(sendApproved(msg, s.rc)).rejects.toThrow('We don’t know yet if this was sent.'); });
  it('a thrown failure is the same', async () => { const gone = () => { throw new TypeError('Load failed'); }; await expect(sendApproved(msg, server([gone, gone]).rc)).rejects.toThrow('We don’t know yet if this was sent.'); });
  it('a real no is not asked again', async () => { const s = server([() => ({ code: 'P0409', message: 'Reopen saved feedback' })]); await expect(sendApproved(msg, s.rc)).rejects.toThrow('Could not send to parents. Try again.'); expect(s.asked.length).toBe(1); });
});
describe('publishing the page (QA-DEF-14603)', () => {
  const data = { my: { v1: { activity: '', about: '', age_group: '', area: '', price_note: '' } }, adds: [] } as any, words = { activity: 'Drawing', about: 'Shapes' };
  beforeEach(() => { page.publish.mockReset().mockRejectedValue(LOST); page.unpublish.mockReset().mockRejectedValue(LOST); page.read.mockReset(); });
  it('it went live although the answer was lost', async () => { page.read.mockResolvedValue({ status: 'shared' }); expect(await publish(data, words)).toMatchObject({ ok: true }); });
  it('it did not', async () => { page.read.mockResolvedValue({ status: 'off' }); expect(await publish(data, words)).toEqual({ ok: false }); });
  it('nobody can say', async () => { page.read.mockRejectedValue(LOST); expect(await publish(data, words)).toEqual({ ok: false, unknown: true }); });
  it('a real no asks nothing further', async () => { page.publish.mockRejectedValue({ code: '42501', message: 'no' }); expect(await publish(data, words)).toEqual({ ok: false }); expect(page.read).not.toHaveBeenCalled(); });
  it('a server that failed without a reason of its own is asked again too: live, not live, nobody can say (QA-DEF-15007)', async () => {
    const broken = { message: 'Fictional failure', code: '' }; page.publish.mockRejectedValue(broken); page.unpublish.mockRejectedValue(broken); page.read.mockResolvedValue({ status: 'shared' }); expect(await publish(data, words)).toMatchObject({ ok: true }); expect(await unpublish()).toBe(false);
    page.read.mockResolvedValue({ status: 'off' }); expect(await publish(data, words)).toEqual({ ok: false }); page.read.mockRejectedValue(broken); expect(await publish(data, words)).toEqual({ ok: false, unknown: true }); expect(await unpublish()).toBeNull();
  });
  it('an e-mail that is not confirmed is said as that, and nothing is read again (QA-DEF-15002)', async () => {
    const no = { code: '42501', message: 'Verify your email first' }; page.publish.mockRejectedValue(no); page.unpublish.mockRejectedValue(no); expect(await publish(data, words)).toEqual({ ok: false, unconfirmed: true }); expect(await unpublish()).toBe('unconfirmed'); expect(page.read).not.toHaveBeenCalled();
  });
  it('is the address still open for a parent? Closed only when the server says so (QA-DEF-15003)', async () => {
    page.guest.mockResolvedValue(null); expect(await pageGone('https://x.test/c/ananya-drawing')).toBe(true); expect(page.guest).toHaveBeenCalledWith({ kind: 'slug', ref: 'ananya-drawing' }); page.guest.mockResolvedValue({ activity: 'Drawing' }); expect(await pageGone('https://x.test/c/ananya-drawing')).toBe(false); page.guest.mockRejectedValue(LOST); expect(await pageGone('https://x.test/c/ananya-drawing')).toBe(false);
    page.guest.mockReturnValue(new Promise(() => undefined)); expect(await pageGone('https://x.test/c/ananya-drawing', 10)).toBe(false); // the coach does not wait for ever
  });
  it('taking it off the same way', async () => {
    page.read.mockResolvedValue({ status: 'off' }); expect(await unpublish()).toBe(true); page.read.mockResolvedValue({ status: 'shared' }); expect(await unpublish()).toBe(false); page.read.mockRejectedValue(LOST); expect(await unpublish()).toBeNull();
  });
});
describe('a private message (QA-DEF-14604)', () => {
  it('says that it is not known, so that the conversation is read first', async () => {
    for (const rpc of [async () => ({ data: null, error: LOST }), async () => { throw new TypeError('Load failed'); }]) { const r = await sendMessage({ rpc }, 'l1', 'Hello'); expect(r).toMatchObject({ ok: false, unsure: true }); if (!r.ok) expect(r.reason).not.toMatch(/nothing was sent|Could not send/); }
  });
  it('a refusal is a refusal', async () => { expect(await sendMessage({ rpc: async () => ({ data: null, error: { message: 'Conversation is blocked' } }) }, 'l1', 'Hello')).not.toHaveProperty('unsure'); });
});
describe('the link on a phone without a clipboard of its own (QA-DEF-14614)', () => {
  it('opens the phone’s share sheet and never says "copied"', async () => {
    phone.share.mockResolvedValue({ action: 'dismissedAction' }); expect(await copy('https://x.test/c/a')).toBe(false); expect(phone.share).not.toHaveBeenCalled();
    expect(await shareLink('https://x.test/c/a', 'Classes')).toBe('shared'); expect(phone.share).toHaveBeenCalledTimes(1);
    phone.share.mockRejectedValue(new Error('none')); expect(await shareLink('https://x.test/c/a', 'Classes')).toBe('failed');
  });
});
