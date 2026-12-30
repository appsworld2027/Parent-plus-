// Doubtful words (VL-D-01 to 06, 08): every expected mark below was worked out by hand.
import { describe, expect, it, test } from 'vitest';
import { groups, isMarked, mark, STEPS, type Strictness } from '../../admin/voice-lab/doubt/doubts';
import type { Quality, Transcript, Word } from '../../supabase/functions/_shared/voice-lab/contract';

/** One word a second, so a word's place is its second. */
const heard = (text: string, engine = 'one', score: number | null = null): Transcript => {
  const words: Word[] = text.split(' ').filter(Boolean).map((t, i) => ({ text: t, from: i, to: i + 1, timed: 'engine', score }));
  return { engine, text, pieces: [], words, ms: 1, firstMs: null, lagMs: null };
};
const none = { voiceIsolation: null, noiseSuppression: null, autoGainControl: null, echoCancellation: null };
const quality = (loudAt: number[]): Quality => ({ seconds: 9, missing: 0, tooQuiet: 0, tooLoud: 0, noise: -50, speech: -20, loudAt, asked: none, on: none });
const run = (a: string, b: string | string[] | null, o: { loud?: number[]; names?: string[]; step?: Strictness; score?: number | null; trusted?: boolean } = {}) =>
  mark(heard(a, 'one', o.score ?? null), b === null ? [] : [b].flat().map((t, i) => heard(t, `other-${i}`)), o.loud ? quality(o.loud) : null, o.names ?? [], o.step ?? 3, o.trusted ?? false);
/** "beam>team": the words marked as heard differently, with the other's wording. */
const differ = (a: string, b: string, step: Strictness = 3) => run(a, b, { step }).filter(m => m.reasons.includes('HEARD_DIFFERENTLY')).map(m => `${m.text}>${m.other}`);

describe('two engines (VL-D-02)', () => {
  test.each([
    ['English', 'Mira was brave on the beam today.', 'Mira was brave on the team today', ['beam>team']],
    ['Hindi', 'मीरा ने आज अच्छा किया।', 'मीरा ने आज अच्छा खेला।', ['किया।>खेला']],
    ['Hinglish', 'कबीर ने आज class में jump किया', 'Kabir ne aaj क्लास में dance kiya', ['jump>dance']],
    ['more words there', 'she was so focused', 'she was very very focused', ['so>very very']],
    ['two words against two', 'the big red ball', 'the pig bed ball', ['big>pig', 'red>bed']],
    ['words nobody else heard', 'the big red ball fell down', 'the ball fell down', ['big>', 'red>']],
    ['a word only the other heard goes with the word before it', 'मैं ठीक हूँ', 'मैं ठीक नहीं हूँ', ['ठीक>ठीक नहीं']],
    ['at the very beginning it goes with the first word', 'he can jump', 'not he can jump', ['he>not he']],
    ['at the end', 'do it again', 'do it again now', ['again>again now']],
    ['capitals and stops are no difference', 'Well done, Mira!', 'well done mira', []],
    ['the same word in other letters is no difference', 'क्लास अच्छी थी', 'class achchhi thi', []],
    ['a joined word against two', 'the warm-up was good', 'the warm up was good', []],
    ['an apostrophe stays whole', 'we do it here', "we don't it here", ["do>don't"]],
  ])('%s', (_, a, b, want) => { expect(differ(a, b)).toEqual(want); });
  it('what both heard is sure, and only that', () => {
    expect(run('Mira was brave today', 'Mira was grave today').map(m => m.state)).toEqual(['sure', 'sure', 'doubtful', 'sure']);
  });
  it('two texts with next to nothing in common: no word is sure', () => {
    const m = run('This is the only way to the nation.', 'Clap your hands and jump to it'); expect(m.every(w => w.state === 'doubtful' && w.reasons.includes('HEARD_DIFFERENTLY'))).toBe(true);
    expect(m.map(w => w.other).join(' ').replace(/\s+/g, ' ').trim()).toBe('Clap your hands and jump to it');
  });
  it('an engine that heard no word: no word is sure', () => { expect(run('Thank you', '').map(m => [m.state, m.other])).toEqual([['doubtful', ''], ['doubtful', '']]); });
  it('of several others, one that differs is enough', () => { expect(run('Mira was brave', ['Mira was brave', 'Mira was grave']).map(m => m.other)).toEqual([null, null, 'grave']); });
});

