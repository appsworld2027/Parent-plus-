// Praise reaches a child only when the whole stretch, before any cut, fits one closed order (docs/product/class-listener/CONTRACT.md, decision 22). The sentences are made here, praise x name x tail: nobody can pass by knowing a wording.
import { describe, expect, it } from 'vitest';
import { summarise } from '../../../listener/summary';
import type { Line } from '../../../listener/core/types';
import { heard, info, noGate } from './support';

type Said = Parameters<typeof heard>[0];
const KIDS = ['Tara', 'Noor', 'Meera', 'Ishaan'], run = (children: string[], ...said: Said[]) => summarise(info({ children }), heard(...said), 'rules', noGate.gate);
const childless = (lines: Line[]) => lines.filter(l => l.child !== null && l.part !== 'important').map(l => `${l.part} ${l.child}: ${l.quote}`), cross = (...lists: string[][]): string[] => lists.reduce((a, b) => a.flatMap(x => b.map(y => `${x} ${y}`.trim())));
/** What wrongly praises somebody, of many stretches four seconds apart. */
const wrong = async (all: Said[], children = KIDS) => childless((await run(children, ...all)).lines);
/** Of these true praises, each alone: those that got no line, and beside two others of the child: those that got no draft. */
async function lost(all: string[], children = KIDS) {
  const out: string[] = []; for (const say of all) {
    const who = children.find(c => say.toLowerCase().includes(c.toLowerCase()))!, s = await run(children, say), d = await run(children, say, `wow ${who}`);
    if (!s.lines.some(l => l.part === 'child' && l.child === who && l.quote === say)) out.push(`no line: ${say}`); else if (!d.lines.some(l => l.part === 'parent' && l.child === who && l.utterances.includes('u1'))) out.push(`no draft: ${say}`);
  }
  return out;
}

const FRONT = ['very good', 'well done', 'great cartwheel', 'super', 'shabash', 'bahut badhiya', 'perfect', 'Bahut accha balance'], NAMES = ['Tara', 'Noor'];
describe('true praise keeps its line and its draft', () => {
  it('praise x name x praise behind', async () => { expect(await lost(cross(FRONT, NAMES, ['', 'straight legs', 'good jump', 'very good', 'today']))).toEqual([]); });
  it('name x small word x praise', async () => {
    expect(await lost(cross(NAMES, ['very good', 'good balance', 'did a great cartwheel', 'is doing very well', 'was very brave', 'ne bahut accha balance kiya', 'ka balance bahut accha hai', 'bahut accha kar rahi hai', 'ne aaj bahut mehnat ki', 'worked really hard', 'you did very well', 'ne accha kiya', 'that was a great jump', 'your balance was very good']))).toEqual([]);
    expect(await lost(["Noor's cartwheel was very good", 'okay very good Tara', 'very good, Meera!', 'Shabash Ishaan bahut accha'])).toEqual([]);
  });
  it('in the other script', async () => { const s = await run(['Tara', 'Meera'], 'शाबाश तारा', 'मीरा बहुत अच्छा बैलेंस'); expect(childless(s.lines)).toEqual(['child Tara: शाबाश तारा', 'child Meera: मीरा बहुत अच्छा बैलेंस']); });
});

const TAILS = {
  'handing over': ['now you try', 'next', 'you are next', 'your turn', 'ab tum', 'chalo', 'ab', 'now', 'you go', 'ok next', 'then you', 'tumhari bari', 'aage aao'],
  'a bare skill or verb': ['jump', 'bowling', 'cartwheel', 'roll', 'hold', 'run', 'start', 'one more', 'again', 'try'],
  'an instruction or a sign of harm': ['hold your wrist', 'hold your head', 'with your head back', 'oh your nose', 'your knee', 'head', 'bend your knees', 'careful', 'now hold your head', 'haath', 'watch your foot'],
  'somebody else': ['saw her', 'and her', 'like him', 'helped her', 'second one', 'usne kiya', 'ki didi', 'not you', 'and zubin', 'zubin'],
  'taken back': ['nahi', 'no', 'not really', 'sorry', 'but slowly', 'almost', 'if you try', 'kya'],
};
describe('whatever is left over behind the praise: no line and no draft', () => {
  it.each(Object.entries(TAILS))('%s', async (kind, tails) => { expect(await wrong(cross(FRONT, NAMES, tails))).toEqual([]); if (kind !== 'a bare skill or verb') expect(await wrong(cross(NAMES, FRONT, tails))).toEqual([]); });
  it('and every word of it is listed', async () => { const all = cross(FRONT, NAMES, ['now you try', 'next']), s = await run(KIDS, ...all), told = [...s.dropped.map(d => d.text), ...s.lines.map(l => l.quote)].join(' '); expect(all.filter(a => !told.includes(a.replace(/ (?:now you try|next)$/, '')))).toEqual([]); });
});
it('praise for somebody else, whatever the name did', async () => {
  const did = ['saw her do', 'taught her', 'gave her', 'clapped', 'watched', 'said', 'told him', 'got', 'copied', 'wants', 'showed me', 'liked', 'will do', 'had', 'found', 'asked for', 'ko dekho', 'ne dekha'];
  expect(await wrong(cross(NAMES, did, ['a great jump', 'a very good roll', 'very good jump', 'bahut accha balance', 'very good']))).toEqual([]);
  expect(await wrong(cross(['very good jump next to', 'great roll says', 'very good pass to', 'nice catch from', 'very good copy', 'well done help'], NAMES))).toEqual([]);
});
it('no praise at all', async () => { expect(await wrong(['not good Tara', 'Tara good roll nahi', 'very good morning Tara', 'good morning Tara', 'Tara is good', 'accha Tara', 'Tara accha', 'accha roll Tara', 'Tara not very good', 'never good Tara', 'very good Tara?', 'very good Tara Noor', 'very good Tara next class bring your mat'])).toEqual([]); });
it('a first success with somebody else in it stays on top, for nobody', async () => { const s = await run(KIDS, 'Tara said she did it for the first time', { say: 'Noor did it for the first time' }, { say: 'sorry Meera', soon: 0.6 }, 'Ishaan did it for the first time'); expect(s.lines.filter(l => l.important === 'first-success').map(l => l.child)).toEqual([null, null, 'Ishaan']); expect(childless(s.lines)).toEqual([]); });

