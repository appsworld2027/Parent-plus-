// The summary without an AI: what the fixed rules make of small letters without a full stop (docs/product/class-listener/ORDER.md, 3).
import { describe, expect, it } from 'vitest';
import { summarise } from '../../../listener/summary';
import type { Line, Part, Summary } from '../../../listener/core/types';
import { heard, info, noGate, unsourced } from './support';

const run = (...said: Parameters<typeof heard>) => summarise(info(), heard(...said), 'rules', noGate.gate);
const of = (s: Summary, part: Part): Line[] => s.lines.filter(l => l.part === part), kid = (s: Summary, child: string) => of(s, 'child').filter(l => l.child === child).map(l => l.quote);
const childless = (s: Summary) => [...of(s, 'child'), ...of(s, 'parent')];

describe('for each child, only what was said about this child', () => {
  it.each([
    ['very good mira straight legs', 'Mira'], ['kabir bend your knees', 'Kabir'], ['anaya ghutne seedhe rakho', 'Anaya'], ['shabash rehan', 'Rehan'], ['zoya ne bahut accha balance kiya', 'Zoya'],
    ['ज़ोया बहुत अच्छा', 'Zoya'], ['मीरा घुटने सीधे रखो', 'Mira'], ['meera well done', 'Mira'], ['Well done, Kabir!', 'Kabir'], ['priya nice hold', 'Priya Sharma'], ['kabir phir se karo haath upar', 'Kabir'],
  ])('%s', async (say, child) => { const w = heard(say), s = await summarise(info(), w, 'rules', noGate.gate); expect(kid(s, child), JSON.stringify(s)).toHaveLength(1); expect(new Set(childless(s).map(l => l.child))).toEqual(new Set([child])); expect(unsourced(w, s.lines)).toEqual([]); });
  it.each(['good well done', 'very good', 'bahut accha', 'शाबाश', 'that is it keep going', 'well done everyone', 'she tried so hard', 'usne bahut mehnat ki', 'very good zoravar', 'zoravar bend your knees', 'aarav ne accha kiya', 'very good mirza', 'myra well done'])('given to no child: %s', async say => { const s = await run('mira come here', say); expect(childless(s)).toEqual([]); });
  it('praise without a name is told, not hidden', async () => { const s = await run('good well done'); expect(s.dropped).toEqual([{ text: 'good well done', why: expect.stringMatching(/no name/i) }]); });
  it.each(['very good mira kabir bend your knees', 'mira dekho kabir kitna accha kar raha hai', 'mira look at him very good', 'do it like mira very good', 'very good next to mira', "mira's mummy was very good", 'mira did you do your cartwheel', 'accha mira ab tum aao', 'very good now mira your turn', 'mira is better than kabir', 'mira sabse accha hai', 'mira 9 out of 10 well done', 'zoravar very good mira sit down'])('nobody can say, or nobody may: %s', async say => { expect(childless(await run(say))).toEqual([]); });
  it('two joined names: the words belong to each', async () => { const s = await run('mira and kabir very good balance'); expect(kid(s, 'Mira')).toEqual(kid(s, 'Kabir')); expect(kid(s, 'Mira')).toHaveLength(1); });
  it('a new part of the speech: the praise before it stays with the first child', async () => { const s = await run('very good mira now kabir bend your knees'); expect(kid(s, 'Mira')).toEqual(['very good mira']); expect(kid(s, 'Kabir')).toEqual(['now kabir bend your knees']); });
  it('a silence between two children cuts the stretch', async () => { const w = heard({ say: 'very good mira kabir bend your knees', gaps: { 3: 0.8 } }), s = await summarise(info(), w, 'rules', noGate.gate); expect(kid(s, 'Mira')).toEqual(['very good mira']); expect(kid(s, 'Kabir')).toEqual(['kabir bend your knees']); const k = of(s, 'child').find(l => l.child === 'Kabir')!; expect(k.from).toBeCloseTo(w.utterances[0].words[3].from); expect(k.to).toBeCloseTo(w.utterances[0].to); });
  it('a name the engine was not sure of is given to nobody, and said', async () => { const s = await run({ say: 'very good mira', doubtful: ['mira'] }); expect(childless(s)).toEqual([]); expect(s.dropped[0].why).toMatch(/name.*not.*clear/i); expect(s.nothingHeard).toContain('Mira'); });
  it('what did not sound like the coach is no word of the coach', async () => { const s = await run({ say: 'mira very bad balance', voice: 'other' }, { say: 'kabir good balance', voice: 'unsure' }); expect(childless(s).map(l => l.child)).toEqual(['Kabir']); });
  it('a listed name that is also a word', async () => { const s = await summarise(info({ children: ['Diya', 'Mira'] }), heard('usne ball diya bahut accha', 'very good diya'), 'rules', noGate.gate); expect(kid(s, 'Diya')).toEqual(['very good diya']); });
  it('not more than four lines for one child, and the same words once', async () => { const s = await run(...Array.from({ length: 9 }, () => 'very good mira'), ...['knees', 'arms', 'legs', 'back', 'toes', 'elbows'].map(x => `mira straight ${x}`)); expect(kid(s, 'Mira').length).toBeLessThanOrEqual(4); expect(new Set(kid(s, 'Mira')).size).toBe(kid(s, 'Mira').length); });
});

