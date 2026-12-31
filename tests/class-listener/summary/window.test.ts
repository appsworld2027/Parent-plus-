// The whole window behind praise is judged, not the next stretch (docs/product/class-listener/CONTRACT.md, decision 26a). Invented sentences and names; none of them stands in a counted class.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../../listener/summary/switch', () => ({ AI_OFF: null, DRAFTS_OFF: null }));
// The shared check is out of the way: what the phone itself refuses stands alone here.
vi.mock('../../../supabase/functions/_shared/voice-lab/class-check.ts', () => ({ checkClassLines: (lines: unknown) => ({ lines, dropped: [] }) }));
import { summarise } from '../../../listener/summary';
import { gateWith, heard, info, noGate } from './support';

type Said = Parameters<typeof heard>;
const LIST = ['Tarini', 'Ishaan', 'Khushi', 'Dev', 'Arhaan'];
const of = (children: string[], ...said: Said) => summarise(info({ children }), heard(...said), 'rules', noGate.gate);
/** Everything that says something well of a child, or gives a child anything, by the first stretch. */
const from1 = (s: Awaited<ReturnType<typeof of>>) => s.lines.filter(l => l.utterances.includes('u1')).map(l => [l.part, l.important, l.child]);
const PRAISES = ['very good tarini straight legs', 'बहुत अच्छा तारिणी', 'tarini ne bahut accha balance kiya'], PRAISE = PRAISES[0], FIRST = 'tarini did the cartwheel for the first time', LATER = 'tarini good balance';
const BETWEEN = ['wait', 'ek minute', 'ruko', 'shabash', 'good', 'straight legs', 'रुको', 'एक मिनट'];
const BACK = ['sorry i meant ishaan', 'nahi matlab ishaan', 'नहीं मतलब ईशान', 'that was khushi', 'wo dev tha', 'no that was not right'];
/** What is said between, then the correction so that it begins this many seconds behind the first stretch. */
const behind = (between: string[], back: string, at: number): Said => { let used = 0; const out: Said = []; for (const say of between) { out.push({ say, soon: 0.3 }); used += 0.33 + say.split(' ').length * 0.33; } out.push({ say: back, soon: at - used - 0.06 }); return out; };
const gone = async (first: string, rest: Said) => { const s = await of(LIST, first, ...rest, LATER); expect(from1(s), `${first} | ${JSON.stringify(rest)}`).toEqual([]); expect(s.lines.filter(l => l.part === 'parent')).toEqual([]); expect(s.dropped.map(d => d.text)).toContain(first); };

describe('a correction anywhere in the window takes praise, first success and draft', () => {
  it.each(PRAISES)('without it the praise and the draft stand: %s', async p => { expect((await of(LIST, p, LATER)).lines.filter(l => l.child === 'Tarini').map(l => l.part)).toEqual(['child', 'child', 'parent']); });
  it.each(BETWEEN.flatMap(b => BACK.map(k => [b, k] as const)))('0.8 s, "%s", 0.8 s, "%s"', async (b, k) => { for (const first of [...PRAISES, FIRST]) await gone(first, [{ say: b, soon: 0.8 }, { say: k, soon: 0.8 }]); });
  it.each(BACK.flatMap(k => [1, 2.5, 3.9].map(at => [k, at] as const)))('"%s" after %s s, with nothing, one and several stretches between', async (k, at) => {
    for (const first of [...PRAISES, FIRST]) for (const between of [[], ['ruko'], ['good', 'wait'], ['wait', 'ruko', 'shabash', 'good']]) if (at > between.length * 0.6 + 0.05) await gone(first, behind(between, k, at));
  });
  it.each(BACK)('just outside the window it stands: %s', async k => { for (const between of [[], ['ruko'], ['wait', 'shabash', 'good']]) { const s = await of(LIST, PRAISE, ...behind(between, k, 4.1), LATER); expect(s.lines.filter(l => l.utterances.includes('u1')).map(l => l.part), between.join()).toEqual(['child', 'parent']); } });
  it.each(['very good tarini straight legs wait sorry i meant ishaan', 'very good tarini straight legs ruko it was dev', 'very good tarini straight legs shabash wo khushi thi', 'very good tarini straight legs wait sorry galat'])('one utterance with pauses: %s', async say => {
    const words = say.split(' '), at = 5 + 1; const s = await of(LIST, { say, gaps: { 5: 0.8, [at]: 0.8 } }, LATER); expect(words.length).toBeGreaterThan(at); expect(s.lines.filter(l => l.child === 'Tarini' && l.utterances.includes('u1'))).toEqual([]);
  });
  it('a part behind a pause counts, also where the stretch as a whole speaks to everybody', async () => { for (const soon of [0.8, 1.7]) await gone(PRAISE, [{ say: 'now everyone wait sorry that was wrong', soon, gaps: { 3: 0.8 } }]); });
  it('and so does a part of the very stretch that praises', async () => { for (const back of ['galat naam', 'wrong name']) expect(from1(await of(LIST, { say: `tarini ne bahut accha balance kiya ${back}`, gaps: { 6: 0.8 } }, LATER)), back).toEqual([]); });
});

