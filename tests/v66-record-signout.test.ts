// V6.6 section 5: signing out counts a kept sound or an unfinished recording as work that is only on this phone, and deletes it; when the service ends the session nobody is asked and it goes too.
import { expect, it, vi } from 'vitest';
const phone = vi.hoisted(() => ({ any: vi.fn(async () => false), wipe: vi.fn(async () => undefined) }));
vi.mock('../src/v6/record/store/here', () => ({ onThisPhone: phone }));
vi.mock('../src/v6/outbox/live', () => ({ outbox: { unsent: async () => false, wipe: async () => undefined, leaveOnly: async () => undefined } }));
vi.mock('../src/v6/classes/localClassDrafts', () => ({ classDrafts: { any: async () => false, wipe: async () => undefined } }));
vi.mock('../src/v6/students/forms', () => ({ feedbackForms: { any: async () => false, wipe: async () => undefined } }));
import { hasUnsentWork, removeNames, removeUnsentWork } from '../src/v6/outbox/signOut';
it('asks first when a sound or a draft is there, and only for the coach who signs out', async () => { expect(await hasUnsentWork('ana')).toBe(false); phone.any.mockResolvedValueOnce(true); expect(await hasUnsentWork('ana')).toBe(true); expect(phone.any).toHaveBeenLastCalledWith('ana'); });
it('signing out deletes the coach’s own; a session that was ended deletes everything that can hold a name', async () => { await removeUnsentWork('ana'); expect(phone.wipe).toHaveBeenLastCalledWith('ana'); await removeNames(); expect(phone.wipe).toHaveBeenLastCalledWith(); });
