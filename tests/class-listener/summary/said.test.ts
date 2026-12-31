// "Said about <child>", names that are words, a success taken back, and class lines from the whole class (CONTRACT.md, decision 23a, 23c to 23f). Invented sentences; none of them stands in a counted class.
import { describe, expect, it, vi } from 'vitest';
import { summarise } from '../../../listener/summary';
import { PERHAPS } from '../../../listener/summary';
import { gateWith, heard, info, noGate, unsourced } from './support';
vi.mock('../../../listener/summary/switch', () => ({ AI_OFF: null }));

const LIST = ['Mira', 'Kabir', 'Khushi', 'Dev', 'Asha', 'Jyoti', 'Roshni', 'Joy'];
const run = (...said: Parameters<typeof heard>) => summarise(info({ children: LIST }), heard(...said), 'rules', noGate.gate);
const about = async (...said: Parameters<typeof heard>) => (await run(...said)).lines.filter(l => l.part === 'child').map(l => `${l.child}: ${l.quote}`);

describe('the whole stretch in which one child is named', () => {
  it.each([
    'kabir tum bahut jaldi kar rahe ho', 'mira ab tumhara haath seedha hai', 'very good mira bend your knees', 'kabir ka balance aaj solid hai', 'mira keep your eyes on the target', 'slow down kabir you keep losing the ball', 'mira ने आज बहुत ध्यान से सुना',
  ])('%s', async t => { const s = await run(t), l = s.lines.filter(x => x.part === 'child'); expect(l.map(x => x.quote)).toEqual([t]); expect(s.lines.some(x => x.part === 'parent')).toBe(false); expect(unsourced(heard(t), l)).toEqual([]); });
  it.each([
    ['in the middle, nobody called', 'the mat near the wall mira on the left side'], ['handed over', 'mira sit down now you come and jump high'], ['handed over in Hindi', 'mira baith jao ab tum kudo'], ['praise before a turn', 'very good balance now mira'], ['another word that may be a name', 'mira zoravar ne bahut accha kiya'], ['a name behind praise', 'mira look very good zoravar'],
    ['two listed children', 'mira and kabir bend your knees'], ['somebody else', 'mira he is jumping very well'], ['her brother', 'mira ka bhai bahut accha khelta hai'], ['a question', 'mira did you bend your knees'], ['a question with its mark', 'mira bend your knees?'], ['a story', 'mira imagine you are a flying bird'], ['a comparison', 'mira jumps higher than the others'],
    ['the child as a place', 'stand behind mira and jump'], ['only her turn', 'mira your turn'], ['only called', 'mira come here'], ['praise behind a turn', 'mira sit down now very good jump'],
  ])('no line: %s', async (_w, t) => { expect(await about(t)).toEqual([]); });
  // The child only owns the thing, or is only spoken of: whoever is told to do something is somebody else.
  it.each(['kabir ki jagah tum khade ho jao', 'kabir ka racket tum pakdo', 'kabir ka racket pakdo', "kabir's racket you hold it", "kabir's mat roll it up now", 'kabir beta ka racket tum pakdo', 'kabir wala racket tum pakdo', 'kabir ke haath tum pakdo', 'kabir ka haath seedha hai tum bhi dekho', 'kabir ka racket pakadna hai', 'kabir ki jagah khada hai', 'kabir ne racket pakda tum bat pakdo', 'kabir ko racket do tum aage raho', 'kabir is holding the racket you hold the bat', 'hold the racket of kabir', 'kabir ko racket do', 'kabir se bat lo', "kabir's racket higher", 'tum kabir ka racket pakdo', 'कबीर की जगह तुम खड़े हो जाओ', 'कबीर का रैकेट तुम पकड़ो', 'कबीर का रैकेट पकड़ो', 'कबीर के हाथ तुम पकड़ो'])('no line, somebody else is told: %s', async t => { expect((await run(t)).lines.filter(l => l.child)).toEqual([]); });
  it.each(['kabir ka haath seedha hai', 'kabir ki awaaz aaj bahut saaf hai', "kabir's back is straight", 'कबीर का हाथ सीधा है', 'kabir tum racket pakdo'])('still a line, only the thing is described or the child is told: %s', async t => { expect(await about(t)).toEqual([`Kabir: ${t}`]); });
  it('taken back at once: another child, or a refusal', async () => {
    expect(await about('mira keep your legs straight', { say: 'no no kabir', soon: 0.6 })).toEqual([]); expect(await about('mira you did two rounds', { say: 'sorry not you', soon: 0.6 })).toEqual([]); expect(await about('mira keep your legs straight', { say: 'zoravar', soon: 0.6 })).toEqual([]);
    expect(await about('mira keep your legs straight', { say: 'kabir bend your knees', soon: 0.6 })).toEqual(['Mira: mira keep your legs straight', 'Kabir: kabir bend your knees']);
  });
  it('a story told just before is still a story', async () => { expect(await about('ek baar ek ladki thi kahani suno', { say: 'mira ne bahut tez kick kiya', soon: 1 })).toEqual([]); });
  it('only the closed order makes a draft', async () => { const s = await run('very good mira bend your knees', 'mira keep your legs straight'); expect(s.lines.filter(l => l.part === 'child')).toHaveLength(2); expect(s.lines.some(l => l.part === 'parent')).toBe(false); });
});