describe('one listener (VL-D-04)', () => {
  it('no word is called sure', () => { const m = run('Mira was brave today', null, { score: 1, trusted: true }); expect(m).toHaveLength(4); for (const w of m) { expect(w.state).toBe('doubtful'); expect(w.reasons).toEqual(['ONE_LISTENER']); } });
  it('the same engine asked twice is still one listener', () => { const a = heard('Mira was brave', 'same'); expect(mark(a, [heard('Mira was brave', 'same')], null, [], 3, true).every(m => m.state === 'doubtful' && m.reasons[0] === 'ONE_LISTENER')).toBe(true); });
  it('no word at all', () => { expect(run('', null)).toEqual([]); expect(run('', 'words here')).toEqual([]); });
});

describe('the engine’s own score (VL-D-03)', () => {
  it('Whisper’s changes nothing: 0 and 1 give the same marks', () => {
    const at = (score: number) => STEPS.map(step => run('Mira was brave today', 'Mira was grave today', { score, step }).map(m => [m.state, m.reasons])); expect(at(0)).toEqual(at(1));
  });
  it('a trusted low score is a reason, a high one does not take a doubt away', () => {
    expect(run('Mira ran', 'Mira ran', { score: 0.1, trusted: true }).map(m => m.reasons)).toEqual([['LOW_SCORE'], ['LOW_SCORE']]);
    expect(run('Mira ran', 'Mira sang', { score: 1, trusted: true }).map(m => m.state)).toEqual(['sure', 'doubtful']);
  });
  it('no score is no reason', () => { expect(run('Mira ran', 'Mira ran', { trusted: true }).map(m => m.state)).toEqual(['sure', 'sure']); });
});

describe('names of my list (VL-D-05)', () => {
  const names = ['Mira', 'Kabir', 'Vihaan', 'May', 'Aarav'], near = (text: string, step: Strictness = 3) => run(text, text, { names, step }).filter(m => m.reasons.includes('NEAR_NAME')).map(m => `${m.text}~${m.name}`);
  test.each([
    ['the name itself', 'Mira and Kabir ran', []], ['the name in Hindi letters', 'मीरा और कबीर आए', []], ['the name with an ending', "it is Mira's turn", []],
    ['another spelling', 'Meera and Vihan ran', ['Meera~Mira', 'Vihan~Vihaan']], ['with a comma', 'today Meera, ran', ['Meera,~Mira']], ['both in one sentence', 'Arav and Aarav ran', ['Arav~Aarav']],
    ['an ordinary word that is spelled like a name', 'it may rain', []], ['a name of nobody on the list', 'Neha ran', []],
  ])('%s', (_, text, want) => { expect(near(text)).toEqual(want); });
  test.each([
    ['side by side', 'today Meera Kabeer ran fast', ['Meera~Mira', 'Kabeer~Kabir']], ['the first is right', 'today Mira Kabeer ran fast', ['Kabeer~Kabir']], ['the second is right', 'today Meera Kabir ran fast', ['Meera~Mira']],
    ['a surname of nobody behind it', 'today Meera Sharma ran fast', ['Meera~Mira']], ['three', 'today Meera Kabeer Vihan ran', ['Meera~Mira', 'Kabeer~Kabir', 'Vihan~Vihaan']], ['with a comma', 'today Meera, Kabeer, ran', ['Meera,~Mira', 'Kabeer,~Kabir']],
    ['twice', 'today Meera Kabeer ran and Meera Kabeer sang', ['Meera~Mira', 'Kabeer~Kabir', 'Meera~Mira', 'Kabeer~Kabir']], ['both right', 'today Mira Kabir ran fast', []], ['nobody on the list', 'today Neha Gupta ran fast', []],
  ])('two names without a word between them, %s', (_, text, want) => { expect(near(text)).toEqual(want); });
  it('twice in a text: marked twice', () => { expect(near('Meera ran and Meera sang')).toEqual(['Meera~Mira', 'Meera~Mira']); });
  it('no list, no mark', () => { expect(run('Meera ran', 'Meera ran').every(m => m.state === 'sure' && m.name === null)).toBe(true); });
});

