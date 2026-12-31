// The sounds of the journey "voice": two computer voices that read invented sentences, made anew each time and never kept in Git. Needs flite, espeak-ng and ffmpeg.
// Measured with the app's own model on 31 Dec 2026: the "coach" (flite, kal16) is alike to itself by 0.72 to 0.90, the other (espeak-ng, Annie) to the coach by -0.09 to -0.03; the app asks for 0.40 to 0.49 and says "other" under 0.08 to 0.12.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** What Voice.tsx asks the coach to read. */
const SENTENCES = ['Good evening everyone, please make a line and listen to me.', 'Aaj hum forward roll karenge, dhyan se dekho aur phir try karo.', 'Slowly bend your knees, keep your back straight and look ahead.'];
const CLASS = ['Keep your eyes on the wall in front of you, stretch your arms to the side, and take five small steps along the beam.', 'Before we finish today I want to see the cartwheel once again from each side of the room, so please put the mats next to each other.'];
export const RATE = 16_000, still = (/** @type {number} */ seconds) => Buffer.alloc(Math.round(seconds * RATE) * 2);

/** PCM16, one channel, 16 kHz. @param {string} dir @param {'coach' | 'other'} voice @param {string} text */
function say(dir, voice, text) {
  const raw = join(dir, 'raw.wav');
  if (voice === 'coach') execFileSync('flite', ['-voice', 'kal16', '-t', text, '-o', raw]); else execFileSync('espeak-ng', ['-v', 'en-us+Annie', '-s', '150', '-w', raw, text]);
  return execFileSync('ffmpeg', ['-v', 'error', '-i', raw, '-af', 'volume=0.6', '-f', 's16le', '-ac', '1', '-ar', String(RATE), 'pipe:1'], { maxBuffer: 1 << 26 });
}
/** @param {string} file @param {Buffer} pcm */
export function wav(file, pcm) {
  const head = Buffer.alloc(44); head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22);
  head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(pcm.length, 40); writeFileSync(file, Buffer.concat([head, pcm]));
}
/** coach0 to coach2, other2, class.wav and class.json, in a new folder. After each comes a long silence, because the app plays a file again from its start when it ends. @returns {string} the folder */
export function makeSounds() {
  const dir = mkdtempSync(join(tmpdir(), 'voice-'));
  SENTENCES.forEach((text, i) => wav(join(dir, `coach${i}.wav`), Buffer.concat([still(0.5), say(dir, 'coach', text), still(14)])));
  wav(join(dir, 'other2.wav'), Buffer.concat([still(0.5), say(dir, 'other', SENTENCES[2] ?? ''), still(14)]));
  const parts = [still(1)], said = /** @type {{ from: number, to: number, voice: string }[]} */ ([]); let at = 1;
  for (const text of CLASS) for (const voice of /** @type {const} */ (['coach', 'other'])) { const s = say(dir, voice, text), seconds = s.length / 2 / RATE; said.push({ from: Math.round(at * 100) / 100, to: Math.round((at + seconds) * 100) / 100, voice }); parts.push(s, still(1.5)); at += seconds + 1.5; }
  wav(join(dir, 'class.wav'), Buffer.concat([...parts, still(30)])); writeFileSync(join(dir, 'class.json'), JSON.stringify(said));
  return dir;
}