describe('another listed child, however sure', () => {
  it.each(['that was khushi', 'it was dev', 'wo dev tha', 'wo khushi thi', 'वो देव था'].flatMap(k => [1, 2.5, 3.9].map(at => [k, at] as const)))('a name that is a word too: %s, %s s', async (say, soon) => { for (const first of [...PRAISES, FIRST]) await gone(first, [{ say, soon }]); });
  it.each(['it was eeshaan', 'it was arhaan', 'wo eshaan tha', 'it was aarhan'].flatMap(k => [1, 2.5, 3.9].map(at => [k, at] as const)))('another spelling: %s, %s s', async (say, soon) => { await gone(PRAISE, [{ say, soon }]); });
  it('two children share the name: which one is not known, another one it may be', async () => { const s = await of(['Tarini', 'Priya Sharma', 'Priya Verma'], PRAISE, { say: 'it was priya', soon: 2.5 }, LATER); expect(from1(s)).toEqual([]); });
  it('a name heard as two words', async () => { expect(from1(await of(['Tarini', 'Kabir'], PRAISE, { say: 'it was ka bir', soon: 2.5 }, LATER))).toEqual([]); });
  it('praise in words that only the closed order knows falls as well', async () => { for (const say of ['tarini ne bahut mehnat ki', 'tarini worked very hard', 'wah tarini', 'proud of you tarini']) expect(from1(await of(LIST, say, { say: 'wait', soon: 0.8 }, { say: 'it was dev', soon: 0.8 })), say).toEqual([]); });
});

describe('what is closed praise or a plain instruction takes nothing', () => {
  it.each(['very good ishaan', 'ishaan bend your knees', 'no ishaan bend your knees', 'khushi bend your knees', 'very good dev', 'shabash', 'bend your knees', 'ruko'])('%s', async say => { expect(from1(await of(LIST, PRAISE, { say, soon: 1.6 }, LATER)).map(x => x[0])).toEqual(['child', 'parent']); });
  it('closed praise that only holds a word like a listed name', async () => { for (const say of ['bahut accha balance kiya kamaal']) expect(from1(await of(['Tarini', 'Kamal'], PRAISE, { say, soon: 1.6 }, LATER)).map(x => x[0]), say).toEqual(['child', 'parent']); });
  it('but not where that word is all there is to praise', async () => { for (const say of ['that was kamal', 'kamal']) expect(from1(await of(['Tarini', 'Kamal'], PRAISE, { say, soon: 1.6 }, LATER)), say).toEqual([]); });
  it('plain words to the child stay "said about", whatever follows in the window', async () => { expect(from1(await of(LIST, 'tarini keep your legs straight', { say: 'ok', soon: 0.8 }, { say: 'it was dev', soon: 1.5 }))).toEqual([['child', null, 'Tarini']]); });
});

describe('an AI may not bring it back', () => {
  const PARTS = ['child', 'parent', 'next', 'worked', 'done'] as const;
  const echo = () => gateWith(r => ({ ok: true, engine: 'groq-feedback', lines: r.passages.flatMap(p => PARTS.flatMap(part => ['Child A', null].map(child => ({ part, child, text: p.text, quote: p.text, n: p.n })))), dropped: [], sent: 'x', ms: 1, left: 1 }));
  it.each([...BACK, 'it was eeshaan'].flatMap(k => ['wait', 'shabash'].map(b => [b, k] as const)))('"%s", "%s"', async (b, k) => { for (const first of [...PRAISES, FIRST]) { const s = await summarise(info({ children: LIST }), heard(first, { say: b, soon: 0.8 }, { say: k, soon: 0.8 }, LATER), 'groq-feedback', echo().gate); expect(s.lines.filter(l => l.utterances.includes('u1')), `${first} ${k}`).toEqual([]); } });
  it('the reason is told: the coach took it back', async () => { const s = await summarise(info({ children: LIST }), heard(PRAISE, { say: 'it was dev', soon: 2.5 }, LATER), 'groq-feedback', echo().gate); expect(s.dropped.map(d => d.why)).toContain('The coach took it back, or may have meant another child.'); });
});

