// The one check of an AI's lines, for the server and the phone: what a passage does not hold does not come through. Everybody here is invented.
import { describe, expect, it } from 'vitest';
import { checkClassLines, CLASS_WHY } from '../../../supabase/functions/_shared/voice-lab/class-check';

const about = { children: ['Child A', 'Child B', 'Child C'], skills: ['Cartwheel', 'Balance Beam', 'Forward Roll'], plan: 'warm up, cartwheel' };
const check = (say: string, line: object) => checkClassLines([{ part: 'child', child: 'Child A', quote: say, n: 1, ...line }], [{ n: 1, text: say }], about)!;
type Case = [string, string, object];
/** Contract 20: a line shows the coach's own words; what the AI wrote is only looked at. */
const told = (say: string, line: { part?: string; child?: string | null; quote?: string; text?: string }) => { const { part = 'child', child = 'Child A', quote = say } = line; return { ...line, text: part === 'parent' ? `Today in class the coach said about ${child}: “${quote}”.` : quote }; };

it.each<Case>([
  ['praise', 'very good Child A straight legs', { text: 'Child A kept straight legs.' }], ['praise in Hindi', 'Child A ने बहुत अच्छा बैलेंस किया', { text: 'Child A balanced very well.' }],
  ['effort', 'Child A ne aaj bahut mehnat ki', { text: 'Child A worked hard today.' }], ['a correction, told as one', 'Child A bend your knees', { text: 'Child A is learning to bend the knees.' }],
  ['a correction in Hindi', 'Child A ghutne seedhe rakho', { text: 'Child A needs to keep the knees straight.' }], ['a skill in the other script', 'Child A ने कार्टव्हील अच्छा किया', { text: 'Child A did a good cartwheel.' }],
  ['a first time', 'Child A did the cartwheel for the first time', { text: 'Child A did a cartwheel for the first time.' }],
  ['a parent draft', 'Child A ne aaj bahut mehnat ki', { part: 'parent', text: 'Child A worked hard today.' }], ['the class', 'everybody did the balance beam very well', { part: 'worked', child: null, text: 'Everybody did well on the balance beam.' }],
  ['the plan', 'next class we will practise the forward roll again', { part: 'next', child: null, text: 'Practise the forward roll again.' }], ['the plan in Hindi', 'अगली क्लास में कार्टव्हील करेंगे', { part: 'next', child: null, text: 'Do the cartwheel in the next class.' }],
  ['what was hard', 'the balance beam was difficult for everybody today', { part: 'hard', child: null, text: 'The balance beam was difficult for everybody.' }],
])('comes through: %s', (_n, say, line) => { const r = check(say, line); expect(r.dropped).toEqual([]); expect(r.lines).toEqual([expect.objectContaining({ quote: say, n: 1, ...told(say, line) })]); });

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
  const r = checkClassLines({ lines: [good, good, null] }, say, about)!; expect(r.lines).toEqual([{ ...l, text: 'Child A: straight legs', quote: 'Child A: straight legs' }]); expect(r.dropped.map(d => d.why)).toEqual([CLASS_WHY.TWICE, CLASS_WHY.FORM]);
  for (const x of [null, undefined, 'x', 3, {}, { lines: 'x' }]) expect(checkClassLines(x, say, about)).toBeNull(); expect(checkClassLines([], say, about)).toEqual({ lines: [], dropped: [] });
});

