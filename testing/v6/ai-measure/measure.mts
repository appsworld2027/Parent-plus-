// The measurement of 10-V6.6-CHANGES 6.5: how well each service hears and sorts invented class notes read by adults. How to run it: README.md beside this file. It goes the way of the functions themselves: the same services, questions and checks.
//   node testing/v6/ai-measure/measure.mts               what is there and what is missing; asks nobody
//   node testing/v6/ai-measure/measure.mts --stand-in    the whole way with the stand-in; asks nobody
//   node testing/v6/ai-measure/measure.mts --ask         asks every service whose key is there AND whose zero data retention is confirmed (CLOUDFLARE_ZDR_CONFIRMED=yes, GROQ_ZDR_CONFIRMED=yes)
//   --only words | sort     --service cloudflare | groq     --every 7   seconds between two questions to one service
//   --most 20   stop after so many questions to each service: the live app shares Groq's limit of the day
//   --through ./relay.mjs   a module whose default export is used instead of fetch(url, init): for a relay that stands beside the secrets. The key settings then hold any word, and the relay puts the real key in
// An answer is kept in answers/ and not asked again, so a full service can be continued the next day. Exit: 0 measured, 1 not everything was answered, 2 not started.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LIMITS, type SortAnswer, type SortRequest, type WordsAnswer } from '../../../supabase/functions/_shared/review/contract.ts';
import { hearHindi, mayAsk, think, type Service } from '../../../supabase/functions/_shared/review/services.ts';
import { prepareSort } from '../../../supabase/functions/_shared/review/sort.ts';
import { cleanWords, lookAtSound, withoutSilence } from '../../../supabase/functions/_shared/review/sound.ts';
import { countNames, countWords, inventedSentences, sameWords } from './count.ts';

type Note = { id: string; language: string; room: string; text: string; names: string[]; about: string[] };
const here = new URL('./', import.meta.url), file = (p: string) => new URL(p, here), args = process.argv.slice(2), value = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const list = JSON.parse(readFileSync(file('notes.json'), 'utf8')) as { children: string[]; same: string[][]; notes: Note[] }, same = sameWords(list.same), byId = new Map(list.notes.map(n => [n.id, n]));
const standIn = args.includes('--stand-in'), services: Service[] = standIn ? ['stand-in'] : (['cloudflare', 'groq'] as const).filter(s => mayAsk(process.env, s) && (value('--service') ?? s) === s), most = Number(value('--most') ?? Infinity), through = value('--through'), send: typeof fetch = through ? (await import(pathToFileURL(resolve(through)).href)).default : fetch, every = standIn ? 0 : Number(value('--every') ?? 7) * 1000, only = value('--only');
const voices = existsSync(file('voices')) ? readdirSync(file('voices')).filter(f => byId.has(f.split(/[_.]/)[0]) && /\.(webm|m4a|mp4|ogg|mp3|wav|flac)$/i.test(f)).sort() : [];
const read = new Set(voices.map(f => f.split(/[_.]/)[0])), missing = list.notes.filter(n => !read.has(n.id)).map(n => n.id);
console.log(`Recordings: ${voices.length}. Notes nobody has read yet: ${missing.join(' ') || 'none'}.\nServices that may be asked: ${services.join(', ') || 'none (a key, or the confirmation of zero data retention, is missing)'}.`);
if (!standIn && !args.includes('--ask')) process.exit(0);
if (!services.length) process.exit(2);
const answers = process.env.MEASURE_ANSWERS ? pathToFileURL(resolve(process.env.MEASURE_ANSWERS) + '/') : file('answers/'); mkdirSync(answers, { recursive: true });
const wait = (ms: number) => new Promise(ok => setTimeout(ok, ms)); let open = 0; const count = new Map<Service, number>();
/** Asks once and keeps the answer; null when there is none. The service's own fault text is never shown. */
async function asked<T>(service: Service, name: string, ask: () => Promise<T>): Promise<T | null> {
  const at = new URL(`${encodeURIComponent(name)}.json`, answers); if (existsSync(at)) return JSON.parse(readFileSync(at, 'utf8')) as T;
  const n = (count.get(service) ?? 0) + 1; count.set(service, n); if (n > most) { open++; if (n === most + 1) console.log(`  ${service}: stopped after ${most} questions, run again for the rest`); return null; }
  await wait(every); try { const a = await ask(); if (!standIn) writeFileSync(at, JSON.stringify(a, null, 1)); return a; } catch (e) { open++; console.log(`  ${name}: ${(e as { kind?: string }).kind === 'full' ? 'full, try again later' : 'no answer'}`); return null; }
}
const share = (n: number, of: number) => (of ? `${n} of ${of} (${Math.round((1000 * n) / of) / 10} %)` : '-'), signal = () => AbortSignal.timeout(40_000);

