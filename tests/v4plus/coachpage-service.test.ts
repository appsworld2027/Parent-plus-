// W3.0 (8.12): the client side of the publish snapshot. publish() keeps the MODULE-CONTRACTS module 21 shape (all-or-nothing, field errors);
// a save on a shared page goes through the validated publish step (save_coach_page alone no longer reaches guests); removed fields are listed.
import { beforeEach, describe, expect, it, vi } from 'vitest';
const rpc = vi.fn();
vi.mock('../../src/auth/client', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));
import { PublishRefused, publish, publishPage, removedFromPage, saveSharedPage } from '../../src/coachpage/service';

const values = { activity: 'Clay modelling', about: 'Weekend clay classes for young children, taught my way.', age_group: '4 to 7', area: 'Fictional Area', price_note: '' };
const mine = (extra: object = {}) => ({ eligible: true, status: 'shared', token: 'a'.repeat(64), shared_at: null, values, published: null, removed: [], unpublished_changes: false, ...extra });
beforeEach(() => rpc.mockReset());

describe('8.12 publish(): all-or-nothing with field errors', () => {
  it('returns ok with the snapshot version', async () => {
    rpc.mockResolvedValueOnce({ data: mine({ published: true, version: 3, field_errors: {} }), error: null });
    expect(await publish()).toEqual({ ok: true, version: 3 }); expect(rpc).toHaveBeenCalledWith('publish_coach_page', undefined);
  });
  it('returns the server field errors when refused', async () => {
    rpc.mockResolvedValueOnce({ data: mine({ published: false, field_errors: { about: 'Do not name children on anything parents or the public see.' } }), error: null });
    expect(await publish()).toEqual({ ok: false, fieldErrors: { about: 'Do not name children on anything parents or the public see.' } });
  });
  it('publishPage throws PublishRefused (with the field errors) instead of returning a page that was not shared', async () => {
    rpc.mockResolvedValueOnce({ data: mine({ status: 'off', published: false, field_errors: { price_note: 'x' } }), error: null });
    await expect(publishPage()).rejects.toBeInstanceOf(PublishRefused);
  });
  it('a server failure is an error, never "published"', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: 'Fictional failure' } }); await expect(publish()).rejects.toBeTruthy();
  });
});

describe('8.12 save on a shared page: draft first, then the validated publish', () => {
  it('calls save_coach_page then publish_coach_page and returns the published page', async () => {
    rpc.mockResolvedValueOnce({ data: mine({ unpublished_changes: true }), error: null }).mockResolvedValueOnce({ data: mine({ published: true, version: 2, field_errors: {} }), error: null });
    const p = await saveSharedPage(values); expect(rpc.mock.calls.map(c => c[0])).toEqual(['save_coach_page', 'publish_coach_page']); expect(p.status).toBe('shared');
  });
  it('if publish is refused, the draft is saved and PublishRefused carries the field errors', async () => {
    rpc.mockResolvedValueOnce({ data: mine(), error: null }).mockResolvedValueOnce({ data: mine({ published: false, field_errors: { about: 'm' } }), error: null });
    await expect(saveSharedPage(values)).rejects.toMatchObject({ fieldErrors: { about: 'm' } });
  });
});

describe('5.2 item 3: "Removed from your page"', () => {
  it('lists each removed field with its label and reason; nothing when empty', () => {
    expect(removedFromPage([{ field: 'about', reason: 'Do not name children on anything parents or the public see.' }])).toEqual(['About your classes: Do not name children on anything parents or the public see.']);
    expect(removedFromPage(undefined)).toEqual([]);
  });
});
