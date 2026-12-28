// The sound of a review or a moment: is it one, how long is it, is there anything in it, and which of the words that came back were really said (10-V6.6-CHANGES 6.5).
// Judged by what is in the file. A video is told apart, so that no video leaves by this door.
import type { WordsAnswer } from './contract.ts';

export type Kind = 'webm' | 'mp4' | 'ogg' | 'mp3' | 'wav' | 'flac';
export type Sound = { kind: Kind; video: boolean; /** Null when the file does not say. */ seconds: number | null };
export const MIME: Record<Kind, string> = { webm: 'audio/webm', mp4: 'audio/mp4', ogg: 'audio/ogg', mp3: 'audio/mpeg', wav: 'audio/wav', flac: 'audio/flac' };
const latin = (b: Uint8Array, from: number, n: number) => String.fromCharCode(...b.subarray(from, from + n));
const num = (b: Uint8Array, from: number, n: number) => { let v = 0; for (let i = 0; i < n; i++) v = v * 256 + (b[from + i] ?? 0); return v; };

function mp4(b: Uint8Array): Sound | null {
  const tracks: string[] = []; let seconds: number | null = null;
  const walk = (from: number, to: number, deep: number) => {
    for (let at = from; at + 8 <= to && deep < 6;) {
      const type = latin(b, at + 4, 4); let size = num(b, at, 4), head = 8; if (size === 1) { size = num(b, at + 8, 8); head = 16; } if (size === 0) size = to - at; if (size < head) return;
      const end = Math.min(to, at + size), body = at + head;
      if (type === 'moov' || type === 'trak' || type === 'mdia') walk(body, end, deep + 1);
      else if (type === 'hdlr') tracks.push(latin(b, body + 8, 4));
      else if (type === 'mvhd') { const long = b[body] === 1, scale = num(b, body + (long ? 20 : 12), 4), length = num(b, body + (long ? 24 : 16), long ? 8 : 4); if (scale && length && length / scale < 1e6) seconds = length / scale; }
      at += size;
    }
  };
  walk(0, b.length, 0); const video = tracks.includes('vide');
  return video || tracks.includes('soun') ? { kind: 'mp4', video, seconds } : null;
}
/** Of a webm only the headers are read: the boxes that hold others are stepped into, everything else is stepped over. */
function webm(b: Uint8Array): Sound | null {
  const INTO = new Set([0x18538067, 0x1654ae6b, 0xae, 0x1549a966, 0x1f43b675]); let video = false, audio = false, scale = 1e6, length: number | null = null, last = 0;
  for (let at = 0; at < b.length;) {
    const lead = b[at], idSize = lead >= 0x80 ? 1 : lead >= 0x40 ? 2 : lead >= 0x20 ? 3 : lead >= 0x10 ? 4 : 0; if (!idSize) break; const id = num(b, at, idSize); at += idSize;
    const first = b[at]; if (!first) break; const n = Math.clz32(first) - 23; let size = first & (0xff >> n), open = size === (0xff >> n); for (let i = 1; i < n; i++) { size = size * 256 + (b[at + i] ?? 0); open &&= b[at + i] === 0xff; } at += n;
    if (INTO.has(id)) continue; if (open) break;
    if (id === 0x83) { video ||= b[at] === 1; audio ||= b[at] === 2; } else if (id === 0x2ad7b1) scale = num(b, at, size) || scale; else if (id === 0xe7) last = Math.max(last, num(b, at, Math.min(size, 8)));
    else if (id === 0x4489 && (size === 4 || size === 8) && at + size <= b.length) { const v = new DataView(b.buffer, b.byteOffset + at, size); length = size === 8 ? v.getFloat64(0) : v.getFloat32(0); }
    at += size;
  }
  const ticks = length && Number.isFinite(length) && length > 0 ? Math.max(length, last) : last;
  return video || audio ? { kind: 'webm', video, seconds: ticks ? (ticks * scale) / 1e9 : null } : null;
}
function ogg(b: Uint8Array): Sound | null {
  const head = latin(b, 0, 4096), opus = head.includes('OpusHead'), vorbis = head.indexOf('\x01vorbis'), video = head.includes('\x80theora'); if (!opus && vorbis < 0 && !video) return null;
  const rate = opus ? 48000 : vorbis > 0 ? num(b.slice(vorbis + 12, vorbis + 16).reverse(), 0, 4) : 0; let at = b.length - 14; while (at > 0 && !(b[at] === 0x4f && b[at + 1] === 0x67 && b[at + 2] === 0x67 && b[at + 3] === 0x53)) at--;
  const samples = num(b.slice(at + 6, at + 14).reverse(), 0, 8); return { kind: 'ogg', video, seconds: rate && samples < 2 ** 50 ? samples / rate : null };
}
type Pcm = { rate: number; channels: number; from: number; to: number; plain: boolean };
function pcm(b: Uint8Array): Pcm | null {
  const v = new DataView(b.buffer, b.byteOffset, b.length); let rate = 0, channels = 0, width = 0, plain = false;
  for (let at = 12; at + 8 <= b.length;) {
    const type = latin(b, at, 4), size = v.getUint32(at + 4, true), body = at + 8;
    if (type === 'fmt ' && body + 16 <= b.length) { channels = v.getUint16(body + 2, true); rate = v.getUint32(body + 4, true); width = v.getUint16(body + 14, true); plain = v.getUint16(body, true) === 1 && width === 16; }
    if (type === 'data') return rate && channels && width ? { rate: (rate * channels * width) / 16, channels, from: body, to: Math.min(b.length, body + size), plain } : null;
    at = body + size + (size % 2);
  }
  return null;
}
const KBIT = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], KBIT_2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160], RATE = [44100, 48000, 32000];
function mp3(b: Uint8Array): Sound | null {
  let at = latin(b, 0, 3) === 'ID3' ? 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | (b[9] & 127)) : 0; const until = Math.min(b.length - 4, at + 8192);
  for (; at < until; at++) {
    if (b[at] !== 0xff || (b[at + 1] & 0xe0) !== 0xe0) continue; const version = (b[at + 1] >> 3) & 3, layer = (b[at + 1] >> 1) & 3, kbit = (version === 3 ? KBIT : KBIT_2)[b[at + 2] >> 4], rate = RATE[(b[at + 2] >> 2) & 3] / (version === 3 ? 1 : version === 2 ? 2 : 4); if (layer !== 1 || version === 1 || !kbit || !rate) continue;
    const head = latin(b, at, 200), x = Math.max(head.indexOf('Xing'), head.indexOf('Info')); if (x > 0 && b[at + x + 7] & 1) return { kind: 'mp3', video: false, seconds: (num(b, at + x + 8, 4) * (version === 3 ? 1152 : 576)) / rate };
    return { kind: 'mp3', video: false, seconds: ((b.length - at) * 8) / (kbit * 1000) };
  }
  return null;
}
/** Null: this is no sound. */
export function lookAtSound(b: Uint8Array): Sound | null {
  if (b.length < 12) return null; const start = latin(b, 0, 4);
  if (latin(b, 4, 4) === 'ftyp') return mp4(b);
  if (num(b, 0, 4) === 0x1a45dfa3) return webm(b);
  if (start === 'OggS') return ogg(b);
  if (start === 'RIFF' && latin(b, 8, 4) === 'WAVE') { const p = pcm(b); return p && { kind: 'wav', video: false, seconds: (p.to - p.from) / 2 / p.rate }; }
  if (start === 'fLaC') { const rate = num(b, 18, 3) >> 4, samples = (b[21] & 15) * 2 ** 32 + num(b, 22, 4); return { kind: 'flac', video: false, seconds: rate && samples ? samples / rate : null }; }
  return mp3(b);
}