async function words(service: Service): Promise<string[]> {
  const rows: { note: Note; words: number; wrong: number; names: number; lost: string[]; asked: string[]; invented: string[]; pairs: string[]; file: string }[] = [];
  for (const f of voices) {
    const note = byId.get(f.split(/[_.]/)[0])!, bytes = new Uint8Array(readFileSync(file(`voices/${f}`))), sound = lookAtSound(bytes); if (!sound || sound.video || bytes.length > LIMITS.audioBytes) { open++; console.log(`  ${f}: review-words would refuse this file`); continue; }
    const loud = withoutSilence(bytes), a: WordsAnswer | null = loud.silent ? { text: '', parts: [] } : await asked(service, `words-${service}-${f}`, async () => cleanWords(await hearHindi(process.env, [service], loud.bytes, sound.kind, signal(), 40_000, async () => true, send))); if (!a) continue;
    rows.push({ note, file: f, ...countWords(note.text, a.text, same), ...countNames(note.names, a.text), invented: inventedSentences(note.text, a.text, same) });
  }
  const line = (what: string, r: typeof rows) => { const spoken = r.filter(x => x.note.text), sum = (n: (x: (typeof rows)[number]) => number, l = r) => l.reduce((s, x) => s + n(x), 0); return `| ${service} | ${what} | ${r.length} | ${share(sum(x => x.wrong, spoken), sum(x => x.words, spoken))} | ${share(sum(x => x.lost.length), sum(x => x.names))} | ${share(sum(x => x.asked.length), sum(x => x.names))} | ${sum(x => x.invented.length)} |`; };
  const out = [line('all', rows), ...['en', 'hi', 'mixed', 'none'].map(l => line({ en: 'Indian English', hi: 'Hindi', mixed: 'mixed', none: 'nobody speaks' }[l]!, rows.filter(r => r.note.language === l))), line('noisy room', rows.filter(r => r.note.room === 'noisy' && r.note.text))];
  details.push(...rows.filter(r => r.wrong || r.lost.length || r.asked.length || r.invented.length).map(r => `- ${service}, ${r.file}: ${[r.pairs.join('; '), r.lost.length ? `names lost: ${r.lost.join(', ')}` : '', r.asked.length ? `another spelling: ${r.asked.join(', ')}` : '', r.invented.length ? `nobody said: ${r.invented.join(' ')}` : ''].filter(Boolean).join('. ')}`)); return out;
}
async function sort(service: Service): Promise<string> {
  const children = list.children.map((n, i) => ({ id: `c${i}`, names: [n] })), told = (id: string) => list.children[Number(id.slice(1))]; let asks = 0, answered = 0, lines = 0, dropped = 0, wrongChild = 0, named = 0, found = 0, slow = 0;
  for (const note of list.notes.filter(n => n.text)) {
    const request: SortRequest = { academy: '', words: note.text, way: 'said', children, activities: [{ key: 'a', name: 'Beam walk' }, { key: 'b', name: 'Colour mixing' }], skills: ['Balance', 'Fine motor', 'Blending', 'Listening', 'First touch'] }, p = prepareSort(request); if (!p.question) continue; asks++;
    const from = Date.now(), kept = await asked(service, `sort-${service}-${note.id}`, async () => ({ raw: await Promise.all(p.questions.map(q => think(process.env, [service], q, [], signal(), 40_000, send))), ms: Date.now() - from })); if (!kept) continue; const a: SortAnswer | null = p.checkAll(kept.raw as unknown[]); if (!a) { open++; continue; } answered++; if (kept.ms - every > 13_000) slow++;
    const mine = a.lines.filter(l => !l.safety), raw = (kept.raw as { lines: unknown[] }[]).reduce((n, x) => n + x.lines.length, 0), about = new Set(mine.flatMap(l => (l.student ? [told(l.student)] : l.ask.length === 1 ? [told(l.ask[0])] : [])));
    lines += mine.length; dropped += Math.max(0, raw - mine.length); wrongChild += [...about].filter(c => !note.about.includes(c)).length; named += note.about.length; found += note.about.filter(c => about.has(c)).length; if (raw > mine.length) details.push(`- ${service}, sorting ${note.id}: ${raw - mine.length} dropped by the checks`);
  }
  return `| ${service} | ${share(answered, asks)} | ${lines} | ${dropped} | ${share(found, named)} | ${wrongChild} | ${slow} |`;
}
const details: string[] = [], got = await Promise.all(services.map(async s => ({ words: only === 'sort' ? [] : await words(s), sort: only === 'words' ? '' : await sort(s) })));
const result = [`# Measurement, ${new Date().toISOString().slice(0, 10)}${standIn ? ' — STAND-IN, says nothing about a service' : ''}`, '', `${voices.length} recordings, ${open} questions without an answer.`, '', '## Sound to words', '', '| Service | Speech | Recordings | Wrong words | Names lost | Names in another spelling (the coach is asked) | Sentences nobody said |', '|---|---|---|---|---|---|---|', ...got.flatMap(g => g.words), '',
  '## Words to lines (the written text, not the recordings)', '', '| Service | Notes answered | Lines kept | Lines dropped by the checks | Children found | Lines on a wrong child | Slower than 13 seconds |', '|---|---|---|---|---|---|---|', ...got.map(g => g.sort).filter(Boolean), '', '## For a person to look at', '', ...details, ''].join('\n');
if (standIn) console.log(result); else { const at = new URL(`result-${new Date().toISOString().slice(0, 10)}.md`, answers); writeFileSync(at, result); console.log(`${result}\nWritten to ${fileURLToPath(at)}`); }
process.exit(open ? 1 : 0);
