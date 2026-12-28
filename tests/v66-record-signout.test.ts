// V6.6 section 5: signing out counts a kept sound or an unfinished recording as work that is only on this phone, and deletes it; when the service ends the session nobody is asked and it goes too.
import { expect, it, vi } from 'vitest';
const phone = vi.hoisted(() => ({ any: vi.fn(async () => false), wipe: vi.fn(async () => undefined), sweep: vi.fn(async () => null) }));
const tab = vi.hoisted(() => ({ per: true }));
vi.mock('../src/v6/record/store/here', () => ({ onThisPhone: phone }));
vi.mock('../src/v6/outbox/live', () => ({ get perTab() { return tab.per; }, outbox: { unsent: async () => false, wipe: async () => undefined, leaveOnly: async () => undefined } }));
vi.mock('../src/v6/classes/localClassDrafts', () => ({ classDrafts: { any: async () => false, wipe: async () => undefined } }));
vi.mock('../src/v6/students/forms', () => ({ feedbackForms: { any: async () => false, wipe: async () => undefined } }));
import { hasUnsentWork, removeNames, removeUnsentWork } from '../src/v6/outbox/signOut';
it('asks first when a sound or a draft is there, and only for the coach who signs out', async () => { expect(await hasUnsentWork('ana')).toBe(false); phone.any.mockResolvedValueOnce(true); expect(await hasUnsentWork('ana')).toBe(true); expect(phone.any).toHaveBeenLastCalledWith('ana'); });
it('signing out deletes the coach’s own; a session that was ended deletes it too, and everybody’s when nobody knows whose it was', async () => { await removeUnsentWork('ana'); expect(phone.wipe).toHaveBeenLastCalledWith('ana'); phone.wipe.mockClear(); await removeNames({ owner: 'ben' }); expect(phone.wipe).toHaveBeenLastCalledWith('ben'); await removeNames(); expect(phone.wipe).toHaveBeenLastCalledWith(undefined); });
it('a new tab without a sign-in: where sign-in belongs to the tab only what ran out goes; where it is shared the session has ended, and all of it goes', async () => {
  phone.wipe.mockClear(); await removeNames({ closed: true }); expect(phone.wipe).not.toHaveBeenCalled(); expect(phone.sweep).toHaveBeenCalledTimes(1); tab.per = false; await removeNames({ closed: true }); expect(phone.wipe).toHaveBeenCalledTimes(1);
});
it('left a screen that promised to keep the drafts: the sounds were not asked about, so they stay', async () => { phone.wipe.mockClear(); await removeNames({ owner: 'ana', keep: true }); expect(phone.wipe).not.toHaveBeenCalled(); });
it('a delete that fails is tried once more, and then says so', async () => { vi.useFakeTimers(); phone.wipe.mockReset(); phone.wipe.mockRejectedValueOnce(new Error('busy')).mockResolvedValue(undefined); const done = removeNames({ owner: 'ana' }); await vi.advanceTimersByTimeAsync(2_000); await done; expect(phone.wipe).toHaveBeenCalledTimes(2); phone.wipe.mockRejectedValue(new Error('busy')); const no = expect(removeNames({ owner: 'ana' })).rejects.toThrow('busy'); await vi.advanceTimersByTimeAsync(2_000); await no; vi.useRealTimers(); });