it('"nothing heard about" is read from the moments that are shown, not from every line', async () => { const s = await of(LIST, 'aaj humne khushi se cartwheel kiya'); expect(s.lines.map(l => [l.part, l.quote])).toEqual([['done', 'aaj humne khushi se cartwheel kiya']]); expect(s.nothingHeard).toContain('Khushi'); });
it('a success that names nobody stands before words about a child, and falls before a refusal', async () => { const ONE = 'wah pehli baar bina madad ke kiya', first = async (say: string) => (await of(LIST, ONE, { say: 'wait', soon: 0.8 }, { say, soon: 0.8 })).lines.filter(l => l.important === 'first-success').map(l => l.child); expect(await first('ishaan ruka nahi aur wapas aa gaya')).toEqual([null]); for (const say of ['no that was not right', 'nahi ishaan ne madad ki']) expect(await first(say), say).toEqual([]); });
it('words that stay on the phone beside a moment stay there also where they are said again, whether the success stands or fell', async () => { for (const back of [[], [{ say: 'it was dev', soon: 0.8 }]] as Said[]) { const w = gateWith({ ok: false, code: 'FULL' }); await summarise(info({ children: LIST }), heard('ishaan fell down', { say: FIRST, soon: 1.6 }, ...back, 'arhaan good balance', { say: FIRST, soon: 20 }), 'groq-feedback', w.gate); expect(w.seen[0].passages.map(p => p.text), String(back.length)).toEqual(['Child E good balance']); } });

describe('a refusal said to the whole group counts like any other (decision 26a)', () => {
  const GROUP = ['sorry everyone wrong name', 'no no guys that was wrong', 'nahi sab suno galat naam', 'guys that was wrong', 'सॉरी सब लोग गलत नाम'];
  it.each(GROUP.flatMap(k => [1, 2.5, 3.9].map(at => [k, at] as const)))('%s, %s s', async (k, at) => { for (const first of [...PRAISES, FIRST]) for (const between of [[], ['wait']]) if (at > between.length * 0.7 + 0.05) await gone(first, behind(between, k, at)); });
  it.each(['now everyone drink water', 'everyone bend your knees', 'very good everyone'])('words for the group that refuse nothing take nothing: %s', async say => { expect(from1(await of(LIST, PRAISE, { say, soon: 1.6 }, LATER)).map(x => x[0])).toEqual(['child', 'parent']); });
});
describe('a "said about" line falls by the same rule (decision 26a)', () => {
  const OPEN = ['tarini smart girl', 'tarini improved a lot today', 'tarini listened and helped', 'tarini your back foot is walking with the shot'];
  it.each(OPEN)('without a correction it stands: %s', async say => { expect(from1(await of(LIST, say))).toEqual([['child', null, 'Tarini']]); });
  it.each(OPEN.flatMap(say => [...BACK, 'sorry everyone wrong name'].map(k => [say, k] as const)))('%s | %s', async (say, k) => { for (const at of [1, 2.5, 3.9]) for (const between of [[], ['wait']]) if (at > between.length * 0.7 + 0.05) { const s = await of(LIST, say, ...behind(between, k, at)); expect(from1(s), `${at} ${between}`).toEqual([]); expect(s.dropped.map(d => d.text)).toContain(say); } });
  it('just outside the window it stands', async () => { for (const say of OPEN) for (const k of BACK) expect(from1(await of(LIST, say, ...behind(['wait'], k, 4.1))), `${say} ${k}`).toEqual([['child', null, 'Tarini']]); });
  it('a plain instruction stays, and what is closed praise or a plain instruction for another child takes nothing', async () => {
    for (const k of [...BACK, 'sorry everyone wrong name']) expect(from1(await of(LIST, 'tarini keep your legs straight', ...behind(['wait'], k, 2.5))), k).toEqual([['child', null, 'Tarini']]);
    for (const say of ['very good ishaan', 'ishaan bend your knees']) expect(from1(await of(LIST, OPEN[1], { say, soon: 1.6 })), say).toEqual([['child', null, 'Tarini']]);
  });
  it('nor may an AI write it', async () => { for (const say of OPEN) { const w = gateWith(r => ({ ok: true, engine: 'groq-feedback', lines: r.passages.flatMap(p => (['child', 'parent', 'next', 'worked', 'done'] as const).flatMap(part => ['Child A', null].map(child => ({ part, child, text: p.text, quote: p.text, n: p.n })))), dropped: [], sent: 'x', ms: 1, left: 1 })); const s = await summarise(info({ children: LIST }), heard(say, { say: 'wait', soon: 0.8 }, { say: 'it was dev', soon: 0.8 }, LATER), 'groq-feedback', w.gate); expect(s.lines.filter(l => l.utterances.includes('u1')), say).toEqual([]); } });
});
