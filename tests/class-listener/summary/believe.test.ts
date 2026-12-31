// What the phone itself refuses of an AI, with the shared check out of the way: each of its own checks stands alone (docs/product/class-listener/CONTRACT.md, decisions 6 to 8).
import { describe, expect, it, vi } from 'vitest';
// The AI step stays in the code but is off (decision 19a); here it is tested as on.
vi.mock('../../../listener/summary/switch', () => ({ AI_OFF: null, DRAFTS_OFF: null }));
vi.mock('../../../supabase/functions/_shared/voice-lab/class-check.ts', () => ({ checkClassLines: (lines: unknown) => ({ lines, dropped: [] }) }));
import { summarise } from '../../../listener/summary';
import type { ClassSummaryAnswer } from '../../../listener/core/types';
import { CLASS_CUT } from '../../../supabase/functions/_shared/voice-lab/class';
import { gateWith, heard, info } from './support';

type Raw = Extract<ClassSummaryAnswer, { ok: true }>['lines'][number];
/** Asks with one passage in it, and lets the AI say this about it. */
const ask = async (say: string[], cut: boolean, ...lines: Omit<Raw, 'n'>[]) => {
  const w = gateWith(r => ({ ok: true, engine: 'groq-feedback', lines: lines.map(l => ({ ...l, n: r.passages.find(p => p.text.includes(l.quote))?.n ?? 1 })), dropped: cut ? [{ text: '', why: CLASS_CUT }] : [], sent: 'x', ms: 1, left: 1 }));
  const s = await summarise(info(), heard(...say), 'groq-feedback', w.gate); return { s, ai: s.lines.filter(l => l.by === 'ai').map(l => l.text) };
};
const child = (text: string, quote: string, label = 'Child A'): Omit<Raw, 'n'> => ({ part: 'child', child: label, text, quote });

