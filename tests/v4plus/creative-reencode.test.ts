// 16.06 progressive JPEG: the device re-encodes it to a baseline JPEG (canvas), injected here so the test needs no browser.
import { describe, expect, it, vi } from 'vitest';
import { reencodeJpeg } from '../../src/creative/reencode';
import { jpegBytes } from './creative-fixtures';

describe('reencodeJpeg (16.06)', () => {
  it('decodes, draws once and encodes a JPEG; the result is what the encoder returned', async () => {
    const out = jpegBytes('b420');
    const encode = vi.fn(async () => out), decode = vi.fn(async () => ({ width: 40, height: 30 }));
    expect(await reencodeJpeg(jpegBytes('prog'), { decode, encode })).toBe(out);
    expect(decode).toHaveBeenCalledTimes(1); expect(encode).toHaveBeenCalledWith({ width: 40, height: 30 }, 'image/jpeg', 0.92);
  });
  it('fails closed (null) when there is no decoder or encoder, a decode error, an empty result, or an oversize picture', async () => {
    const p = jpegBytes('prog');
    expect(await reencodeJpeg(p, null)).toBeNull();
    expect(await reencodeJpeg(p, { decode: async () => { throw new Error('bad'); }, encode: async () => jpegBytes('b420') })).toBeNull();
    expect(await reencodeJpeg(p, { decode: async () => ({ width: 10, height: 10 }), encode: async () => null })).toBeNull();
    expect(await reencodeJpeg(p, { decode: async () => ({ width: 20000, height: 20000 }), encode: async () => jpegBytes('b420') })).toBeNull();
  });
});
