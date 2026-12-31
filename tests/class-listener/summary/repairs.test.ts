// Praise taken back in the next stretch, who was named, and lines of the AI beside those of the rules (CONTRACT.md, decisions 18, 20, 22, 23c and 24). Invented sentences; none of them stands in a counted class.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../../listener/summary/switch', () => ({ AI_OFF: null, DRAFTS_OFF: null }));
import { PERHAPS, summarise } from '../../../listener/summary';
import type { ClassSummaryAnswer, ClassSummaryRequest } from '../../../listener/core/types';
import { gateWith, heard, info, noGate, unsourced } from './support';

const LIST = ['Mira', 'Kabir', 'Khushi', 'Dev'];
type Said = Parameters<typeof heard>;
const run = (...said: Said) => summarise(info({ children: LIST }), heard(...said), 'rules', noGate.gate);

describe('taken back in the next stretch, later than 1.5 seconds', () => {
  const PRAISE = 'very good mira straight legs', FIRST = 'mira did the cartwheel for the first time', BACK = ['no no that does not count', 'arre nahi haath laga tha', 'sorry not yet', 'wait no that was wrong', 'that was not right', 'mira nahi galat tha', 'no mira not like that', 'oh wait not mira kabir'];
  it.each(BACK.flatMap(b => [1.7, 2.5, 3.8].map(soon => [b, soon] as const)))('praise goes, and its words are listed: %s, %s s', async (say, soon) => { const s = await run(PRAISE, { say, soon }); expect(s.lines.filter(l => l.child)).toEqual([]); expect(s.dropped.map(d => d.text)).toContain(PRAISE); });
  it.each(BACK.flatMap(b => [0.6, 2.5].map(soon => [b, soon] as const)))('a first success goes: %s, %s s', async (say, soon) => { const s = await run(FIRST, { say, soon }); expect(s.lines.filter(l => l.child || l.important === 'first-success')).toEqual([]); expect(s.dropped.map(d => d.text)).toContain(FIRST); });
  it('also behind an "ok"', async () => { expect((await run(PRAISE, { say: 'ok', soon: 1.6 }, { say: 'no that was not right', soon: 1 })).lines).toEqual([]); });
  it('it is no evidence for a parent draft', async () => { expect((await run(PRAISE, { say: 'no that was not right', soon: 2.5 }, 'mira good balance')).lines.map(l => l.part)).toEqual(['child']); });
  it.each(['no kabir bend your knees', 'kabir bend your knees', 'bend your knees', 'very good kabir', 'the wire is not safe'])('a new thing by then, the praise stands: %s', async say => { expect((await run(PRAISE, { say, soon: 2.5 })).lines.filter(l => l.child === 'Mira').map(l => l.quote)).toEqual([PRAISE]); });
  // Decision 26a: a refusal said to the whole group counts like any other; before, this praise stood.
  it('words for everybody that begin with a refusal take the praise', async () => { expect((await run(PRAISE, { say: 'not so fast everyone', soon: 2.5 })).lines.filter(l => l.child === 'Mira')).toEqual([]); });
  it('after the next breath it stands, and what is no praise stands all along', async () => {
    expect((await run(PRAISE, { say: 'no that was not right', soon: 4.5 })).lines.filter(l => l.child === 'Mira')).toHaveLength(1);
    // Decision 26a: the whole window counts, so words for everybody in between no longer save the praise; behind the window it stands.
    const later = (soon: number) => run(PRAISE, { say: 'now everyone drink water', soon: 1.6 }, { say: 'no that was not right', soon }); expect((await later(0.5)).lines.filter(l => l.child === 'Mira')).toEqual([]); expect((await later(1.5)).lines.filter(l => l.child === 'Mira')).toHaveLength(1);
    expect((await run('mira keep your legs straight', { say: 'no that was not right', soon: 2.5 })).lines.filter(l => l.child === 'Mira')).toHaveLength(1);
  });
});

