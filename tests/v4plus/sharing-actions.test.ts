// Lane L10 (W3.7): download and system share controls (9.13). Capabilities are injected, so no browser is needed.
import { describe, expect, it } from 'vitest';
import { runShare, copyLink } from '../../src/sharing';

const payload = { text: 'Drawing classes: https://coachplus.in/c/tok123', url: 'https://coachplus.in/c/tok123', title: 'Drawing classes' };

describe('9.13 download and share controls', () => {
  it('9.13 uses the system share sheet where supported', async () => {
    const seen: unknown[] = [];
    expect(await runShare({ share: async p => { seen.push(p); } }, payload)).toEqual({ ok: true, via: 'share' });
    expect(seen).toEqual([payload]);
  });
  it('9.13 falls back to download on the web when there is no share sheet', async () => {
    let got = ''; expect(await runShare({ download: async (name, text) => { got = `${name}:${text}`; } }, payload)).toEqual({ ok: true, via: 'download' });
    expect(got).toBe(`share-message.txt:${payload.text}`);
  });
  it('9.13 a failure shows retry and "Copy link"', async () => {
    const r = await runShare({ share: async () => { throw new Error('denied'); } }, payload);
    expect(r).toEqual({ ok: false, reason: 'Could not share. Try again or copy the link.', retry: true, copyLink: payload.url });
    expect(await runShare({}, payload)).toEqual({ ok: false, reason: 'Could not share. Try again or copy the link.', retry: true, copyLink: payload.url });
  });
  it('9.13 a cancelled share sheet is not an error', async () => {
    const abort = Object.assign(new Error('cancel'), { name: 'AbortError' });
    expect(await runShare({ share: async () => { throw abort; } }, payload)).toEqual({ ok: true, via: 'cancelled' });
  });
  it('9.13 copy link reports success or a plain failure', async () => {
    expect(await copyLink({ copy: async () => {} }, payload.url)).toEqual({ ok: true });
    expect(await copyLink({ copy: async () => { throw new Error('x'); } }, payload.url)).toEqual({ ok: false, reason: 'Could not copy. Select the link and copy it yourself.' });
    expect(await copyLink({}, payload.url)).toEqual({ ok: false, reason: 'Could not copy. Select the link and copy it yourself.' });
  });
});
