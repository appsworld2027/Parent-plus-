// The one check of an AI's lines, for the server and the phone: what a passage does not hold does not come through. Everybody here is invented.
import { describe, expect, it } from 'vitest';
import { checkClassLines, CLASS_WHY } from '../../../supabase/functions/_shared/voice-lab/class-check';

const about = { children: ['Child A', 'Child B', 'Child C'], skills: ['Cartwheel', 'Balance Beam', 'Forward Roll'], plan: 'warm up, cartwheel' };
const check = (say: string, line: object) => checkClassLines([{ part: 'child', child: 'Child A', quote: say, n: 1, ...line }], [{ n: 1, text: say }], about)!;
type Case = [string, string, object];

it.each<Case>([
  ['praise', 'very good Child A straight legs', { text: 'Child A kept straight legs.' }], ['praise in Hindi', 'Child A ने बहुत अच्छा बैलेंस किया', { text: 'Child A balanced very well.' }],
  ['effort', 'Child A ne aaj bahut mehnat ki', { text: 'Child A worked hard today.' }], ['a correction, told as one', 'Child A bend your knees', { text: 'Child A is learning to bend the knees.' }],
  ['a correction in Hindi', 'Child A ghutne seedhe rakho', { text: 'Child A needs to keep the knees straight.' }], ['a skill in the other script', 'Child A ने कार्टव्हील अच्छा किया', { text: 'Child A did a good cartwheel.' }],
  ['a first time', 'Child A did the cartwheel for the first time', { text: 'Child A did a cartwheel for the first time.' }], ['two together', 'very good Child A and Child B', { text: 'Child A did very well.' }],
  ['a parent draft', 'Child A ne aaj bahut mehnat ki', { part: 'parent', text: 'Child A worked hard today.' }], ['the class', 'everybody did the balance beam very well', { part: 'worked', child: null, text: 'Everybody did well on the balance beam.' }],
  ['the plan', 'next class we will practise the forward roll again', { part: 'next', child: null, text: 'Practise the forward roll again.' }], ['the plan in Hindi', 'अगली क्लास में कार्टव्हील करेंगे', { part: 'next', child: null, text: 'Do the cartwheel in the next class.' }],
  ['what was hard', 'the balance beam was difficult for everybody today', { part: 'hard', child: null, text: 'The balance beam was difficult for everybody.' }],
])('comes through: %s', (_n, say, line) => { const r = check(say, line); expect(r.dropped).toEqual([]); expect(r.lines).toEqual([expect.objectContaining({ quote: say, n: 1, ...line })]); });

it.each<[...Case, keyof typeof CLASS_WHY]>([
  ['praise where only a correction was said', 'Child A bend your knees', { text: 'Child A did very well with bent knees.' }, 'PRAISE'], ['an order told as done', 'Child A bend your knees', { text: 'Child A bent the knees.' }, 'ASKED'], ['a question told as done', 'Child A did you do the cartwheel?', { text: 'Child A did the cartwheel.' }, 'ASKED'],
  ['praise that was denied', 'Child A that was not good', { text: 'Child A was good.' }, 'PRAISE'], ['a first time nobody spoke of', 'very good Child A straight legs', { text: 'Child A did it for the first time.' }, 'FIRST'], ['a skill nobody spoke of', 'very good Child A straight legs', { text: 'Child A did a good cartwheel.' }, 'SKILL'],
  ['a reason nobody gave', 'very good Child A straight legs', { text: 'Child A was good because she practised at home.' }, 'REASON'], ['a difficulty nobody spoke of', 'very good Child A straight legs', { text: 'Child A struggled with straight legs.' }, 'TROUBLE'], ['a name', 'very good Child A straight legs', { text: 'Child A and Aarav worked well.' }, 'NAME'],
  ['a number', 'very good Child A straight legs', { text: 'Child A did 5 good jumps.' }, 'NUMBER'], ['a score', 'very good Child A straight legs', { text: 'Child A scored 9 out of 10.' }, 'FORBIDDEN'], ['a comparison', 'very good Child A straight legs', { text: 'Child A was better than Child B.' }, 'FORBIDDEN'],
  ['another child', 'very good Child A straight legs', { child: 'Child B', text: 'Child B kept straight legs.' }, 'WRONG_CHILD'], ['beside another child', 'very good Child B next to Child A', { text: 'Child A did very well.' }, 'WRONG_CHILD'], ['praise of the one before', 'Child A look at Child B very good', { child: 'Child B', text: 'Child B did very well.' }, 'WRONG_CHILD'],
  ['a child of no class', 'very good Child Q', { child: 'Child Q', text: 'Child Q did well.' }, 'UNKNOWN_CHILD'], ['no child', 'very good Child A', { child: null, text: 'Did very well.' }, 'NO_CHILD'], ['words about one child for the class', 'very good Child A straight legs', { part: 'worked', child: null, text: 'Straight legs were good.' }, 'ONE_CHILD'],
  ['praise for nobody', 'good well done', { part: 'worked', child: null, text: 'The class did well.' }, 'THIN'], ['no plan', 'everybody did the balance beam very well', { part: 'next', child: null, text: 'Do the balance beam.' }, 'PLAN'], ['a moment', 'very good Child A', { part: 'important', text: 'Child A was good.' }, 'PART'],
  ['a quote nobody said', 'very good Child A straight legs', { quote: 'Child A jumped', text: 'Child A jumped.' }, 'NO_SOURCE'], ['part of a word', 'very good Child A straight legs', { quote: 'ood Child A straight', text: 'Child A was good.' }, 'NO_SOURCE'], ['only a label', 'very good Child A straight legs', { quote: 'Child A', text: 'Child A was good.' }, 'THIN'],
  ['a fall', 'Child A fell and hurt his knee', { text: 'Child A was on the mat.' }, 'FORBIDDEN'], ['a passage that does not exist', 'very good Child A', { n: 9, text: 'Child A was good.' }, 'PASSAGE'],
])('dropped: %s', (_n, say, line, why) => { const r = check(say, line); expect(r.lines).toEqual([]); expect(r.dropped).toEqual([{ text: expect.any(String), why: CLASS_WHY[why] }]); });

