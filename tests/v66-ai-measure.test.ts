// V6.6 (10-V6.6-CHANGES 6.5, "Measure before choosing"): the counting of wrong words, wrong names and invented sentences is right. The measurement itself needs voices and keys and is NOT RUN here.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { describe, expect, test } from 'vitest';
import { countNames, countWords, inventedSentences, sameWords } from '../testing/v6/ai-measure/count';

const list = JSON.parse(readFileSync('testing/v6/ai-measure/notes.json', 'utf8')) as { children: string[]; same: string[][]; notes: { id: string; language: string; room: string; text: string; names: string[]; about: string[] }[] }, same = sameWords(list.same);
describe('the list', () => {
  const spoken = list.notes.filter(n => n.text);
  test('at least 30 notes to read, in the three kinds of speech, a third in a noisy room, and three of nobody speaking', () => { expect(spoken.length).toBeGreaterThanOrEqual(30); for (const l of ['en', 'hi', 'mixed']) expect(spoken.filter(n => n.language === l).length).toBeGreaterThanOrEqual(10); expect(spoken.filter(n => n.room === 'noisy').length).toBeGreaterThanOrEqual(10); expect(list.notes.length - spoken.length).toBe(3); expect(new Set(list.notes.map(n => n.id)).size).toBe(list.notes.length); });
  test('every name stands in its text, and every child it is about is one of the class', () => { for (const n of list.notes) { for (const x of n.names) expect(n.text, n.id).toContain(x); for (const c of n.about) expect(list.children, n.id).toContain(c); } });
});
describe('the counting', () => {
  test('capitals, stops, another script and a number as a figure are no mistakes', () => { expect(countWords('The class was good, three games.', 'the class was good 3 games', same).wrong).toBe(0); expect(countWords('आज की class अच्छी थी', 'आज की क्लास अच्छी थी।', same)).toEqual({ words: 5, wrong: 0, pairs: [] }); expect(countWords('Rehan ने practice की', 'रेहान ने प्रैक्टिस की', same).wrong).toBe(0); });
  test('changed, missing and added words', () => { const c = countWords('Rehan walked the whole beam', 'Rehan talked the beam today', same); expect(c).toMatchObject({ words: 5, wrong: 3 }); expect(c.pairs).toContain('walked → talked'); expect(countWords('', 'thank you all', same)).toMatchObject({ words: 0, wrong: 3 }); });
  test('names: found, also spelled another way; lost when it became another word', () => { expect(countNames(['Rehan', 'Ananya'], 'Rehaan helped Ananya')).toEqual({ names: 2, lost: [], asked: ['Rehan'] }); expect(countNames(['Aarav', 'Meera'], 'Arav helped Mira').asked).toEqual(['Aarav', 'Meera']); expect(countNames(['Kabir', 'Zoya'], 'Cabin helped soya')).toEqual({ names: 2, lost: ['Kabir', 'Zoya'], asked: [] }); expect(countNames(['Mira Iyer'], 'मीरा अय्यर ने सुना').lost).toEqual([]); });
  test('a sentence nobody said', () => { expect(inventedSentences('Good energy today. The beam walk worked.', 'Good energy today. Please like and subscribe. The beam walk worked.', same)).toEqual(['Please like and subscribe.']); expect(inventedSentences('', 'Thank you very much.', same)).toEqual(['Thank you very much.']); expect(inventedSentences('Good energy today', 'Good energy today', same)).toEqual([]); });
});
test('it stops after the chosen number of questions, and goes through another address when told so', async () => {
  const dir = mkdtempSync(`${tmpdir()}/relay-`), log = `${dir}/log`; writeFileSync(`${dir}/relay.mjs`, `import { appendFileSync } from 'node:fs'; export default async url => { appendFileSync(${JSON.stringify(log)}, url + '\\n'); return new Response('{}', { status: 429 }); };`);
  const run = (...more: string[]) => spawnSync('node', ['testing/v6/ai-measure/measure.mts', '--ask', '--only', 'sort', '--every', '0', '--service', 'groq', ...more], { encoding: 'utf8', env: { NODE_ENV: 'test', PATH: process.env.PATH!, GROQ_API_KEY: 'relay', GROQ_ZDR_CONFIRMED: 'yes', MEASURE_ANSWERS: `${dir}/answers/` } });
  const r = run('--through', `${dir}/relay.mjs`, '--most', '3'); expect(r.status, r.stderr).toBe(1); expect(readFileSync(log, 'utf8').trim().split('\n')).toEqual(Array(3).fill('https://api.groq.com/openai/v1/chat/completions')); expect(r.stdout).toMatch(/stopped after 3 questions/i);
});
test('voices and answers never get into the repository', () => { expect(readFileSync('testing/v6/ai-measure/.gitignore', 'utf8')).toMatch(/^voices\/$/m); expect(existsSync('testing/v6/ai-measure/read.html')).toBe(true); });