describe('a name that is a word too', () => {
  it.each([['khushi ne bahut accha roll kiya', 'Khushi'], ['dev keep your legs straight', 'Dev'], ['asha tumhara haath seedha hai', 'Asha'], ['roshni your back is straight', 'Roshni'], ['very good joy', 'Joy'], ['ज्योति ने आज अच्छा रोल किया', 'Jyoti']])('called: %s', async (t, child) => { expect(await about(t)).toEqual([`${child}: ${t}`]); });
  it.each([['mujhe bahut khushi hui', 'Khushi'], ['roshni band karo please', 'Roshni'], ['asha hai ki sab aayenge', 'Asha'], ['jump with joy and land', 'Joy'], ['jyoti jalao dheere se', 'Jyoti']])('the word: %s', async (t, child) => {
    const s = await run(t); expect(s.lines.filter(l => l.child)).toEqual([]); expect(s.nothingHeard).toContain(child); expect(s.dropped).toContainEqual(expect.objectContaining({ text: t, why: `${PERHAPS}${child}`, from: expect.any(Number) }));
  });
  it('praise of nobody else reaches the child', async () => { expect(await about('mira bahut khushi hui accha roll kiya')).toEqual([]); });
  it('heard elsewhere, the child is no "perhaps"', async () => { const s = await run('mujhe bahut khushi hui', 'khushi keep your legs straight'); expect(s.nothingHeard).not.toContain('Khushi'); expect(s.dropped.some(d => d.why.startsWith(PERHAPS))).toBe(false); });
});

describe('a first success', () => {
  const firsts = async (...said: Parameters<typeof heard>) => (await run(...said)).lines.filter(l => l.important === 'first-success').length;
  it('stands', async () => { expect(await firsts('mira did the cartwheel for the first time')).toBe(1); });
  it.each(['no no that does not count', 'arre nahi haath laga tha', 'almost', 'sorry not yet'])('goes with the next breath: %s', async t => { const s = await run('mira did the cartwheel for the first time', { say: t, soon: 2.4 }); expect(s.lines.filter(l => l.important === 'first-success' || l.child)).toEqual([]); expect(s.dropped.some(d => /first time/.test(d.text))).toBe(true); });
});

describe('class lines from the whole class', () => {
  const part = async (p: string, ...said: Parameters<typeof heard>) => (await run(...said)).lines.filter(l => l.part === p).map(l => l.quote);
  it('one line an activity, told as done before begun', async () => { expect(await part('done', 'ab cartwheel shuru karo sab', 'now everyone start the balance beam', 'aaj humne cartwheel aur balance beam kiya')).toEqual(['aaj humne cartwheel aur balance beam kiya']); });
  it('a plan is not done', async () => { expect(await part('done', 'today we will do cartwheel', 'aaj handstand karenge', 'nahi handstand rehne do')).toEqual([]); });
  it('the next class with its day, whole', async () => { expect(await part('next', 'next class mein phir cartwheel aur balance')).toEqual(['next class mein phir cartwheel aur balance']); expect(await part('next', 'next saturday we work on the forward roll')).toEqual(['next saturday we work on the forward roll']); });
  it('what is hard, in other words for it', async () => { expect(await part('hard', 'cartwheel mein sabko dikkat ho rahi hai')).toEqual(['cartwheel mein sabko dikkat ho rahi hai']); });
});

it('the AI may see plain stretches without a line, never harm, and its class line is the exact quote', async () => {
  const w = gateWith(r => ({ ok: true, engine: 'groq-feedback', lines: [{ part: 'worked', child: null, text: 'The class did the balance beam well.', quote: 'everybody did the balance beam very well', n: r.passages.find(p => /balance beam/.test(p.text))!.n }], dropped: [], sent: 'x', ms: 1, left: 1 }));
  const s = await summarise(info({ children: LIST }), heard('please hold it for five seconds', 'everybody did the balance beam very well', 'zoravar jumped over it', 'mira fell on the floor'), 'groq-feedback', w.gate), sent = w.seen[0].passages.map(p => p.text);
  expect(sent).toContain('please hold it for five seconds'); expect(sent.join()).not.toMatch(/zoravar|fell/); expect(s.lines.find(l => l.by === 'ai')).toMatchObject({ part: 'worked', text: 'everybody did the balance beam very well', quote: 'everybody did the balance beam very well' });
});
