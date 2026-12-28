// Small invented files for the tests of the V6.6 AI functions: real containers, made here, without anybody's voice or picture.
export const text = (s: string) => new TextEncoder().encode(s);
export const cat = (...parts: Uint8Array[]): Uint8Array<ArrayBuffer> => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
const be = (n: number, size: number) => Uint8Array.from({ length: size }, (_, i) => Math.floor(n / 256 ** (size - 1 - i)) % 256);
const le = (n: number, size: number) => be(n, size).reverse();

/** PCM, 16 bit, one channel, 16 kHz. `loud`: how loud, 0 to 1, or how loud at a second. */
export function wav(seconds: number, loud: number | ((t: number) => number), rate = 16000): Uint8Array<ArrayBuffer> {
  const n = Math.round(seconds * rate), data = new Uint8Array(n * 2), v = new DataView(data.buffer);
  for (let i = 0; i < n; i++) v.setInt16(i * 2, Math.round(Math.sin(i / 8) * 32767 * (typeof loud === 'number' ? loud : loud(i / rate))), true);
  return cat(text('RIFF'), le(36 + data.length, 4), text('WAVEfmt '), le(16, 4), le(1, 2), le(1, 2), le(rate, 4), le(rate * 2, 4), le(2, 2), le(16, 2), text('data'), le(data.length, 4), data);
}
const box = (type: string, ...inside: Uint8Array[]) => { const b = cat(...inside); return cat(be(b.length + 8, 4), text(type), b); };
export const mp4 = (tracks: string[], seconds: number) => cat(box('ftyp', text('M4A '), be(0, 4)), box('moov', box('mvhd', be(0, 12), be(1000, 4), be(seconds * 1000, 4), be(0, 80)),
  ...tracks.map(t => box('trak', box('mdia', box('hdlr', be(0, 8), text(t), be(0, 12)))))), box('mdat', be(7, 30)));
const el = (id: number[], ...inside: Uint8Array[]) => { const b = cat(...inside); return cat(Uint8Array.from(id), Uint8Array.from([0x08]), be(b.length, 4), b); };
const open = (id: number[], ...inside: Uint8Array[]) => cat(Uint8Array.from(id), Uint8Array.from([0x01, 255, 255, 255, 255, 255, 255, 255]), ...inside);
const float = (n: number) => { const b = new Uint8Array(8); new DataView(b.buffer).setFloat64(0, n); return b; };
export function webm({ seconds, video, live }: { seconds: number; video?: boolean; live?: boolean }) {
  const track = (type: number) => el([0xae], el([0xd7], be(type, 1)), el([0x83], be(type, 1))), cluster = (ms: number) => (live ? open : el)([0x1f, 0x43, 0xb6, 0x75], el([0xe7], be(ms, 4)), el([0xa3], Uint8Array.from([0x81, 0, 0, 0x80, 1, 2, 3])));
  return cat(el([0x1a, 0x45, 0xdf, 0xa3], el([0x42, 0x82], text('webm'))), (live ? open : el)([0x18, 0x53, 0x80, 0x67], el([0x15, 0x49, 0xa9, 0x66], el([0x2a, 0xd7, 0xb1], be(1000000, 3)), ...(live ? [] : [el([0x44, 0x89], float(seconds * 1000))])),
    el([0x16, 0x54, 0xae, 0x6b], ...(video ? [track(1)] : []), track(2)), cluster(0), cluster(seconds * 1000)));
}
const page = (granule: number, body: Uint8Array) => cat(text('OggS'), Uint8Array.from([0, 0]), le(granule, 8), be(0, 12), Uint8Array.from([1, body.length]), body);
export const ogg = (seconds: number) => cat(page(0, cat(text('OpusHead'), be(1, 11))), page(seconds * 48000, be(9, 60)));
/** 128 kbit, 44.1 kHz. */
export const mp3 = (seconds: number) => { const out = new Uint8Array(Math.round((seconds * 128000) / 8)); for (let at = 0; at + 417 <= out.length; at += 417) out.set([0xff, 0xfb, 0x90, 0x00], at); return out; };
export function jpeg(width: number, height: number, more: { exif?: string; comment?: string; behind?: string } = {}): Uint8Array<ArrayBuffer> {
  const seg = (marker: number, body: Uint8Array) => cat(Uint8Array.from([0xff, marker]), be(body.length + 2, 2), body);
  return cat(Uint8Array.from([0xff, 0xd8]), seg(0xe0, cat(text('JFIF\0'), be(1, 9))), ...(more.exif ? [seg(0xe1, text(`Exif\0\0${more.exif}`))] : []), ...(more.comment ? [seg(0xfe, text(more.comment))] : []),
    seg(0xc0, cat(be(8, 1), be(height, 2), be(width, 2), Uint8Array.from([1, 1, 0x11, 0]))), seg(0xda, Uint8Array.from([1, 1, 0, 0, 63, 0])), Uint8Array.from([1, 2, 0xff, 0x00, 3, 0xff, 0xd0, 4]), Uint8Array.from([0xff, 0xd9]), text(more.behind ?? ''));
}
