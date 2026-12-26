// QA-DEF-3710: the browser or the phone refuses alerts: the parent reads that, not a sentence about their entries.
import { afterEach, expect, it, vi } from 'vitest';
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
const save = vi.hoisted(() => ({ error: null as unknown }));
vi.mock('../src/auth/client', () => ({ supabase: { functions: { invoke: async () => ({ data: { publicKey: 'BAAA' }, error: null }) }, rpc: async () => save } }));
import { PUSH_REFUSED, enablePush } from '../src/parent/push';
import { PARENT_VALIDATION, offersConnectionRetry } from '../src/parent/service';
const phone = (subscribe: () => Promise<unknown>) => { const reg = { pushManager: { getSubscription: async () => null, subscribe } }; vi.stubGlobal('navigator', { userAgent: 'x', serviceWorker: { register: async () => reg, ready: Promise.resolve(reg), getRegistration: async () => reg } }); const N = { permission: 'default', requestPermission: async () => 'granted' }; vi.stubGlobal('window', { PushManager: class {}, Notification: N }); vi.stubGlobal('Notification', N); };
afterEach(() => { vi.unstubAllGlobals(); save.error = null; });
it('a refused subscription, or one that could not be saved, says so in plain words', async () => {
  phone(async () => { throw new DOMException('Registration failed', 'AbortError'); }); await expect(enablePush()).rejects.toThrow(PUSH_REFUSED);
  phone(async () => ({ toJSON: () => ({ endpoint: 'e', keys: {} }) })); save.error = { code: '500' }; await expect(enablePush()).rejects.toThrow(PUSH_REFUSED); save.error = null; await expect(enablePush()).resolves.toBe('on');
});
it('the screen shows these words as they are, and offers no "retry family connection" for them', () => { for (const said of [PUSH_REFUSED, 'Alerts are not available right now. Try again later.']) { expect(PARENT_VALIDATION.test(said)).toBe(true); expect(offersConnectionRetry(said)).toBe(false); } });