/** Quieter than this is nobody speaking, also not far away (about -50 dB). A noisy room is louder: there the service's own ear for speech decides. */
const QUIET = 0.003, STEP = 0.03, KEEP = 0.25;
/** Whisper writes sentences into silence. Where the sound can be read without a decoder (WAV), silences over a second are left out before anything is sent. `at`: the second in the recording for a second in what is sent. */
export function withoutSilence(b: Uint8Array): { silent: true } | { silent: false; bytes: Uint8Array; at(second: number): number } {
  const p = latin(b, 0, 4) === 'RIFF' ? pcm(b) : null, same = { silent: false as const, bytes: b, at: (s: number) => s }; if (!p?.plain) return same;
  const v = new DataView(b.buffer, b.byteOffset, b.length), size = Math.max(1, Math.round((p.rate / p.channels) * STEP)) * p.channels, frames = Math.floor((p.to - p.from) / 2 / size), loud: boolean[] = [];
  for (let f = 0; f < frames; f++) { let sum = 0; for (let i = 0; i < size; i++) sum += (v.getInt16(p.from + (f * size + i) * 2, true) / 32768) ** 2; loud.push(Math.sqrt(sum / size) > QUIET); }
  if (loud.filter(Boolean).length * STEP < 0.2) return { silent: true };
  const pad = Math.round(KEEP / STEP), runs: [number, number][] = [];
  loud.forEach((l, f) => { if (!l) return; const from = Math.max(0, f - pad), to = Math.min(frames, f + pad + 1), last = runs[runs.length - 1]; if (last && from - last[1] < Math.round((1 - 2 * KEEP) / STEP)) last[1] = Math.max(last[1], to); else runs.push([from, to]); });
  const kept = runs.reduce((n, [f, t]) => n + t - f, 0); if (kept >= frames - 1) return same;
  const out = new Uint8Array(44 + kept * size * 2), o = new DataView(out.buffer); out.set(b.subarray(0, 4)); out.set(new TextEncoder().encode('WAVEfmt '), 8); out.set(new TextEncoder().encode('data'), 36);
  o.setUint32(4, out.length - 8, true); o.setUint32(16, 16, true); o.setUint16(20, 1, true); o.setUint16(22, p.channels, true); o.setUint32(24, p.rate / p.channels, true); o.setUint32(28, p.rate * 2, true); o.setUint16(32, p.channels * 2, true); o.setUint16(34, 16, true); o.setUint32(40, out.length - 44, true);
  let at = 44; for (const [f, t] of runs) { out.set(b.subarray(p.from + f * size * 2, p.from + t * size * 2), at); at += (t - f) * size * 2; }
  const step = size / p.rate;
  return { silent: false, bytes: out, at(second) { let f = Math.max(0, second / step); for (const [a, z] of runs) { if (f < z - a) return (a + f) * step; f -= z - a; } return runs[runs.length - 1][1] * step; } };
}