describe('loud noise (VL-D-06)', () => {
  it('the word of that second carries the reason', () => { expect(run('one two three four', 'one two three four', { loud: [2] }).map(m => m.reasons)).toEqual([[], [], ['LOUD_NOISE'], []]); });
  it('together with another reason it is too noisy', () => { expect(run('one two three four', 'one two free four', { loud: [2] })[2]).toMatchObject({ state: 'noisy', reasons: ['HEARD_DIFFERENTLY', 'LOUD_NOISE'], other: 'free' }); });
  it('alone it is too noisy as well', () => { expect(run('one two', 'one two', { loud: [0] })[0]).toMatchObject({ state: 'noisy', reasons: ['LOUD_NOISE'] }); });
  it('with one listener both reasons stay listed', () => { expect(run('one two', null, { loud: [0] }).map(m => [m.state, m.reasons])).toEqual([['noisy', ['ONE_LISTENER', 'LOUD_NOISE']], ['doubtful', ['ONE_LISTENER']]]); });
});

describe('what counts as marked (CONTRACT.md section 9)', () => {
  it('a reason other than "only one engine listened"', () => { expect(run('one two', null, { loud: [0] }).map(isMarked)).toEqual([true, false]); expect(run('one two', 'one too', { step: 5 }).map(isMarked)).toEqual([false, true]); });
});

describe('strictness (VL-D-08)', () => {
  const texts: [string, string][] = [['Meera did a good cartwheel on the big beam', 'Mira did a good cart wheel on a big beam'], ['मीरा ने आज बहुत अच्छा किया', 'मिरा ने आज बहुत अछा खेला'], ['कबीर ने warm up अच्छा किया', 'Kabir ne warm up acha kiya']];
  it('stricter never marks fewer words, and never takes a reason away', () => {
    for (const [a, b] of texts) for (const score of [0.05, 0.3, 0.5, 0.7, 0.9]) { let before = run(a, b, { step: 1, score, trusted: true, loud: [3], names: ['Mira', 'Kabir'] });
      for (const step of STEPS.slice(1)) { const now = run(a, b, { step, score, trusted: true, loud: [3], names: ['Mira', 'Kabir'] }); before.forEach((m, i) => { for (const r of m.reasons) expect(now[i].reasons, `${a} ${step}`).toContain(r); if (m.state !== 'sure') expect(now[i].state).not.toBe('sure'); }); before = now; } }
  });
  it('each step does something: the score', () => { expect(STEPS.map(step => run('a b', 'a b', { step, score: 0.5, trusted: true })[0].state)).toEqual(['sure', 'sure', 'doubtful', 'doubtful', 'doubtful']); });
  it('two spellings that sound alike count as different from step 4', () => { expect(STEPS.map(step => differ('the sheep ran', 'the ship ran', step))).toEqual([[], [], [], ['sheep>ship'], ['sheep>ship']]); });
  it('other letters are never another spelling', () => { expect(differ('क्लास अच्छी थी', 'class achchhi thi', 5)).toEqual([]); });
  it('what was heard differently is marked at the mildest step', () => { expect(differ('Mira was brave', 'Mira was grave', 1)).toEqual(['brave>grave']); });
});

describe('the list: words side by side that the other heard differently are one entry', () => {
  it('and its wording is the other’s, whole', () => { expect(groups(run('the big red ball fell', 'the small ball fell'))).toEqual([{ at: 1, count: 2, ours: 'big red', other: 'small', reasons: ['HEARD_DIFFERENTLY'], name: null, state: 'doubtful' }]); });
  it('other reasons stand word by word', () => { expect(groups(run('one two three', 'one two three', { loud: [0, 1] })).map(g => [g.at, g.count, g.other])).toEqual([[0, 1, null], [1, 1, null]]); });
  it('one listener alone makes no list; its other reasons do', () => { expect(groups(run('one two three', null))).toEqual([]); expect(groups(run('one two three', null, { loud: [1] })).map(g => g.at)).toEqual([1]); });
  it('taking every wording gives the other’s text', () => {
    for (const [a, b] of [['the big red ball fell', 'the small ball fell'], ['मैं ठीक हूँ', 'मैं ठीक नहीं हूँ'], ['so she ran', 'then he and she ran home']]) {
      const m = run(a, b), g = groups(m); let i = 0; const out: string[] = []; while (i < m.length) { const here = g.find(x => x.at === i); if (here) { if (here.other) out.push(here.other); i += here.count; } else out.push(m[i++].text); } expect(out.join(' ')).toBe(b);
    }
  });
});
