// The summary with an AI: only its lines that hold against the words on the phone come through, and without it the rules answer.
import { describe, expect, it, vi } from 'vitest';
// The AI step stays in the code but is off (decision 19a); here it is tested as on.
vi.mock('../../../listener/summary/switch', () => ({ AI_OFF: null, DRAFTS_OFF: null }));
import { summarise } from '../../../listener/summary';
import type { ClassSummaryAnswer, ClassSummaryRequest } from '../../../listener/core/types';
import { CLASS_CUT } from '../../../supabase/functions/_shared/voice-lab/class';
import { gateWith, heard, info, noGate, unsourced } from './support';

type Raw = Extract<ClassSummaryAnswer, { ok: true }>['lines'][number];
const said = heard('very good mira straight legs', 'mira ne aaj bahut mehnat ki', 'kabir bend your knees', 'everybody did the balance beam very well', 'good well done', 'kabir gir gaya', 'zoravar very good jump', 'rehan good balance');
const answer = (lines: Raw[]) => (_r: ClassSummaryRequest): ClassSummaryAnswer => ({ ok: true, engine: 'groq-feedback', lines, dropped: [], sent: '{"messages":"as it left"}', ms: 900, left: 19 });
const run = async (...lines: Raw[]) => { const w = gateWith(answer(lines)); return { ...w, s: await summarise(info(), said, 'groq-feedback', w.gate) }; };
const ai = (s: { lines: { by: string }[] }) => s.lines.filter(l => l.by === 'ai');