describe('moved to another child in the next stretch: a missing line is allowed, a wrong child never', () => {
  const KIDS = ['Tarini', 'Ishaan', 'Nivedita'], PRAISE = 'very good tarini straight legs', FIRST = 'tarini did the cartwheel for the first time', of = (...said: Said) => summarise(info({ children: KIDS }), heard(...said), 'rules', noGate.gate);
  const MOVED = ['sorry i meant ishaan', 'nahi matlab wo ishaan tha', 'i mean nivedita', 'sorry not you ishaan', 'galat naam ishaan tha', 'no that was ishaan', 'नहीं मतलब ईशान', 'nahi ishaan', 'sorry ishaan', 'ishaan', 'wo to ishaan tha', 'it was ishaan', 'ishaan ko bol raha hoon'], cases = MOVED.flatMap(say => [1, 2.5, 3.9].map(soon => [say, soon] as const));
  it.each(cases)('no praise and no draft: %s, %s s', async (say, soon) => { const s = await of(PRAISE, { say, soon }, 'tarini good balance'); expect(s.lines.filter(l => l.child === 'Tarini').map(l => [l.part, l.child, l.quote])).toEqual([['child', 'Tarini', 'tarini good balance']]); expect(s.dropped.map(d => d.text)).toContain(PRAISE); });
  it.each(cases)('no first success of the first child: %s, %s s', async (say, soon) => { expect((await of(FIRST, { say, soon })).lines.filter(l => l.child === 'Tarini')).toEqual([]); });
  it.each(MOVED)('five seconds later the praise stands: %s', async say => { expect((await of(PRAISE, { say, soon: 5 })).lines.filter(l => l.child === 'Tarini').map(l => l.quote)).toEqual([PRAISE]); });
  it.each(['very good ishaan', 'ishaan bend your knees', 'no ishaan bend your knees'])('closed praise or a plain instruction for the other child takes nothing: %s', async say => { expect((await of(PRAISE, { say, soon: 2.5 })).lines.filter(l => l.child === 'Tarini').map(l => l.quote)).toEqual([PRAISE]); });
  it.each(['no ishaan very good balance', 'sorry i meant ishaan bend your knees', 'sorry i meant ishaan good balance'])('praise behind a refusal, or a longer correction, still moves it: %s', async say => { expect((await of(PRAISE, { say, soon: 2.5 })).lines.filter(l => l.child === 'Tarini')).toEqual([]); });
  it('nor may an AI write it, in any part', async () => {
    for (const first of [PRAISE, FIRST]) for (const [say, soon] of cases) { const w = gateWith(r => ({ ok: true, engine: 'groq-feedback', lines: r.passages.flatMap(p => (['child', 'parent', 'next', 'worked', 'done'] as const).flatMap(part => ['Child A', null].map(child => ({ part, child, text: p.text, quote: p.text, n: p.n })))), dropped: [], sent: 'x', ms: 1, left: 1 })); const s = await summarise(info({ children: KIDS }), heard(first, { say, soon }, 'tarini good balance'), 'groq-feedback', w.gate); expect(s.lines.filter(l => l.part !== 'important' && l.utterances.includes('u1')), `${say} ${soon}`).toEqual([]); }
  });
});

describe('"nothing heard about" and the moments that are shown', () => {
  it.each([['help dev is not breathing', 'Dev'], ['oh no khushi look at the blood', 'Khushi'], ['careful khushi the wire is hanging', 'Khushi']])('a name that is a word too: %s', async (say, who) => { const s = await run(say); expect(s.lines.map(l => [l.part, l.child, l.text])).toEqual([['important', null, say]]); expect(s.nothingHeard).toEqual(LIST.filter(n => n !== who)); });
  it('a name the engine was not sure of', async () => { const s = await run({ say: 'mira fell down', doubtful: ['mira'] }); expect(s.lines.map(l => [l.important, l.child])).toEqual([['injury', null]]); expect(s.nothingHeard).not.toContain('Mira'); });
  it('a name that is only most likely hers: it is read in the moment, so she is not on the list', async () => { const s = await summarise(info({ children: ['Omkar', 'Mira'] }), heard({ say: 'ओमकारा गिर गया', doubtful: ['ओमकारा'] }), 'rules', noGate.gate); expect(s.lines.map(l => [l.part, l.child])).toEqual([['important', null]]); expect(s.nothingHeard).toEqual(['Mira']); });
  it('only the moments that are shown count, not those behind "more to look at"', async () => {
    const say = 'careful khushi look at the wire', s = await run(...Array.from({ length: 12 }, (_, i) => ({ say: `kabir is bleeding from finger ${i}`, soon: 22 })), { say, soon: 25 }); expect(s.dropped.filter(d => d.text === say).map(d => d.why)).toEqual(['more to look at']); expect(s.nothingHeard).toContain('Khushi'); expect((await run(say)).nothingHeard).not.toContain('Khushi');
  });
  it('outside a moment the word is still only "perhaps", also when a moment names the child', async () => { const s = await run('mujhe bahut khushi hui'), t = await run('mujhe bahut khushi hui', 'careful khushi the wire is hanging'); expect(s.nothingHeard).toContain('Khushi'); for (const x of [s, t]) expect(x.dropped.map(d => d.why)).toEqual([`${PERHAPS}Khushi`]); expect(t.nothingHeard).not.toContain('Khushi'); });
});

