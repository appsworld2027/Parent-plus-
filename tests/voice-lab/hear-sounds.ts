// Invented sound for the tests of the words tab: tones and pauses, never a voice.
export function wavOf(s: Int16Array): Uint8Array {
  const b = new Uint8Array(44 + s.length * 2), v = new DataView(b.buffer), text = (at: number, t: string) => [...t].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); v.setUint32(4, 36 + s.length * 2, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, s.length * 2, true);
  s.forEach((x, i) => v.setInt16(44 + i * 2, x, true)); return b;
}
/** Stretches of [seconds, loudness 0 to 1]. */
export function tone(parts: [number, number][]): Float32Array {
  const out: number[] = []; for (const [seconds, loud] of parts) for (let i = 0; i < seconds * 16000; i++) out.push(loud * Math.sin(i / 7)); return Float32Array.from(out);
}
export const spoken = (parts: [number, number][]): Uint8Array => wavOf(Int16Array.from(tone(parts), x => Math.round(x * 32767)));