it('a line about a child who is not in the passage', async () => { const { s, ai } = await ask(['mira good balance', 'kabir good balance'], false, child('Child B had good balance.', 'Child A good balance', 'Child B')); expect(ai).toEqual([]); expect(s.dropped.map(d => d.why).join()).toMatch(/not named/); });
it('an important moment from an AI', async () => { const { s, ai } = await ask(['mira good balance'], false, { part: 'important' as never, child: 'Child A', text: 'Child A had good balance.', quote: 'Child A good balance' }); expect(ai).toEqual([]); expect(s.lines.filter(l => l.part === 'important')).toEqual([]); expect(s.dropped.map(d => d.why).join()).toMatch(/may not write/); });
it('praise that does not fit the closed order (decision 22)', async () => { const { s, ai } = await ask(['zoya helped very good', 'mira good balance'], false, child('Child E helped and did well.', 'Child A', 'Child E')); expect(ai).toEqual([]); expect(s.dropped.map(d => d.text)).toContain('zoya helped very good'); });
// One rule for every line that praises a child, whoever picks it: the server cannot see what stood behind the words, the phone can (decision 22).
describe('an AI that cuts praise out of a longer stretch', () => {
  const picks = [child('Child A did well.', 'well done Child A'), { ...child('Child A did well.', 'well done Child A'), part: 'parent' as const }, { ...child('Child A did well.', 'well done Child A'), part: 'next' as const }];
  it.each([['get ready'], ['now you try'], ['next'], ['hold your head'], ['jump'], ['next class bring your mat']])('well done mira %s: no line, no draft', async tail => { const { s, ai } = await ask([`well done mira ${tail}`, 'mira bend your knees', 'kabir good balance'], false, ...picks); expect(ai).toEqual([]); /* decision 23a: an instruction to the same child may stand as "said about", whole and never cut */ const whole = /^(?:hold|jump)/.test(tail) ? [`well done mira ${tail}`] : []; expect(s.lines.filter(l => l.child === 'Mira' && /well done/.test(l.quote)).map(l => l.quote)).toEqual(whole); expect(s.lines.some(l => l.part === 'parent')).toBe(false); });
  it('the same words as a whole stretch may stand', async () => { const { s } = await ask(['well done mira', 'kabir good balance'], false, picks[0]); expect(s.lines.filter(l => l.child === 'Mira').map(l => [l.quote, l.by])).toEqual([['well done mira', 'rules']]); expect(s.dropped).toEqual([]); });
});
describe('words nobody said', () => {
  it.each<[string, string, string]>([
    ['mira good balance', 'Child A helped a friend.', 'Child A good balance'], ['mira good balance', 'Child A and aarav had good balance.', 'Child A good balance'], ['mira good balance', 'Child A had good balance and a good jump.', 'Child A good balance'], ['mira good balance', 'Child A showed great effort.', 'Child A good balance'], ['mira good balance', 'Child A had good balance with straight knees.', 'Child A good balance'], ['mira good balance', 'Child A listened well.', 'Child A good balance'],
    ['मीरा बहुत अच्छा बैलेंस', 'Child A had good balance with zubin.', 'Child A'], ['kabir ghutne modo', 'Child B needs to bend his elbows.', 'Child B ghutne modo'], ['mira ne bahut accha balance kiya', 'Child A was brave.', 'Child A ne bahut accha balance kiya'],
  ])('%s: %s', async (say, text, quote) => { expect((await ask([say], false, child(text, quote, text.slice(0, 7)))).ai).toEqual([]); });
  it.each<[string, string]>([['mira if you do it well i will be happy', 'Child A did it well.'], ['mira if you bend your knees it is good balance', 'Child A bent her knees.'], ['mira i want you to bend your knees', 'Child A bent her knees.'], ['mira agar ghutne modo to accha balance', 'Child A had good balance.'], ['mira did not bend her knees', 'Child A bent her knees.'], ['mira you should keep straight legs', 'Child A kept straight legs.']])('a wish or a "not" told as done: %s', async (say, text) => { expect((await ask([say, 'kabir good jump'], false, child(text, 'Child A'))).ai).toEqual([]); });
});
// A child line shows the words as they were said, never the sentence of the AI (decision 20).
it.each<[string, string, string, string]>([['mira good balance', 'Child A had good balance today.', 'Child A good balance', 'mira good balance'], ['mira ne aaj bahut mehnat ki', 'Child A worked hard today.', 'Child A ne aaj', 'mira ne aaj'], ['kabir ghutne modo', 'Child B was asked to bend his knees.', 'Child B ghutne modo', 'kabir ghutne modo'], ['मीरा घुटने सीधे रखो', 'Child A was reminded to keep her knees straight.', 'Child A घुटने', 'मीरा घुटने'], ['zoya did very good balance', 'Child E did well.', 'Child E did very good', 'zoya did very good'], ['anaya dheere se haath upar karo', 'Child C was asked to raise her arms slowly.', 'Child C dheere', 'anaya dheere']])('a true line stays: %s', async (say, text, quote, shown) => { const { s, ai } = await ask([say], false, child(text, quote, text.slice(0, 7))); /* The same words are the rules' line already. */ expect(ai).toEqual(shown === say ? [] : [shown]); expect(s.lines.filter(l => l.part === 'child' && l.quote === shown)).toHaveLength(1); expect(s.dropped).toEqual([]); });

const CLASS_SAID = ["let's start with the warm up", 'now we will do the cartwheel', 'today we did the balance beam', 'abhi hum forward roll karenge'], warm: Omit<Raw, 'n'> = { part: 'done', child: null, text: 'The class started with the warm up.', quote: 'start with the warm up' };
it('a cut answer: every rule line stays, once', async () => { const { s, ai } = await ask(CLASS_SAID, true, warm); expect(ai).toHaveLength(1); expect(s.lines.filter(l => l.part === 'done').map(l => [l.by, l.utterances[0]])).toEqual([['rules', 'u1'], ['ai', 'u1'], /* decision 23d: u2 and u4 are only plans */ ['rules', 'u3']]); });
it('a cut answer: the same for the lines of one child', async () => { const { s } = await ask(['mira good balance', 'mira straight legs', 'mira nice jump'], true, child('Child A had good balance.', 'Child A good balance')); expect(s.lines.filter(l => l.part === 'child').map(l => [l.by, l.utterances[0]])).toEqual([['rules', 'u1'], ['rules', 'u2'], ['rules', 'u3']]); expect(s.lines.filter(l => l.part === 'parent')).toHaveLength(1); });
it('a whole answer stands beside the rules in its part and replaces none of them', async () => { const { s } = await ask(CLASS_SAID, false, warm); expect(s.lines.filter(l => l.part === 'done').map(l => l.by)).toEqual(['rules', 'ai', 'rules']); });
