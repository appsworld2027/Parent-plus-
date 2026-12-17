// 16.06 mounted flow: a progressive JPEG is refused by the photo rules, re-encoded on the device, then accepted like any photo.
// With no canvas (null deps, as on native) the re-encode fails closed and the photo stays refused. Fictional data only.
import { describe, expect, it } from 'vitest';
import { preparePhoto } from '../../src/creative/photo';
import { reencodeJpeg } from '../../src/creative/reencode';
import { jpegBytes } from './creative-fixtures';

describe('progressive JPEG through the page editor photo path', () => {
  it('refused first, accepted after the device re-encode, and the saved bytes are the re-encoded ones', async () => {
    const prog = jpegBytes('prog'), plain = jpegBytes('b420');
    const first = preparePhoto(prog); expect(first.ok).toBe(false); if (!first.ok) expect(first.reason).toBe('progressive');
    const out = await reencodeJpeg(prog, { decode: async () => ({ width: 40, height: 30 }), encode: async () => plain });
    expect(out).toBe(plain);
    const second = preparePhoto(out!); expect(second.ok).toBe(true);
  });
  it('no canvas: re-encode returns null, so the coach keeps the plain "take a new photo or choose a PNG" message', async () => {
    expect(await reencodeJpeg(jpegBytes('prog'), null)).toBeNull();
  });
  it('a re-encoder that returns another progressive JPEG is still refused (checked again like any photo)', async () => {
    const out = await reencodeJpeg(jpegBytes('prog'), { decode: async () => ({ width: 40, height: 30 }), encode: async () => jpegBytes('prog') });
    const r = preparePhoto(out!); expect(r.ok).toBe(false);
  });
});