describe('a line of the AI is added, it never replaces one of the rules', () => {
  type Raw = Extract<ClassSummaryAnswer, { ok: true }>['lines'][number];
  const asked = (words: ReturnType<typeof heard>, say: (r: ClassSummaryRequest) => Raw[]) => summarise(info({ children: LIST }), words, 'groq-feedback', gateWith(r => ({ ok: true, engine: 'groq-feedback', lines: say(r), dropped: [], sent: 'x', ms: 1, left: 1 })).gate);
  const n = (r: ClassSummaryRequest, t: RegExp) => r.passages.find(p => t.test(p.text))!, same = (s: Awaited<ReturnType<typeof run>>) => s.lines.filter(l => l.by === 'rules').map(({ id: _id, ...l }) => l);
  const CLASS = heard('very good mira straight legs', 'mira keep your eyes on the target', 'we did the warm up today', 'aaj humne cartwheel kiya', 'everybody did the balance beam very well', 'mira good balance');
  it('every line of the rules stays, byte for byte', async () => {
    const rules = await summarise(info({ children: LIST }), CLASS, 'rules', noGate.gate), s = await asked(CLASS, r => [{ part: 'done', child: null, text: 'The class did the warm up.', quote: 'did the warm up', n: n(r, /warm up/).n }, { part: 'child', child: 'Child A', text: 'Child A kept her legs straight.', quote: 'Child A straight legs', n: n(r, /straight legs/).n }]);
    expect(rules.lines.filter(l => l.child === 'Mira' && l.part === 'child')).toHaveLength(3); expect(rules.lines.some(l => l.part === 'parent')).toBe(true); expect(same(s)).toEqual(same(rules)); expect(s.lines.filter(l => l.by === 'ai').map(l => l.quote).sort()).toEqual(['did the warm up', 'mira straight legs']); expect(unsourced(CLASS, s.lines)).toEqual([]);
  });
  it('the same words stand once, as the line of the rules, and the note tells the truth', async () => {
    const s = await asked(CLASS, r => { const p = n(r, /straight legs/); return [{ part: 'child', child: 'Child A', text: 'Child A kept her legs straight.', quote: p.text, n: p.n }]; }); expect(s.lines.filter(l => l.quote === 'very good mira straight legs' && l.part === 'child').map(l => l.by)).toEqual(['rules']); expect(s.lines.some(l => l.by === 'ai')).toBe(false); expect(s.note).toMatch(/added nothing/);
  });
  it('the limit of a part holds back the AI, not the rules', async () => {
    const four = ['very good mira straight legs', 'mira keep your eyes on the target', 'mira good balance', 'mira bend your knees'], line = (r: ClassSummaryRequest): Raw[] => [{ part: 'child', child: 'Child A', text: 'Child A was asked to bend her knees.', quote: 'Child A bend your', n: n(r, /bend your knees/).n }];
    const child = async (say: string[]) => (await asked(heard(...say), line)).lines.filter(l => l.part === 'child').map(l => l.by), rules = async (say: string[]) => (await run(...say)).lines.filter(l => l.part === 'child').length;
    expect(await rules(four)).toBe(4); expect(await child(four)).toEqual(['rules', 'rules', 'rules', 'rules']); expect(await child(four.slice(1)), 'with room for one more it is shown').toEqual(['rules', 'rules', 'rules', 'ai']);
  });
  it('after an answer that was cut off as well', async () => { const { CLASS_CUT } = await import('../../../supabase/functions/_shared/voice-lab/class'), rules = await summarise(info({ children: LIST }), CLASS, 'rules', noGate.gate), s = await summarise(info({ children: LIST }), CLASS, 'groq-feedback', gateWith(r => ({ ok: true, engine: 'groq-feedback', lines: [{ part: 'done', child: null, text: 'The class did the warm up.', quote: 'did the warm up', n: n(r, /warm up/).n }], dropped: [{ text: '', why: CLASS_CUT }], sent: 'x', ms: 1, left: 1 })).gate); expect(same(s)).toEqual(same(rules)); expect(s.note).toMatch(/cut off/); });
});
