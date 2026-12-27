// QA-DEF-2105 (MS-08, CP12.2-F): an offline send says so and keeps the text; the block/limit copy stays for real server refusals. Fictional data.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OFFLINE_SEND, sendMessage } from '../src/messages/rules';
const UNKNOWN = 'We don’t know yet if your message was saved. Tap Send again: we look first, so it is not saved twice.';
const REFUSED = 'Could not send. The conversation may be blocked, the connection ended, or you sent too many messages this hour.';
afterEach(() => { vi.unstubAllGlobals(); });
describe('sendMessage offline (QA-DEF-2105)', () => {
  it('the exact offline copy', () => { expect(OFFLINE_SEND).toBe('You are offline. Your message is kept; nothing was sent. Try again when online.'); });
  it('navigator.onLine false: no server call, offline copy', async () => {
    vi.stubGlobal('navigator', { onLine: false }); const rpc = vi.fn();
    expect(await sendMessage({ rpc }, 'L1', 'Q21 offline attempt')).toEqual({ ok: false, reason: OFFLINE_SEND }); expect(rpc).not.toHaveBeenCalled();
  });
  it('a fetch failure returned as an error, or thrown, is not known: it may be stored (QA-DEF-14604)', async () => {
    expect(await sendMessage({ rpc: async () => ({ data: null, error: { message: 'TypeError: Failed to fetch' } }) }, 'L1', 'hi')).toEqual({ ok: false, unsure: true, reason: UNKNOWN });
    expect(await sendMessage({ rpc: async () => { throw new TypeError('NetworkError when attempting to fetch resource.'); } }, 'L1', 'hi')).toEqual({ ok: false, unsure: true, reason: UNKNOWN });
  });
  it('a server refusal keeps the block/limit copy', async () => {
    expect(await sendMessage({ rpc: async () => ({ data: null, error: { message: 'Conversation is blocked' } }) }, 'L1', 'hi')).toEqual({ ok: false, reason: REFUSED });
  });
});