it('the quote comes back as it stands in the passage; the same line twice counts once; no form is told apart from no line', () => {
  const l = { part: 'child', child: 'Child A', text: 'Child A kept straight legs', quote: 'child a, STRAIGHT legs', n: 1 }, good = { ...l, quote: 'Child A, STRAIGHT legs' }, say = [{ n: 1, text: 'Very good Child A: straight legs!' }];
  const r = checkClassLines({ lines: [good, good, null] }, say, about)!; expect(r.lines).toEqual([{ ...l, text: 'Child A kept straight legs.', quote: 'Child A: straight legs' }]); expect(r.dropped.map(d => d.why)).toEqual([CLASS_WHY.TWICE, CLASS_WHY.FORM]);
  for (const x of [null, undefined, 'x', 3, {}, { lines: 'x' }]) expect(checkClassLines(x, say, about)).toBeNull(); expect(checkClassLines([], say, about)).toEqual({ lines: [], dropped: [] });
});

describe('two children named together, then one of them alone', () => {
  it.each<Case>([
    ['the second did it', 'Child A and Child B, Child B did a great cartwheel', { part: 'parent', text: 'Child A did a great cartwheel.' }], ['the second did it, as a child line', 'Child A and Child B, Child B did a great cartwheel', { text: 'Child A did a great cartwheel.' }],
    ['the second is praised', 'Child A and Child B come here, very good Child B', { text: 'Child A did very well.' }], ['in Hindi', 'Child A और Child B, Child B ने बहुत अच्छा कार्टव्हील किया', { text: 'Child A did a very good cartwheel.' }],
  ])('dropped: %s', (_n, say, line) => expect(check(say, line).lines).toEqual([]));
  it('praise for both still counts for each', () => { for (const child of ['Child A', 'Child B']) expect(check('very good Child A and Child B', { child, text: `${child} did very well.` }).lines).toHaveLength(1); });
});
describe('what was not done, or not yet, is never told as done', () => {
  it.each<Case>([
    ['did not', 'Child A did not do the cartwheel', { text: 'Child A did the cartwheel.' }], ['did not, called practised', 'Child A did not do the cartwheel', { text: 'Child A practised the cartwheel.' }], ['did not try', 'Child A did not try the cartwheel', { text: 'Child A tried the cartwheel.' }],
    ["didn't", "Child A didn't do the cartwheel", { text: 'Child A did the cartwheel.' }], ['cannot', 'Child A cannot do the cartwheel', { text: 'Child A can do the cartwheel.' }], ['will', 'Child A will do the cartwheel', { text: 'Child A did the cartwheel.' }], ['going to', 'Child A is going to do the cartwheel', { text: 'Child A did the cartwheel.' }],
    ['can', 'Child A can do the cartwheel', { text: 'Child A did the cartwheel.' }], ['almost', 'Child A almost did the cartwheel', { text: 'Child A did the cartwheel.' }], ['an order with "the"', 'Child A do the cartwheel', { text: 'Child A did the cartwheel.' }],
    ['nahi', 'Child A ne cartwheel nahi kiya', { text: 'Child A did the cartwheel.' }], ['karega', 'Child A cartwheel karega', { text: 'Child A did the cartwheel.' }], ['नहीं', 'Child A ने कार्टव्हील नहीं किया', { text: 'Child A did the cartwheel.' }], ['करेगा', 'Child A कार्टव्हील करेगा', { text: 'Child A did the cartwheel.' }], ['सकता', 'Child A कार्टव्हील कर सकता है', { text: 'Child A did the cartwheel.' }],
    ['the class', 'we did not do the balance beam today', { part: 'done', child: null, text: 'The class did the balance beam.' }], ['the class will', 'we will do the balance beam', { part: 'done', child: null, text: 'The class did the balance beam.' }], ['the word stands behind the quote', 'Child A cartwheel, she did not do it', { quote: 'Child A cartwheel', text: 'Child A did the cartwheel.' }],
  ])('dropped: %s', (_n, say, line) => expect(check(say, line).lines).toEqual([]));
  it.each<Case>([
    ['told as not done', 'Child A did not do the cartwheel', { text: 'Child A did not do the cartwheel.' }], ['told as hard', 'the balance beam everybody could not do it', { part: 'hard', child: null, text: 'The balance beam was difficult for everybody.' }], ['told as an ability', 'Child A can do the cartwheel', { text: 'Child A can do the cartwheel.' }],
    ['praise, then a plan', 'very good Child A, next we will do the forward roll', { quote: 'very good Child A', text: 'Child A did very well.' }], ['done, then a plan', 'everybody did the balance beam, now we will rest', { part: 'done', child: null, quote: 'everybody did the balance beam', text: 'Everybody did the balance beam.' }],
    ['a mat is no "no"', 'very good Child A cartwheel on the mat', { text: 'Child A did a good cartwheel on the mat.' }], ['done in Hindi', 'Child A ne cartwheel kiya', { text: 'Child A did the cartwheel.' }],
  ])('comes through: %s', (_n, say, line) => expect(check(say, line)).toEqual({ lines: [expect.objectContaining(line)], dropped: [] }));
});
