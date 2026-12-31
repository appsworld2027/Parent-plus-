// The recordings of testing/v6/ai-measure/voices.py (computer voices, invented names), as an engine on the phone gets them: 16 kHz, one channel, 16 bits.
// Each note alone ("note"), and notes one after another with pauses of 0.7 to 6 s in the same room ("class"). Same input, same output.  node sounds.mts <folder for the result> [turns: 1 2]
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
import { Resampler, toInts } from '../../../../admin/voice-lab/record/resample.ts';
const V = 'testing/v6/ai-measure', RATE = 16000, out = process.argv[2], turns = process.argv.length > 3 ? process.argv.slice(3).map(Number) : [1, 2]; mkdirSync(out, { recursive: true });
type Note = { id: string; language: string; room: string; text: string };
const notes: Note[] = ['notes.json', 'notes-path.json'].flatMap(f => JSON.parse(readFileSync(`${V}/${f}`, 'utf8')).notes), files = readdirSync(`${V}/voices`);
const wav = (f: string) => { const b = readFileSync(f), x = new Float32Array((b.length - 44) >> 1); for (let i = 0; i < x.length; i++) x[i] = b.readInt16LE(44 + 2 * i) / 32768; const r = new Resampler(b.readUInt32LE(24)); return Int16Array.from(toInts([r.push(x), r.flush()].flatMap(p => Array.from(p as ArrayLike<number>)))); };
const sound = new Map(notes.map(n => [n.id, wav(join(V, 'voices', files.find(f => f.startsWith(`${n.id}_`))!))]));
const random = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const told = (l: string) => (l === 'en' || l === 'hi' ? l : 'mixed'), list: object[] = [];
const keep = (id: string, kind: string, language: string, room: string, s: Int16Array, inside: { id: string; text: string; from: number; to: number }[]) => { writeFileSync(join(out, `${id}.pcm`), Buffer.from(s.buffer, s.byteOffset, s.byteLength)); list.push({ id, kind, language, room, told: told(language), seconds: s.length / RATE, notes: inside }); };
for (const n of notes) if (n.language !== 'gu') { const s = sound.get(n.id)!; keep(n.id, 'note', n.language, n.room, s, n.text ? [{ id: n.id, text: n.text, from: 0, to: s.length / RATE }] : []); }
const rooms = notes.filter(n => n.language === 'none' && n.room === 'noisy').map(n => sound.get(n.id)!);
for (const language of ['en', 'hi', 'mixed']) for (const room of ['quiet', 'noisy']) for (const turn of turns) {
  const r = random(turn * 100 + language.length * 10 + room.length), order = notes.filter(n => n.language === language && n.room === room).map(n => ({ n, k: r() })).sort((a, b) => a.k - b.k).map(x => x.n), parts: Int16Array[] = [], inside = []; let at = 0;
  const pause = () => { const long = Math.round((0.7 + r() ** 2 * 5.3) * RATE), gym = rooms[turn % rooms.length], from = Math.floor(r() * (gym.length - long)); const p = room === 'noisy' ? gym.slice(from, from + long) : Int16Array.from({ length: long }, () => Math.round((r() - 0.5) * 30)); parts.push(p); at += p.length; };
  for (const n of order) { pause(); const s = sound.get(n.id)!; inside.push({ id: n.id, text: n.text, from: at / RATE, to: (at + s.length) / RATE }); parts.push(s); at += s.length; } pause();
  const all = new Int16Array(at); let to = 0; for (const p of parts) { all.set(p, to); to += p.length; } keep(`${language}-${room}-${turn}`, 'class', language, room, all, inside);
}
writeFileSync(join(out, 'list.json'), JSON.stringify(list)); console.log(`${list.length} sounds, ${Math.round(list.reduce((n: number, x: any) => n + x.seconds, 0))} s`);