it('a true line: names back, the words as they were said, the second to hear', async () => {
  const { s } = await run({ part: 'child', child: 'Child A', text: 'Child A kept her legs straight.', quote: 'Child A straight legs', n: 1 });
  expect(ai(s)).toEqual([expect.objectContaining({ part: 'child', child: 'Mira', text: 'mira straight legs', quote: 'mira straight legs', utterances: ['u1'], by: 'ai', important: null })]); const [l] = ai(s) as never as { from: number; to: number }[]; expect(l.from).toBeCloseTo(said.utterances[0].words[2].from); expect(l.to).toBeCloseTo(said.utterances[0].to); expect(unsourced(said, s.lines)).toEqual([]);
});
it.each<[string, Raw]>([
  ['words nobody said', { part: 'child', child: 'Child A', text: 'Child A jumped high.', quote: 'Child A jumped high', n: 1 }],
  ['the passage of another child', { part: 'child', child: 'Child B', text: 'Child B kept his legs straight.', quote: 'very good Child A straight legs', n: 1 }],
  ['praise without a name given to a child', { part: 'child', child: 'Child B', text: 'Child B did well.', quote: 'good well done', n: 3 }],
  ['a label that does not exist', { part: 'child', child: 'Child Q', text: 'Child Q did well.', quote: 'very good', n: 1 }],
  ['a passage that does not exist', { part: 'done', child: null, text: 'The class practised.', quote: 'very good', n: 99 }],
  ['praise where only a correction was said', { part: 'child', child: 'Child B', text: 'Child B did very well with bent knees.', quote: 'Child B bend your knees', n: 3 }],
  ['a first time nobody spoke of', { part: 'child', child: 'Child A', text: 'Child A did it for the first time.', quote: 'very good Child A straight legs', n: 1 }],
  ['a skill nobody spoke of', { part: 'child', child: 'Child A', text: 'Child A did a good cartwheel.', quote: 'very good Child A straight legs', n: 1 }],
  ['a reason nobody gave', { part: 'child', child: 'Child A', text: 'Child A was good because she practised at home.', quote: 'very good Child A straight legs', n: 1 }],
  ['a comparison', { part: 'child', child: 'Child A', text: 'Child A was better than the others.', quote: 'very good Child A straight legs', n: 1 }],
  ['a score', { part: 'child', child: 'Child A', text: 'Child A scored 9 out of 10.', quote: 'very good Child A straight legs', n: 1 }],
  ['a real name the AI made up', { part: 'child', child: 'Child A', text: 'Child A and Aarav worked well.', quote: 'very good Child A straight legs', n: 1 }],
  ['one child in a line for the class', { part: 'worked', child: null, text: 'Child B did well on the beam.', quote: 'everybody did the balance beam very well', n: 4 }],
])('dropped, and told why: %s', async (_why, line) => { const { s } = await run(line); expect(ai(s)).toEqual([]); expect(s.dropped.some(d => d.why.length > 10)).toBe(true); expect(s.dropped.map(d => d.text).join()).not.toMatch(/Child [A-Z]/); });
it('an answer that calls something important is not believed: moments come from the rules', async () => { const { s } = await run({ part: 'important' as never, child: 'Child A', text: 'Child A was very good.', quote: 'very good Child A', n: 1 }); expect(ai(s)).toEqual([]); expect(s.lines.filter(l => l.part === 'important').map(l => [l.important, l.child, l.by])).toEqual([['injury', 'Kabir', 'rules']]); });
it('whatever the AI wrote, the lines of the rules stay, and the same words stand once', async () => { const { s } = await run({ part: 'child', child: 'Child A', text: 'Child A kept her legs straight.', quote: 'very good Child A straight legs', n: 1 }); expect(s.lines.filter(l => l.part === 'child').map(l => [l.child, l.by])).toEqual(expect.arrayContaining([['Mira', 'rules'], ['Kabir', 'rules'], ['Rehan', 'rules']])); expect(s.lines.filter(l => l.part === 'child' && l.quote === 'very good mira straight legs').map(l => l.by)).toEqual(['rules']); expect(s.dropped.some(d => /kept her legs/.test(d.text))).toBe(false); expect(s.note).toMatch(/added nothing/); });
it('a parent draft of the AI needs enough evidence too', async () => {
  const good: Raw = { part: 'parent', child: 'Child A', text: 'Child A worked hard today.', quote: 'Child A ne aaj bahut mehnat ki', n: 2 }, thin: Raw = { part: 'parent', child: 'Child D', text: 'Child D had good balance today.', quote: 'Child D good balance', n: 5 };
  const { s, seen } = await run(good, thin); expect(seen[0].passages.map(p => p.text)).toContain('Child D good balance'); expect(s.lines.filter(l => l.part === 'parent').map(l => l.child)).toEqual(['Mira']);
});
it('an answer that was cut off: its whole lines stay, the rules fill the rest, and the note says so', async () => {
  const cut = (lines: Raw[]) => gateWith({ ok: true, engine: 'groq-feedback', lines, dropped: [{ text: '', why: CLASS_CUT }], sent: 'x', ms: 1, left: 1 }), line: Raw = { part: 'child', child: 'Child A', text: 'Child A kept her legs straight.', quote: 'Child A straight legs', n: 1 }, s = await summarise(info(), said, 'groq-feedback', cut([line]).gate);
  expect(ai(s)).toHaveLength(1); expect(s.note).toMatch(/cut off.*fixed rules/i); expect(s.dropped.every(d => d.text)).toBe(true); expect(s.lines.some(l => l.child === 'Kabir' && l.by === 'rules')).toBe(true); expect((await summarise(info(), said, 'groq-feedback', cut([]).gate)).note).toMatch(/fixed rules/i);
});
it('keeps what left, for the prompt view, with its size', async () => { const { s, seen } = await run(); expect(s.sent).toEqual([{ ai: 'groq-feedback', body: '{"messages":"as it left"}', bytesOut: new TextEncoder().encode(JSON.stringify(seen[0])).length, bytesIn: expect.any(Number), ms: expect.any(Number) }]); expect(seen).toHaveLength(1); });
describe('without the AI the rules answer, and the note says so', () => {
  it.each(['LIMIT', 'FULL', 'SLOW', 'OFFLINE', 'NEEDS_KEY', 'SIGN_IN', 'NOT_ADMIN', 'BAD_ANSWER', 'INVALID', 'something new'])('%s', async code => {
    const w = gateWith({ ok: false, code }), s = await summarise(info(), said, 'cloudflare-feedback', w.gate), rules = await summarise(info(), said, 'rules', noGate.gate); expect(s.lines).toEqual(rules.lines); expect(s.nothingHeard).toEqual(rules.nothingHeard); expect(s.note).toMatch(/fixed rules/i); expect(s.note).not.toMatch(/[A-Z]+_[A-Z]+|undefined/); expect(s.sent).toHaveLength(1); expect(JSON.parse(s.sent[0].body)).toEqual(w.seen[0]);
  });
  it('a request that never left has no size sent; one the server refused has, and one without a connection may have left', async () => {
    const ask = async (f: ClassSummaryAnswer) => { const w = gateWith(f), { sent: [x] } = await summarise(info(), said, 'groq-feedback', w.gate); return { x, size: new TextEncoder().encode(JSON.stringify(w.seen[0])).length }; };
    const kept = await ask({ ok: false, code: 'SIGN_IN' }); expect(kept.x).toMatchObject({ bytesOut: 0, bytesIn: 0 });
    const refused = await ask({ ok: false, code: 'SIGN_IN', sent: '{"as":"it left"}' }); expect(refused.x.bytesOut).toBe(refused.size); expect(refused.x.bytesIn).toBeGreaterThan(0);
    const lost = await ask({ ok: false, code: 'OFFLINE' }); expect(lost.x).toMatchObject({ bytesOut: lost.size, bytesIn: 0 });
    const slow = await ask({ ok: false, code: 'SLOW' }); expect(slow.x.bytesOut).toBe(slow.size);
    const w = gateWith(() => { throw new Error('x'); }), { sent } = await summarise(info(), said, 'groq-feedback', w.gate); expect(sent).toEqual([expect.objectContaining({ bytesOut: slow.size, bytesIn: 0 })]);
  });
  it('a gate that throws', async () => { const w = gateWith(() => { throw new Error('mira'); }), s = await summarise(info(), said, 'groq-feedback', w.gate); expect(s.lines.length).toBeGreaterThan(3); expect(s.note).toMatch(/fixed rules/i); expect(s.note).not.toMatch(/mira/); });
  it('an answer in no form', async () => { for (const lines of [null, 'x', [null, 3, {}]] as never[]) { const w = gateWith(answer(lines)), s = await summarise(info(), said, 'groq-feedback', w.gate); expect(ai(s)).toEqual([]); expect(s.note).toMatch(/fixed rules/i); } });
  it("the phone's own AI is not here yet: said, and nothing leaves", async () => { const w = gateWith({ ok: false, code: 'X' }), s = await summarise(info(), said, 'phone-ai', w.gate); expect(w.seen).toEqual([]); expect(s.sent).toEqual([]); expect(s.note).toMatch(/fixed rules/i); });
});
