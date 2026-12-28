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
export const mp4 = (tracks: string[], seconds: number, tag = '') => cat(box('ftyp', text('M4A '), be(0, 4)), box('moov', box('mvhd', be(0, 12), be(1000, 4), be(seconds * 1000, 4), be(0, 80)),
  ...(tag ? [box('udta', box('\u00a9xyz', text(tag)))] : []), ...tracks.map(t => box('trak', box('mdia', box('hdlr', be(0, 8), text(t), be(0, 12)))))), box('mdat', be(7, 30)));
const el = (id: number[], ...inside: Uint8Array[]) => { const b = cat(...inside); return cat(Uint8Array.from(id), Uint8Array.from([0x08]), be(b.length, 4), b); };
const open = (id: number[], ...inside: Uint8Array[]) => cat(Uint8Array.from(id), Uint8Array.from([0x01, 255, 255, 255, 255, 255, 255, 255]), ...inside);
const float = (n: number) => { const b = new Uint8Array(8); new DataView(b.buffer).setFloat64(0, n); return b; };
export function webm({ seconds, video, live, tag }: { seconds: number; video?: boolean; live?: boolean; tag?: string }) {
  const track = (type: number) => el([0xae], el([0xd7], be(type, 1)), el([0x83], be(type, 1))), cluster = (ms: number) => (live ? open : el)([0x1f, 0x43, 0xb6, 0x75], el([0xe7], be(ms, 4)), el([0xa3], Uint8Array.from([0x81, 0, 0, 0x80, 1, 2, 3])));
  return cat(el([0x1a, 0x45, 0xdf, 0xa3], el([0x42, 0x82], text('webm'))), (live ? open : el)([0x18, 0x53, 0x80, 0x67], el([0x15, 0x49, 0xa9, 0x66], el([0x2a, 0xd7, 0xb1], be(1000000, 3)), ...(live ? [] : [el([0x44, 0x89], float(seconds * 1000))]), ...(tag ? [el([0x7b, 0xa9], text(tag))] : [])),
    el([0x16, 0x54, 0xae, 0x6b], ...(video ? [track(1)] : []), track(2)), ...(tag ? [el([0x12, 0x54, 0xc3, 0x67], el([0x73, 0x73], text(tag)))] : []), cluster(0), cluster(seconds * 1000)));
}
const page = (granule: number, body: Uint8Array) => cat(text('OggS'), Uint8Array.from([0, 0]), le(granule, 8), be(0, 12), Uint8Array.from([1, body.length]), body);
export const ogg = (seconds: number, tag = '') => cat(page(0, cat(text('OpusHead'), be(1, 11))), ...(tag ? [page(0, cat(text('OpusTags'), le(4, 4), text('test'), le(1, 4), le(tag.length + 6, 4), text(`TITLE=${tag}`)))] : []), page(seconds * 48000, be(9, 60)));
/** Every page that carries a check number carries the right one (0: not set by `page` above). */
export function oggSound(b: Uint8Array): boolean {
  for (let at = 0; at < b.length;) { const n = b[at + 26], size = 27 + n + b.subarray(at + 27, at + 27 + n).reduce((s, x) => s + x, 0), p = b.slice(at, at + size), said = new DataView(p.buffer).getUint32(22, true); p.fill(0, 22, 26); let c = 0; for (const x of p) { c ^= x << 24; for (let i = 0; i < 8; i++) c = c & 0x80000000 ? (c << 1) ^ 0x04c11db7 : c << 1; } if (said && said !== c >>> 0) return false; if (!said && new TextDecoder().decode(p).includes('OpusTags')) return false; at += size; }
  return true;
}
export const id3 = (tag: string) => { const body = cat(text('TIT2'), be(tag.length + 1, 4), be(0, 3), text(tag)); return cat(text('ID3'), Uint8Array.from([3, 0, 0, 0, 0, body.length >> 7, body.length & 127]), body); };
export const wavTagged = (seconds: number, tag: string) => { const w = wav(seconds, 0.1); return cat(w.slice(0, 36), text('LIST'), le(tag.length + (tag.length % 2), 4), text(tag + (tag.length % 2 ? ' ' : '')), w.slice(36)); };
export const flac = (tag: string) => { const info = new Uint8Array(34); info[10] = 0x0a; info[11] = 0xc4; info[12] = 0x40; info[17] = 0x02; info[16] = 0x40; return cat(text('fLaC'), Uint8Array.from([0, 0, 0, 34]), info, Uint8Array.from([0x84, 0, 0, tag.length]), text(tag), be(5, 40)); };
/** 128 kbit, 44.1 kHz. */
export const mp3 = (seconds: number) => { const out = new Uint8Array(Math.round((seconds * 128000) / 8)); for (let at = 0; at + 417 <= out.length; at += 417) out.set([0xff, 0xfb, 0x90, 0x00], at); return out; };
export function jpeg(width: number, height: number, more: { exif?: string; comment?: string; behind?: string } = {}): Uint8Array<ArrayBuffer> {
  const seg = (marker: number, body: Uint8Array) => cat(Uint8Array.from([0xff, marker]), be(body.length + 2, 2), body);
  return cat(Uint8Array.from([0xff, 0xd8]), seg(0xe0, cat(text('JFIF\0'), be(1, 9))), ...(more.exif ? [seg(0xe1, text(`Exif\0\0${more.exif}`))] : []), ...(more.comment ? [seg(0xfe, text(more.comment))] : []),
    seg(0xc0, cat(be(8, 1), be(height, 2), be(width, 2), Uint8Array.from([1, 1, 0x11, 0]))), seg(0xda, Uint8Array.from([1, 1, 0, 0, 63, 0])), Uint8Array.from([1, 2, 0xff, 0x00, 3, 0xff, 0xd0, 4]), Uint8Array.from([0xff, 0xd9]), text(more.behind ?? ''));
}