describe('important moments', () => {
  it.each([
    ['kabir gir gaya', 'injury', 'Kabir'], ['zoya has hurt her knee', 'injury', 'Zoya'], ['chot lagi kya', 'injury', null], ['अनाया गिर गई', 'injury', 'Anaya'], ['mira is crying', 'upset', 'Mira'], ['रेहान रो रहा है', 'upset', 'Rehan'], ['kabir pushed rehan', 'safety', null],
    ['stop everybody the floor is wet', 'safety', null], ['stop running', 'safety', null], ['bhago mat gir jaoge', 'safety', null], ['mat ke bahar mat jao', 'safety', null], ['दौड़ो मत', 'safety', null],
    ['mira pehli baar cartwheel kiya', 'first-success', 'Mira'], ['kabir you did it first time', 'first-success', 'Kabir'], ['anaya ne khud se kar liya', 'first-success', 'Anaya'], ['रेहान ने पहली बार किया', 'first-success', 'Rehan'], ['zoya finally did her forward roll', 'first-success', 'Zoya'],
  ])('%s', async (say, important, child) => { const w = heard(say), s = await summarise(info(), w, 'rules', noGate.gate); expect(of(s, 'important').map(l => [l.important, l.child]), JSON.stringify(s)).toEqual([[important, child]]); expect(of(s, 'important')[0].by).toBe('rules'); expect(unsourced(w, s.lines)).toEqual([]); });
  it.each(['the first time we do it slowly', 'jump and land on both feet', 'kick the ball', 'pretend to cry like a baby', 'next time we will try the cartwheel', 'do it by yourself', 'be careful with your knees'])('no moment: %s', async say => { expect(of(await run(say), 'important').filter(l => l.important !== 'safety')).toEqual([]); });
  it('a child on a fall is in no parent draft and in no line for the child', async () => { const s = await run('kabir gir gaya', 'kabir ko chot lagi hai', 'very good kabir straight legs', 'kabir good balance'); expect(childless(s).map(l => l.quote).join()).not.toMatch(/gir|chot/); });
  it('a child calls that somebody fell: it counts, whoever says it', async () => { expect(of(await run({ say: 'kabir fell down', voice: 'other' }), 'important')).toHaveLength(1); });
  it('one fall spoken of three times in a row is one moment with three sources', async () => { const s = await run('kabir gir gaya', 'chot lagi kya', 'dard ho raha hai'); expect(of(s, 'important')).toHaveLength(1); expect(of(s, 'important')[0].utterances).toEqual(['u1', 'u2', 'u3']); });
});

