// What counts as "no answer came" (QA-DEF-14603, 14604; review of P267): then nobody may say "not sent" or "not saved". A word from the database is always an answer.
import { describe, expect, it } from 'vitest';
import { noAnswer } from '../src/shared/noAnswer';
import { sendMessage } from '../src/messages/rules';

describe('no answer', () => {
  it.each(['AbortError: This operation was aborted', 'AbortError: signal is aborted without reason', 'TypeError: Failed to fetch', 'TypeError: Load failed', 'TypeError: Network request failed', 'upstream request timeout', 'upstream connect error or disconnect/reset before headers', '<html><h1>502 Bad Gateway</h1></html>'])('%s', message => { expect(noAnswer({ message, code: '' })).toBe(true); expect(noAnswer(new Error(message))).toBe(true); });
  it('the browser’s own abort', () => { expect(noAnswer(new DOMException('The user aborted a request.', 'AbortError'))).toBe(true); });
  it.each([{ code: '25P02', message: 'current transaction is aborted' }, { code: '57014', message: 'canceling statement due to statement timeout' }, { code: 'P0409', message: 'Reopen saved feedback' }, { message: 'This conversation is blocked' }, null])('a word from the server is an answer: %j', e => { expect(noAnswer(e)).toBe(false); });
  it('a private message cut off by the app’s own time limit is looked for, not called unsent', async () => { expect(await sendMessage({ rpc: async () => ({ data: null, error: { message: 'AbortError: This operation was aborted' } }) }, 'l1', 'Hello')).toMatchObject({ ok: false, unsure: true }); });
});