describe('two children named together, then one of them alone', () => {
  it.each<Case>([
    ['the second did it', 'Child A and Child B, Child B did a great cartwheel', { part: 'parent', text: 'Child A did a great cartwheel.' }], ['the second did it, as a child line', 'Child A and Child B, Child B did a great cartwheel', { text: 'Child A did a great cartwheel.' }],
    ['the second is praised', 'Child A and Child B come here, very good Child B', { text: 'Child A did very well.' }], ['in Hindi', 'Child A और Child B, Child B ने बहुत अच्छा कार्टव्हील किया', { text: 'Child A did a very good cartwheel.' }],
  ])('dropped: %s', (_n, say, line) => expect(check(say, line).lines).toEqual([]));
  // Ruling of 31 Dec 2026: this used to give each child a line. A missing line is allowed, a wrong child never.
  it('praise for both is no line for either', () => { for (const child of ['Child A', 'Child B']) for (const part of ['child', 'parent']) expect(check('very good Child A and Child B', { part, child, text: `${child} did very well.` })).toEqual({ lines: [], dropped: [{ text: `${child} did very well.`, why: CLASS_WHY.WRONG_CHILD }] }); });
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
  ])('comes through: %s', (_n, say, line) => expect(check(say, line)).toEqual({ lines: [expect.objectContaining(told(say, line))], dropped: [] }));
});
describe('a sentence that names more than one child gives no line about a single child', () => {
  const PRAISED = ['very good', 'great cartwheel', 'shabash', 'bahut achha', 'शाबाश', 'बहुत अच्छा'], TOLD = ['bend your knees', 'is next', 'ghutne seedhe rakho', 'घुटने सीधे रखो', ''], JOIN = [', ', ' and ', ' aur ', ' और ', ' ', '... ', ': '];
  const quotesOf = (say: string) => { const w = say.split(' '), out = [say]; for (let i = 0; i < w.length; i++) for (const n of [5]) if (i + n <= w.length) out.push(w.slice(i, i + n).join(' ')); return out; };
  const lines = (say: string, who: readonly string[]) => who.flatMap(child => ['child', 'parent'].flatMap(part => quotesOf(say).flatMap(quote => [`${child} did very well.`].map(text => ({ part, child, quote, text, n: 1 })))));
  // An answer is read up to 60 lines, so many small answers are asked.
  const kept = (say: string, all: object[]) => { const out: object[] = []; for (let i = 0; i < all.length; i += 60) out.push(...checkClassLines(all.slice(i, i + 60), [{ n: 1, text: say }], about)!.lines); return out; };
  const two = PRAISED.flatMap(p => TOLD.flatMap(t => JOIN.flatMap(j => [`${p} Child B${j}Child A ${t}`, `Child B ${p}${j}Child A ${t}`, `Child A ${t}${j}${p} Child B`, `Child A ${t}${j}Child B ${p}`].map(x => x.replace(/\s+/g, ' ').trim()))));
  it('in every order, language and joining word', () => { const wrong = [...new Set(two)].filter(say => kept(say, lines(say, ['Child A', 'Child B'])).length); expect(new Set(two).size).toBeGreaterThan(600); expect(wrong).toEqual([]); }, 60_000);
  it.each(['Child A and Child B, he did a great cartwheel', 'Child A and Child B, the second one did a great cartwheel', 'Child A and Child B, she was very good', 'very good Child A, Child B and Child C', 'Child A Child B dono ne bahut achha kiya', 'Child A helped Child B very well', 'Child B. very good... Child A, Child B bend your knees'])('also: %s', say => expect(kept(say, lines(say, ['Child A', 'Child B']))).toEqual([]));
  it.each<Case>([
    ['a sure end stands between', 'Very good Child B. Child A bend your knees.', { child: 'Child B', quote: 'Very good Child B', text: 'Child B did very well.' }], ['the other sentence', 'Very good Child B! Child A bend your knees.', { quote: 'Child A bend your knees', text: 'Child A is learning to bend the knees.' }],
    ['a sure end in Hindi', 'बहुत अच्छा Child B। Child A घुटने सीधे रखो।', { child: 'Child B', quote: 'बहुत अच्छा Child B', text: 'Child B did very well.' }], ['a parent draft', 'Child A come here. Great cartwheel Child B.', { part: 'parent', child: 'Child B', quote: 'Great cartwheel Child B', text: 'Child B did a great cartwheel.' }],
  ])('kept: %s', (_n, say, line) => expect(check(say, line)).toEqual({ lines: [expect.objectContaining(told(say, line))], dropped: [] }));
  it.each<[...Case, keyof typeof CLASS_WHY]>([
    ['praise of the sentence before', 'Very good Child B. Child A bend your knees.', { quote: 'Child A bend your knees', text: 'Child A did very well.' }, 'PRAISE'], ['a quote over two sentences', 'Very good. Child A bend your knees. Child B come.', { quote: 'Very good. Child A', text: 'Child A did very well.' }, 'WRONG_CHILD'],
    ['a skill of the other child', 'Child B did a cartwheel. Very good Child A.', { quote: 'Very good Child A', text: 'Child A did a good cartwheel.' }, 'SKILL'], ['a first time of the other child', 'Child B did it for the first time. Very good Child A.', { quote: 'Very good Child A', text: 'Child A did it well for the first time.' }, 'FIRST'],
    ['a trouble of the other child', 'Child B that was difficult. Child A did a cartwheel.', { quote: 'Child A did a cartwheel', text: 'Child A found the cartwheel difficult.' }, 'TROUBLE'], ['not done, in the sentence behind', 'Child A the cartwheel. She did not do it. Very good Child B.', { quote: 'Child A the cartwheel', text: 'Child A did the cartwheel.' }, 'NOT_DONE'],
  ])('dropped: %s', (_n, say, line, why) => expect(check(say, line)).toEqual({ lines: [], dropped: [{ text: expect.any(String), why: CLASS_WHY[why] }] }));
  // With a request behind it the words cannot be told from calling the next child, so nothing goes to a parent; the child line stays.
  it('one child alone keeps the praise', () => { for (const p of PRAISED) for (const [say, drafts] of [[`${p} Child A`, 1], [`Child A ${p}`, 1], [`${p} Child A, ghutne seedhe rakho`, 0]] as const) for (const part of ['child', 'parent']) expect(check(say, { part, text: 'Child A did very well.' }).lines, `${part}: ${say}`).toHaveLength(part === 'parent' ? drafts : 1); });
  // Contract 20 (b): such words used to be allowed in the class part. They are the children's, and "everybody" was made of them.
  it('nor a line about the class, whatever it says', () => {
    const of = (say: string, line: object) => check(say, { child: null, ...line }), say = 'Child A and Child B did the balance beam very well';
    for (const line of [{ part: 'done', text: 'The balance beam was practised.' }, { part: 'done', text: 'The class did the balance beam very well.' }, { part: 'worked', text: 'The balance beam was practised.' }, { part: 'hard', text: 'The balance beam was difficult.' }, { part: 'done', text: 'Child A did the balance beam.' }]) expect(of(say, line)).toEqual({ lines: [], dropped: [{ text: line.text, why: CLASS_WHY.ONE_CHILD }] });
    for (const [words, line] of [['next week Child A and Child B will do the balance beam', { part: 'next', text: 'Practise the balance beam.' }], ['Child A did the balance beam', { part: 'done', text: 'The balance beam was practised.' }], ['Child A did the balance beam. Very good Child B.', { part: 'done', quote: 'did the balance beam', text: 'The balance beam was practised.' }]] as const) expect(of(words, line).dropped[0].why).toBe(CLASS_WHY.ONE_CHILD);
  });
});
it.each(['achha', 'acha', 'achhi', 'achhe', 'accha', 'achchha', 'acchi', 'अच्छा', 'अच्छी', 'अच्छे'])('praise in Hindi, however it is spelt: %s', w => { const say = `Child A ne ${w} kiya`; expect(check(say, { text: 'Child A did well.' })).toEqual({ lines: [expect.objectContaining({ quote: say })], dropped: [] }); });