describe('the class, the next class, the parents, nothing heard', () => {
  it.each([["let's start with the warm up", 'done'], ['ab hum cartwheel karenge', 'done'], ['अब हम कार्टव्हील करेंगे', 'done'], ['everybody did the balance beam very well', 'worked'], ['sabne bahut accha kiya', 'worked'], ['सबने बहुत अच्छा किया', 'worked'], ['this is too hard for everyone', 'hard'], ['balance beam sabko mushkil lag raha hai', 'hard'],
    ['next class we will do the forward roll', 'next'], ['agli baar rassi lana hai', 'next'], ['अगली क्लास में बैलेंस करेंगे', 'next'], ['practise at home please', 'next'], ['ghar pe practice karna', 'next']] as [string, Part][])('%s: %s', async (say, part) => { const w = heard(say), s = await summarise(info(), w, 'rules', noGate.gate); expect(s.lines.map(l => [l.part, l.child]), JSON.stringify(s)).toEqual([[part, null]]); expect(unsourced(w, s.lines)).toEqual([]); });
  it('a parent draft needs two things said of the child, one of them good; it holds no other child', async () => {
    const w = heard('very good mira straight legs', 'mira phir se karo haath upar', 'kabir bend your knees', 'kabir straight back', 'zoya good balance'), s = await summarise(info(), w, 'rules', noGate.gate); expect(of(s, 'parent').map(l => l.child)).toEqual(['Mira']);
    const [p] = of(s, 'parent'); expect(p.text).toContain('Mira'); expect(p.text).toContain('very good mira straight legs'); expect(p.utterances).toEqual(['u1', 'u2']); expect(unsourced(w, s.lines)).toEqual([]);
  });
  it('(f) names the children nobody spoke of, in the order of the list', async () => { expect((await run('very good mira', 'kabir gir gaya', 'zoya come here')).nothingHeard).toEqual(['Anaya', 'Rehan', 'Priya Sharma']); });
  it('an empty class', async () => { const s = await run(); expect(s).toMatchObject({ lines: [], ai: 'rules', sent: [], note: null, nothingHeard: info().children }); });
  it('no score, no comparison, no doctor in any line', async () => { expect((await run('mira is the best in class', 'kabir ten out of ten well done', 'zoya faster than others very good', 'rehan good his mummy is a doctor', 'anaya sabse tez very good')).lines.filter(l => l.part !== 'important')).toEqual([]); });
  it('each line has its own id', async () => { const s = await run('very good mira', 'kabir gir gaya', 'next class we do cartwheel'); expect(new Set(s.lines.map(l => l.id)).size).toBe(s.lines.length); });
});

it('an hour, 6,000 words: under 3 seconds here, and the phone gets its breath in between', async () => {
  const base = ['very good mira straight legs', 'ghutne modo aur upar dekho', 'okay everyone line up please quickly', 'kabir phir se karo haath upar', 'ab hum cartwheel karenge sab log ready', 'nice jump keep going one more time', 'anaya ne bahut accha balance kiya aaj'];
  const w = heard(...Array.from({ length: 1000 }, (_, i) => `${base[i % 7]} ${'abcdefghij'[i % 10]}${'klmnopqrst'[Math.floor(i / 10) % 10]}`)); let breaths = 0; const t = setInterval(() => { breaths++; }, 1), start = performance.now();
  const s = await summarise(info(), w, 'rules', noGate.gate); clearInterval(t); expect(performance.now() - start).toBeLessThan(3000); expect(breaths).toBeGreaterThan(3); expect(unsourced(w, s.lines)).toEqual([]);
});

describe('found by saying more to it (P512)', () => {
  it.each(['my cartwheel was very good', 'your cartwheel was very good', "kabir's brother was very good", 'no mira not like that', 'not you mira kabir very good', 'very good aarav keep your arms up mira', 'the ball fell down', 'kabir ki bottle gir gayi', 'where is anaya today', 'rehan is the fastest'])('no line at all: %s', async say => { expect((await run(say)).lines).toEqual([]); });
  it.each<[string, Part, string | null, Line['important']]>([['mira is not feeling well', 'important', 'Mira', 'injury'], ["zoya's knee is bleeding", 'important', 'Zoya', 'injury'], ["don't climb on the vault without me", 'important', null, 'safety'], ['water has spilled on the floor', 'important', null, 'safety'], ['all the children tried their best', 'worked', null, null], ['nobody could do the handstand', 'hard', null, null], ['kabir practise your cartwheel at home', 'next', 'Kabir', null], ['priya sharma did a super handstand', 'child', 'Priya Sharma', null]])('%s', async (say, part, child, important) => { const w = heard(say), s = await summarise(info(), w, 'rules', noGate.gate); expect(s.lines.map(l => [l.part, l.child, l.important, l.quote])).toEqual([[part, child, important, say]]); expect(unsourced(w, s.lines)).toEqual([]); });
});