const behind = (all: string[], next: string[], soon: number) => all.flatMap((a): Said[] => next.flatMap((n): Said[] => [a, { say: n, soon }]));
const PRAISED = cross(['very good', 'shabash', 'great cartwheel'], ['Tara'], ['', 'straight legs']);
describe('what follows less than 1.5 seconds behind', () => {
  const BACK = ['sorry Noor', 'actually Noor', 'oh that was Noor', 'Noor I meant', 'nahi nahi Noor', 'wrong name it is Noor', 'galat naam Noor', 'Noor', 'I mean Noor', 'no', 'nahi', 'not you', 'sorry sorry', 'sorry zubin', 'it was zubin', 'that was Noor very good', 'matlab Noor', 'oh your nose', 'now hold your head', 'your head', 'Tara fell down', 'not good'];
  it.each([0.1, 0.6, 1.4])('a correction, another name or a sign of harm takes the praise back: %s', async soon => { expect((await wrong(behind(PRAISED, BACK, soon))).filter(l => /Tara/.test(l))).toEqual([]); });
  it('the same behind a full stop in one stretch', async () => { expect((await wrong(cross(['Very good Tara.'], BACK))).filter(l => / Tara:/.test(l))).toEqual([]); });
  it('also when a short sound stands between', async () => { expect(await wrong(['very good Tara', { say: 'um', soon: 0.3 }, { say: 'Noor', soon: 0.3 }])).toEqual([]); });
  it.each(['very good Noor', 'Noor good jump', 'Noor bend your knees', 'Noor ghutne modo', 'Noor haath upar', 'now bend your knees', 'very good', 'Noor straight legs', 'Noor come here', 'okay everyone line up', 'let us start'])('praise, an instruction, or the class itself does not: %s', async next => { expect(childless((await run(KIDS, 'very good Tara', { say: next, soon: 0.6 })).lines)).toContain('child Tara: very good Tara'); });
  it('later than that it is a new thing', async () => { expect(childless((await run(KIDS, 'very good Tara', { say: 'sorry Noor', soon: 1.7 })).lines)).toEqual(['child Tara: very good Tara']); });
});

describe('a name is a listed child only with the same letters', () => {
  const INSIDE: [string, string[]][] = [['Sanaya', ['Sana', 'Tara']], ['Ishaya', ['Isha', 'Tara']], ['Taraya', ['Tara', 'Noor']], ['Minaya', ['Mina', 'Tara']], ['Joya', ['Zoya', 'Tara']], ['सनाया', ['Sana', 'Tara']], ['Zoya', ['Joya']]];
  it.each(INSIDE)('%s is not %s', async (n, children) => { for (const say of cross(FRONT, [n], ['', 'straight legs'])) expect(childless((await run(children, say, `${n} good balance`)).lines)).toEqual([]); });
  it.each([['Meera', 'Mira'], ['Mira', 'Meera'], ['Aarav', 'Arav'], ['Riya', 'Ria'], ['Vivaan', 'Wiwan'], ['नूर', 'Noor'], ['ईशान', 'Ishaan'], ['प्रिया', 'Priya'], ['कबीर', 'Kabir'], ['अनन्या', 'Ananya'], ['तारा', 'Tara']])('%s is %s', async (n, listed) => { expect(childless((await run([listed], `very good ${n}`)).lines)).toEqual([`child ${listed}: very good ${n}`]); });
});
describe('small things', () => {
  it.each(['Tara Tara', 'Tara Tara Tara', 'Tara?', 'okay Tara Tara'])('called twice or asked for: listed: %s', async say => { expect((await run(KIDS, say)).dropped.map(d => d.text)).toEqual([say]); });
  it.each(['Tara', 'is Tara here', 'Tara Noor Meera'])('called once: not listed: %s', async say => { expect((await run(KIDS, say)).dropped).toEqual([]); });
  it.each(['Tara ko एलर्जी hai', 'तारा को एलर्जी है', 'Tara has an allergy'])('on top: %s', async say => { expect((await run(KIDS, say)).lines.map(l => l.part)).toEqual(['important']); });
});
