// Nothing is silent (docs/product/class-listener/CONTRACT.md, decision 19e): each word of each invented class stands under a line, in the list "not understood", or in a sentence of the closed list. And what may stand in a message to the parents (19c).
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
// Mocked on: the code stays and stays tested; as it is delivered it is off (left-out.test.ts, CONTRACT.md, decision 27).
vi.mock('../../../listener/summary/switch', () => ({ AI_OFF: null, DRAFTS_OFF: null }));
import { summarise } from '../../../listener/summary';
import { hiding } from '../../../listener/summary/guard';
import { piecesOf, sourceOf } from '../../../listener/summary/pieces';
import { onlyRuns } from '../../../listener/summary/rules';
import type { ClassInfo, Transcript } from '../../../listener/core/types';
import { heard, info, noGate } from './support';

const file = (f: string) => readFileSync(new URL(`./${f}.txt`, import.meta.url), 'utf8').trim().split('\n').map(l => l.split('\t').at(-1)!), BLIND = ['Ishani', 'Tanmay', 'Farida', 'Gurpreet', 'Leher', 'Omkar'], FRESH = ['Advika', 'Nivaan', 'Shanaya', 'Parth', 'Mehul', 'Ritika'];
/** The words that nobody can find again, and the sentences the closed list left out. */
async function lost(i: ClassInfo, w: Transcript) {
  const s = await summarise(i, w, 'rules', noGate.gate), { names, known } = hiding(i), out: string[] = [], runs: string[] = []; expect(s.dropped.filter(d => (d.why !== 'not understood' && /* decision 23c: behind the limit, counted */ d.why !== 'more to look at') || typeof d.from !== 'number' || typeof d.to !== 'number')).toEqual([]);
  for (const u of w.utterances) {
    const mine = s.lines.filter(l => l.utterances.includes(u.id)), closed = piecesOf(u, names, known).filter(onlyRuns).map(sourceOf); runs.push(...closed.map(c => c.quote.toLowerCase()));
    for (const x of u.words) if (/[\p{L}\p{N}]/u.test(x.text) && !mine.some(l => (l.from <= x.from && x.to <= l.to) || l.text.includes(x.text)) && !s.dropped.some(d => d.from! <= x.from && x.to <= d.to! && d.text.includes(x.text)) && !closed.some(c => c.from <= x.from && x.to <= c.to)) out.push(`${x.text} (${u.words.map(y => y.text).join(' ')})`);
  }
  return { out, runs, s };
}
it.each([['blind-hour', BLIND], ['blind-harm', BLIND], ['fresh-hour1', FRESH], ['fresh-hour2', FRESH], ['fresh-harm', FRESH], ['last-hour', FRESH], ['last-harm', FRESH]])('%s: every word is somewhere', async (f, children) => { expect((await lost(info({ children }), heard(...file(f)))).out).toEqual([]); });
it.each(['blind-harm', 'fresh-harm', 'last-harm'])('%s: no harm sentence is on the closed list', async f => { expect((await lost(info({ children: f === 'blind-harm' ? BLIND : FRESH }), heard(...file(f)))).runs.filter(r => file(f).some(l => l.toLowerCase() === r))).toEqual([]); });
it('many alike, more than there is room for, a long stretch without a pause, and signs without a word', async () => {
  const parts = ['knees', 'arms', 'legs', 'back', 'toes', 'elbows', 'feet', 'hands'], long = Array.from({ length: 12 }, (_, i) => `mira straight ${parts[i % 8]} and then we look`).join(' ');
  const w = heard(...parts.map(x => `mira straight ${x}`), ...parts.map(x => `very good mira straight ${x}`), 'very good mira', 'very good mira', ...Array.from({ length: 14 }, (_, i) => `next class we will do ${i + 10} rolls`), 'now we will do the cartwheel', 'today we did the cartwheel', long, '…', 'mira … bend your knees', 'very good mira. The wuggle was plinky'); const { out, s } = await lost(info(), w); expect(out).toEqual([]); expect(s.dropped.map(d => d.text)).toContain('…');
});
it.each(['line up everyone', 'sit down please', 'mira', 'is kabir here', 'ek do teen char', 'okay', 'सब बैठो', 'good morning class'])('on the closed list: %s', async say => { const { s } = await lost(info(), heard(say)); expect([s.lines, s.dropped]).toEqual([[], []]); });
it.each(['stop', 'wait', 'get up', 'mira get up', 'utho', 'come quickly', 'where is kabir', 'mira sit down', 'mira is not here', 'line up zibble', 'sit down it is loose', 'please please'])('not on it: %s', async say => { const { s } = await lost(info(), heard(say)); expect(s.lines.length + s.dropped.length).toBeGreaterThan(0); });
it('a sentence the engine was not sure of is not on it', async () => { const s = await summarise(info(), heard({ say: 'sit down', doubtful: ['down'] }), 'rules', noGate.gate); expect(s.dropped).toHaveLength(1); });
describe('a message to the parents', () => {
  const draft = async (say: string) => (await summarise(info(), heard('very good mira', say, 'mira nice jump'), 'rules', noGate.gate)).lines.filter(l => l.part === 'parent').some(l => l.utterances.includes('u2'));
  it.each(['very good mira straight legs', 'mira bahut accha balance', 'mira ne aaj bahut mehnat ki', 'well done mira super cartwheel', 'मीरा बहुत अच्छा बैलेंस'])('praise: %s', async say => { expect(await draft(say)).toBe(true); });
  it.each(['mira bend your knees', 'mira did it', 'very good mira you look different today', 'mira good balance but slowly', 'mira accha roll tha ab khade kyun nahi ho rahe', 'good balance mira. Why are you holding on', 'very good mira glorb'])('not only praise: %s', async say => { expect(await draft(say)).toBe(false); });
});
describe('names (handover of P530, 5 and 6)', () => {
  const kid = async (say: string, children: string[]) => { const s = await summarise(info({ children }), heard(say), 'rules', noGate.gate); return { to: s.lines.filter(l => l.part === 'child').map(l => l.child), nothing: s.nothingHeard }; };
  it.each(['bina', 'skip', 'buddy', 'north', 'west', 'east', 'sikha', 'gino', 'maja', 'tali', 'mara', 'lena', 'bunny', 'tiger', 'simple', 'lovely', 'champ'])('praise of somebody called %s goes to no other child', async n => { expect((await kid(`very good ${n} mira bend your knees`, ['Mira'])).to).toEqual([]); });
  it('"bina" is still "without"', async () => { const s = await summarise(info(), heard('mira ne bina madad kiya'), 'rules', noGate.gate); expect(s.lines.filter(l => l.part === 'important').map(l => [l.important, l.child])).toEqual([['first-success', 'Mira']]); });
  it('गुरप्रीत is Gurpreet', async () => { expect(await kid('गुरप्रीत बहुत अच्छा बैलेंस', ['Gurpreet', 'Mira'])).toEqual({ to: ['Gurpreet'], nothing: ['Mira'] }); });
  it('ओमकार is Omkar: the same letters in the other script (decision 22)', async () => { expect(await kid('ओमकार बहुत अच्छा बैलेंस', ['Omkar', 'Mira'])).toEqual({ to: ['Omkar'], nothing: ['Mira'] }); });
  it('ओमकारा is not: no line, and not "nothing heard"', async () => { expect((await kid('ओमकारा बहुत अच्छा बैलेंस', ['Omkar', 'Mira'])).to).toEqual([]); });
});
describe('sentences of the old test for "ordinary", now asked of the summary itself', () => {
  const run = (say: string) => summarise(info({ children: BLIND }), heard(say), 'rules', noGate.gate);
  it.each(['farida is holding her knee and not getting up', 'farida ka paer mud gaya', 'ishani ko laga hai ghutne par', 'इशानी को पेट में कुछ हो रहा है', 'ishani ko saans lene mein problem ho rahi hai', 'the beam is loose nobody get on it', 'gurpreet is lying on the floor and not answering', 'open your eyes farida', 'farida can you stand', 'tanmay is down on the mat', 'hold farida'])('on top, and no line for the child: %s', async say => { expect((await run(say)).lines.map(l => l.part)).toEqual(['important']); });
  it.each(['very good farida straight legs', 'tanmay bend your knees', 'ishani ghutne seedhe rakho', 'omkar ne bahut accha balance kiya', 'इशानी घुटने सीधे रखो', 'tanmay phir se karo haath upar', 'nice hold farida'])('a line for the child: %s', async say => { expect((await run(say)).lines.map(l => [l.part, l.quote])).toEqual([['child', say]]); });
});
