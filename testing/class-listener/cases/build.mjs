#!/usr/bin/env node
// Makes words.json from talk.txt (README.md beside this file). The same text gives the same times, always.
//   node build.mjs            writes every class
//   node build.mjs --read <class>   prints the text with the number and minute of each utterance
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), VOICE = { c: 'coach', o: 'other', u: 'unsure', '-': null };
const cs = n => Math.round(n * 100) / 100;
/** 0 to 1, always the same for the same number. */
const wobble = n => { const x = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };

export function read(text, classId) {
  let seconds = 0, engine = 'shruti'; const items = []; let extra = 0;
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim(); if (!line || line.startsWith('#')) return;
    const bad = why => { throw new Error(`${classId}/talk.txt:${i + 1}: ${why}: ${line}`); };
    if (line.startsWith('@seconds ')) { seconds = Number(line.slice(9)); return; }
    if (line.startsWith('@engine ')) { engine = line.slice(8).trim(); return; }
    if (/^\+\d+$/.test(line)) { extra += Number(line); return; }
    const gap = line.match(/^gap (\d+) (.+)$/); if (gap) { items.push({ gap: Number(gap[1]), why: gap[2] }); return; }
    const said = line.match(/^([cou-]) (.+)$/); if (!said) bad('not a line of the format');
    const words = said[2].trim().split(/\s+/).map(w => ({ text: w.replace(/^~/, ''), doubtful: w.startsWith('~') }));
    if (words.some(w => !w.text)) bad('an empty word');
    items.push({ voice: VOICE[said[1]], words, extra }); extra = 0;
  });
  const said = items.filter(x => x.words);
  const long = w => 0.13 + 0.045 * Math.min(10, [...w.text].length);
  const talk = said.reduce((n, u) => n + u.words.reduce((m, w) => m + long(w), 0), 0), fixed = items.reduce((n, x) => n + (x.gap ?? x.extra), 0);
  const free = seconds - talk - fixed - 1, share = said.reduce((n, _, i) => n + 0.4 + wobble(i + 1), 0);
  if (free < said.length * 0.35) throw new Error(`${classId}: ${Math.round(talk + fixed)} s of talk and pauses do not fit into ${seconds} s`);
  let at = 0; const utterances = [], gaps = [];
  items.forEach(x => {
    if (x.gap) { gaps.push({ from: cs(at), to: cs(at + x.gap), why: x.why }); at += x.gap; return; }
    const n = utterances.length + 1; at += x.extra + free * (0.4 + wobble(n)) / share;
    const from = cs(at), words = x.words.map(w => { const start = cs(at); at += long(w); return { text: w.text, from: start, to: cs(at), score: null, doubtful: w.doubtful }; });
    utterances.push({ id: `u${n}`, from, to: cs(at), words, voice: x.voice });
  });
  return { classId, engine, runsAs: 'invented', stays: 'phone', from: 0, to: seconds, utterances, ms: 0, gaps };
}
/** One utterance a line, so that a change can be read. */
export const write = t => JSON.stringify({ ...t, utterances: '%' }).replace('"%"', () => `[\n${t.utterances.map(u => JSON.stringify(u)).join(',\n')}\n]`) + '\n';
export const classes = () => readdirSync(HERE, { withFileTypes: true }).filter(d => d.isDirectory() && existsSync(join(HERE, d.name, 'talk.txt'))).map(d => d.name).sort();
export const made = id => read(readFileSync(join(HERE, id, 'talk.txt'), 'utf8'), id);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--read') for (const u of made(process.argv[3]).utterances) console.log(`${u.id} ${Math.floor(u.from / 60)}:${String(Math.floor(u.from % 60)).padStart(2, '0')} ${u.voice?.[0] ?? '-'} ${u.words.map(w => (w.doubtful ? '~' : '') + w.text).join(' ')}`);
  else for (const id of classes()) { const t = made(id); writeFileSync(join(HERE, id, 'words.json'), write(t)); console.log(id, t.utterances.length, 'utterances', t.utterances.reduce((n, u) => n + u.words.length, 0), 'words', t.to / 60, 'minutes'); }
}
