// The four kinds of talk in the summary itself: only what is known as everyday coaching talk may leave or stand beside a child, and nothing is silent (docs/product/class-listener/CONTRACT.md, decisions 19 and 20).
import { describe, expect, it, vi } from 'vitest';
// The AI step stays in the code but is off (decision 19a); here it is tested as on.
vi.mock('../../../listener/summary/switch', () => ({ AI_OFF: null, DRAFTS_OFF: null }));
import { summarise } from '../../../listener/summary';
import type { ClassSummaryAnswer, ClassSummaryRequest, Line, Part, Summary } from '../../../listener/core/types';
import { gateWith, heard, info, noGate, unsourced } from './support';

const run = (...said: Parameters<typeof heard>) => summarise(info(), heard(...said), 'rules', noGate.gate), of = (s: Summary, part: Part): Line[] => s.lines.filter(l => l.part === part), brief = (s: Summary) => s.lines.map(l => [l.part, l.important, l.child, l.quote]);
const sentFor = async (...said: Parameters<typeof heard>) => { const w = gateWith({ ok: false, code: 'FULL' }), s = await summarise(info(), heard(...said), 'groq-feedback', w.gate); return { s, texts: w.seen.flatMap(r => r.passages.map(p => p.text)) }; };

describe('look: on top, never sent, no line about the child', () => {
  it.each<[string, string | null]>([['mira is lying there and not answering', 'Mira'], ['kabir ka paer mud gaya', null], ['she is still on the mat not moving', null], ['the beam is loose nobody get on it', null]])('%s', async (say, child) => {
    const w = heard(say, 'very good zoya straight legs'), g = gateWith({ ok: false, code: 'FULL' }), s = await summarise(info(), w, 'groq-feedback', g.gate);
    expect(of(s, 'important').map(l => [l.important, l.child, l.quote, l.by])).toEqual([[expect.stringMatching(/^(?:look|injury|safety)$/), child, say, 'rules']]); expect(unsourced(w, s.lines)).toEqual([]);
    expect(s.lines.filter(l => l.part !== 'important').map(l => l.child)).toEqual(['Zoya']); expect(g.seen[0].passages.map(p => p.text)).toEqual(['very good Child E straight legs']);
  });
  it('is called "look"', async () => { expect(brief(await run('mira is lying there and says nothing'))).toEqual([['important', 'look', 'Mira', 'mira is lying there and says nothing']]); });
  it('a child who does not answer is named as an injury (decision 23b: one strong fact)', async () => { expect(brief(await run('mira is lying there and not answering'))).toEqual([['important', 'injury', 'Mira', 'mira is lying there and not answering']]); });
  it('names a child only when nobody else can be meant', async () => { const s = await run('mira is with kabir and he is not answering'); expect(of(s, 'important').map(l => l.child)).toEqual([null]); });
  it('beside it in the same stretch nothing is sent and nothing stands in a draft, and its words are listed', async () => {
    const { s, texts } = await sentFor('Very good mira straight legs. She is lying there and not answering', 'kabir good balance'); expect(texts).toEqual(['Child B good balance']); expect(s.lines.filter(l => l.child === 'Mira' && l.part !== 'important')).toEqual([]);
    expect(s.dropped).toContainEqual(expect.objectContaining({ text: 'Very good mira straight legs.', why: 'not understood', from: expect.any(Number), to: expect.any(Number) }));
  });
  it('beside harm the other words are listed too, not lost', async () => { const s = await run('Very good mira straight legs. Kabir fell down'); expect(s.dropped.map(d => d.text)).toContain('Very good mira straight legs.'); });
  it('the same words again, and other words of the same moment, are one event (decision 23b)', async () => { const s = await run('mira is lying there and not answering', 'mira is lying there and not answering', 'mira is still not moving'); expect(of(s, 'important').map(l => l.utterances)).toEqual([['u1', 'u2', 'u3']]); });
});
describe('not understood: listed with its moment', () => {
  it.each(['mira glorbed the frimple', 'the wuggle was plinky for the zorp'])('%s', async say => {
    const w = heard(say, 'kabir good balance'), g = gateWith({ ok: false, code: 'FULL' }), s = await summarise(info(), w, 'groq-feedback', g.gate); expect(s.dropped).toEqual([{ text: say, why: 'not understood', from: w.utterances[0].from, to: w.utterances[0].to }]);
    expect(g.seen[0].passages).toHaveLength(1); expect(s.lines.filter(l => l.utterances.includes('u1'))).toEqual([]);
  });
  it('praise beside a word that may be a name', async () => { const s = await run('very good zoravar'); expect(s.dropped).toEqual([{ text: 'very good zoravar', why: 'not understood', from: expect.any(Number), to: expect.any(Number) }]); });
  it('a roll call is not sorted', async () => { const s = await run('mira', 'is kabir here'); expect(s.dropped).toEqual([]); expect(s.lines).toEqual([]); });
});
it('plain talk to a child is said about the child, whole, and no praise (decision 23a)', async () => { const { s, texts } = await sentFor('mira put your bottle there', 'kabir good balance'); expect(texts).toEqual(['Child A put your bottle there', 'Child B good balance']); expect(s.lines.filter(l => l.child === 'Mira').map(l => [l.part, l.quote])).toEqual([['child', 'mira put your bottle there']]); expect(s.dropped).toEqual([]); });
it('every stretch is somewhere: a line, a moment, the list, or everyday talk', async () => {
  const all = ['mira uske saath kahin chali gayi', 'very good kabir straight legs', 'mira glorbed the frimple', 'the beam is loose nobody get on it', 'put your bottles there'], s = await run(...all), found = (t: string) => s.lines.some(l => l.quote === t) || s.dropped.some(d => d.text === t); expect(all.filter(t => !found(t))).toEqual([]);
});
it('every line of the rules stays beside the lines of the AI, sent or not', async () => {
  const say = (r: ClassSummaryRequest): ClassSummaryAnswer => ({ ok: true, engine: 'groq-feedback', lines: [{ part: 'done', child: null, text: 'The class did the warm up.', quote: 'did the warm up', n: r.passages.find(p => /warm up/.test(p.text))!.n }], dropped: [], sent: 'x', ms: 1, left: 1 });
  const s = await summarise(info(), heard('we did the warm up today', /* decision 23d: a plan is no longer "done" */ 'now everyone start the cartwheel with zibble'), 'groq-feedback', gateWith(say).gate); expect(of(s, 'done').map(l => [l.by, l.utterances[0]])).toEqual([['rules', 'u1'], ['ai', 'u1'], ['rules', 'u2']]);
});
describe('structure (decision 20)', () => {
  it.each(['mira and kabir very good balance', 'mira aur kabir bahut accha kiya'])('several children: no class line, listed: %s', async say => { const { s, texts } = await sentFor(say, 'zoya good balance'); expect(s.lines.filter(l => l.utterances.includes('u1'))).toEqual([]); expect(s.dropped.map(d => d.text)).toContain(say); expect(texts).toEqual(['Child E good balance']); });
  it.each(['very good mira the second one was good too', 'very good mira the other one bend your knees', 'very good mira doosri wali bend your knees', 'very good mira she did it well', 'very good mira usne accha kiya'])('another person beside the name: no line about the child: %s', async say => { expect((await run(say)).lines.filter(l => l.child)).toEqual([]); });
  it('a parent draft holds praise only, from two moments', async () => { const s = await run('very good mira straight legs', 'mira phir se karo haath upar', 'mira good balance', 'kabir good balance', 'kabir bend your knees'); expect(of(s, 'parent').map(l => [l.child, l.utterances])).toEqual([['Mira', ['u1', 'u3']]]); expect(of(s, 'parent')[0].text).not.toMatch(/phir se/); });
  it.each(['accha mira', 'mira acche se karo', 'achha mira ab haath upar', 'mira acche se kiya'])('no praise: %s', async say => { expect(of(await run('mira good balance', say), 'parent')).toEqual([]); });
  it('a child line shows what was said, whatever the AI wrote', async () => {
    const s = await summarise(info(), heard('very good mira straight legs'), 'groq-feedback', gateWith({ ok: true, engine: 'groq-feedback', lines: [{ part: 'child', child: 'Child A', text: 'Child A kept her legs straight.', quote: 'very good Child A straight legs', n: 1 }], dropped: [], sent: 'x', ms: 1, left: 1 }).gate); expect(of(s, 'child').map(l => [l.text, l.quote])).toEqual([['very good mira straight legs', 'very good mira straight legs']]);
  });
});