/** What a service heard, in one form: how sure it is (average log probability), how likely nobody spoke, how often it repeats itself. */
export type Piece = { start: number; text: string; noSpeech: number | null; sure: number | null; repeats: number | null };
/** What Whisper learned from the ends of films, and writes where nobody speaks. */
const FROM_FILMS = /^(?:thanks?(?: you)?(?: so much| very much)? for (?:watching|listening)|(?:please |and |don['’]?t forget to )*(?:like|share|subscribe)\b.*|(?:sub(?:title|bed)s?|captions?|transcri(?:bed|ption)) by\b.*|.*\bamara\.org\b.*|see you (?:in the )?next (?:video|time)|(?:music|applause|laughter|silence|blank_audio|संगीत)|.*(?:सब्सक्राइब|देखने के लिए धन्यवाद).*)$/i, ONLY_IF_MORE = /^(?:thank you|thanks|you|bye|bye bye|okay|ok|hmm|uh|धन्यवाद|शुक्रिया)$/i;
const plain = (t: string) => t.replace(/[^\p{L}\p{M}\p{N}\s.'’_]/gu, ' ').replace(/\s+/g, ' ').replace(/^[\s.]+|[\s.]+$/g, '');
export function cleanWords(pieces: readonly Piece[]): WordsAnswer {
  const parts: WordsAnswer['parts'] = [];
  for (const p of pieces) {
    const text = p.text.replace(/\s+/g, ' ').trim(), bare = plain(text); if (!/\p{L}/u.test(bare) || FROM_FILMS.test(bare)) continue;
    if ((p.noSpeech ?? 0) > 0.6 && (p.sure ?? 0) < -0.5) continue; if ((p.sure ?? 0) < -1.2 || (p.repeats ?? 0) > 2.6) continue;
    if (parts.length && plain(parts[parts.length - 1].text) === bare) continue;
    parts.push({ at: Math.max(0, Math.floor(p.start)), text });
  }
  return parts.every(p => ONLY_IF_MORE.test(plain(p.text))) ? { text: '', parts: [] } : { text: parts.map(p => p.text).join(' '), parts };
}
