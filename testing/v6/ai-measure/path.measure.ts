// The whole way of a spoken note, as the app goes it: sound -> review-words -> review-sort or the phone's fixed rules -> lines on a child. README.md beside this file. Not part of `npm run check`: vitest.path.mts names it.
//   PATH_WAY=local   the functions' own handlers run here; needs their settings (keys, zero retention confirmed, REVIEW_WORDS_AI=on)
//   PATH_WAY=live    the deployed functions, as an invented coach: PATH_URL, PATH_KEY (the public key), PATH_TOKEN (the coach's sign-in), PATH_ACADEMY
//   PATH_SORT=yes    review-sort too; without it the fixed rules, as in the app while review-sort is off
//   PATH_MOST=60 (questions in one run)   PATH_EVERY=3 (seconds between two)   PATH_ONLY=gu,en01 (beginnings of note ids)   PATH_THROUGH=./relay.mjs (used instead of fetch)
// What was answered stands in answers/ and is not asked again. Nothing is ever printed about a key.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';
import type { SortAnswer, WordsAnswer } from '../../../src/contracts/reviewAi';
import { prepare } from '../../../src/v6/review/prepare';
import { createReviewSort } from '../../../supabase/functions/review-sort/handler';
import { createReviewWords } from '../../../supabase/functions/review-words/handler';
import type { Deps } from '../../../supabase/functions/_shared/review/http';
import { countWords, sameWords } from './count';
import { scoreNote, table, type Row } from './score';

type Note = { id: string; language: string; room: string; text: string; names: string[]; about: string[] };
const env = process.env, here = 'testing/v6/ai-measure/', list = JSON.parse(readFileSync(`${here}notes.json`, 'utf8')) as { children: string[]; same: string[][]; notes: Note[] }, more = JSON.parse(readFileSync(`${here}notes-path.json`, 'utf8')) as { notes: Note[] }, same = sameWords(list.same);
const academy = env.PATH_ACADEMY ?? '00000000-0000-4000-8000-000000000001', idOf = (i: number) => `00000000-0000-4000-9000-${String(i + 1).padStart(12, '0')}`, children = list.children.map((name, i) => ({ id: idOf(i), name })), nameOf = (id: string) => children.find(c => c.id === id)?.name ?? id;
const live = env.PATH_WAY === 'live', withSort = env.PATH_SORT === 'yes', most = Number(env.PATH_MOST ?? 60), every = Number(env.PATH_EVERY ?? 3) * 1000, only = env.PATH_ONLY?.split(','), kept = `${here}answers/path-${env.PATH_NAME ?? env.PATH_WAY}/`;
test('the whole way', { timeout: 3_600_000 }, async () => {
  mkdirSync(kept, { recursive: true }); const send: typeof fetch = env.PATH_THROUGH ? (await import(/* @vite-ignore */ resolve(env.PATH_THROUGH))).default : fetch;
  const deps: Deps = { env, fetch: send, verifyUser: async () => ({ id: academy }), coach: async () => new Set(children.map(c => c.id)), names: async () => children.map(c => ({ id: c.id, names: [c.name] })), reserve: async () => 'ok' };
  const local = { words: createReviewWords(deps), sort: createReviewSort(deps) }; let asked = 0;
  const ask = async <T,>(job: 'words' | 'sort', name: string, body: FormData | string): Promise<{ answer?: T; code?: string; ms: number }> => {
    const at = `${kept}${job}-${name}.json`; if (existsSync(at)) return JSON.parse(readFileSync(at, 'utf8'));
    if (++asked > most) return { code: 'NOT_ASKED', ms: 0 }; await new Promise(ok => setTimeout(ok, every)); const from = Date.now();
    const init = { method: 'POST', body, headers: { Authorization: `Bearer ${env.PATH_TOKEN ?? 'local'}`, ...(live && { apikey: env.PATH_KEY ?? '' }), ...(typeof body === 'string' && { 'Content-Type': 'application/json' }) } };
    const r = live ? await send(`${env.PATH_URL}/functions/v1/review-${job}`, init) : await local[job](new Request(`https://local.invalid/review-${job}`, init)), b = await r.json().catch(() => null), out = r.ok ? { answer: b as T, ms: Date.now() - from } : { code: String(b?.code ?? b?.error ?? r.status), ms: Date.now() - from };
    if (r.ok || out.code === 'NO_WORDS') writeFileSync(at, JSON.stringify(out)); return out;
  };
  const rows: Row[] = [], voices = existsSync(`${here}voices`) ? readdirSync(`${here}voices`).sort() : [];
  for (const file of voices) {
    const id = file.split(/[_.]/)[0], note = [...list.notes, ...more.notes].find(n => n.id === id); if (!note || (only && !only.some(o => id.startsWith(o)))) continue; let wordsMs = 0, sortMs = 0, code = '';
    const got = await prepare({ academy, sounds: [{ id, seconds: 10, sound: new Blob([readFileSync(`${here}voices/${file}`)], { type: 'audio/wav' }), fromFile: false }], typed: '', way: 'said', coach: 'Asha Rao',
      facts: { children, everyone: [], activities: [{ key: 'a', name: 'Beam walk' }, { key: 'b', name: 'Colour mixing' }], done: [], skills: ['Balance', 'Fine motor', 'Blending', 'Listening', 'First touch'], pack: null, topic: null, course: null, month: null, week: null, lesson: null } as unknown as Parameters<typeof prepare>[0]['facts'] }, {
      online: () => true,
      async words(a, sound) { const form = new FormData(); form.append('academy', a); form.append('audio', sound, 'review'); const r = await ask<WordsAnswer>('words', id, form); wordsMs += r.ms; if (!r.answer) { code = r.code!; throw Object.assign(new Error(), { code: r.code }); } return r.answer; },
      async sort(q) { if (!withSort) throw new Error('off'); const r = await ask<SortAnswer>('sort', id, JSON.stringify(q)); sortMs = r.ms; if (!r.answer) { code = `sort ${r.code}`; throw new Error(); } return r.answer; } });
    const heard = 'problem' in got ? '' : got.words; rows.push({ id, language: note.language, room: note.room, said: note.text, heard, code: 'problem' in got && !(got.problem === 'empty') ? code || got.problem : code, ms: wordsMs + sortMs, ...countWords(note.text, heard, same), ...scoreNote(note.about, 'problem' in got ? [] : got.lines, nameOf) });
  }
  const text = table(rows, `${live ? 'live functions' : 'local handlers'}, ${withSort ? 'review-sort' : 'fixed rules'}`); writeFileSync(`${kept}result-${withSort ? 'sort' : 'rules'}.md`, text); console.log(`${text.split('## Every note')[0]}\nQuestions asked now: ${Math.min(asked, most)}. Lines to read: ${kept}result-${withSort ? 'sort' : 'rules'}.md`); expect(rows.length).toBeGreaterThan(0);
});
