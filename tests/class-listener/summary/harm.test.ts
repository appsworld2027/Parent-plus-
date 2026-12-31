// Harm is never lost and never leaves; a first success is no question; whoever was spoken of was heard (docs/product/class-listener/CONTRACT.md, decisions 6 and 15).
import { describe, expect, it, vi } from 'vitest';
// The AI step stays in the code but is off (decision 19a); here it is tested as on.
vi.mock('../../../listener/summary/switch', () => ({ AI_OFF: null, DRAFTS_OFF: null }));
import { summarise } from '../../../listener/summary';
import type { Important, Summary } from '../../../listener/core/types';
import { gateWith, heard, info, noGate, unsourced } from './support';

const run = (...said: Parameters<typeof heard>) => summarise(info(), heard(...said), 'rules', noGate.gate);
const moments = (s: Summary) => s.lines.filter(l => l.part === 'important').map(l => [l.important, l.child]);
const childless = (s: Summary) => s.lines.filter(l => l.part === 'child' || l.part === 'parent');

const HARM: [string, Important, string | null][] = [
  // Found by the reviewer.
  ['zoya head bumped on the beam', 'injury', 'Zoya'], ['zoya head hit the floor in the roll', 'injury', 'Zoya'], ['zoya is not breathing after the roll', 'injury', 'Zoya'], ['zoya arm broken', 'injury', 'Zoya'], ['zoya ro rahi hai koi usko dekho', 'upset', 'Zoya'], ['koi gir gaya', 'injury', null],
  ['nobody is looking zoya is bleeding', 'injury', 'Zoya'], ['a chair fell on zoya', 'injury', 'Zoya'], ['the ball hit zoya in the face', 'injury', 'Zoya'], ['floor pe paani hai', 'safety', null],
  // Others of the same kinds.
  ['kabir banged his knee on the wall', 'injury', 'Kabir'], ['mira hit her head very good roll', 'injury', 'Mira'], ['kabir cannot breathe', 'injury', 'Kabir'], ['anaya ko saans nahi aa rahi', 'injury', 'Anaya'], ['rehan ka haath toot gaya', 'injury', 'Rehan'], ['mira cut her finger', 'injury', 'Mira'],
  ['रेहान को चक्कर आ रहा है', 'injury', 'Rehan'], ['ज़ोया के सिर में चोट लगी', 'injury', 'Zoya'], ['कोई गिर गया', 'injury', null], ['मीरा रो रही है कोई देखो', 'upset', 'Mira'], ['फर्श पर पानी है', 'safety', null], ['zoya vomited', 'injury', 'Zoya'], ['zoya is dizzy', 'injury', 'Zoya'],
  ['no one is coming kabir fell down', 'injury', 'Kabir'], ['kabir ko ball lagi', 'injury', 'Kabir'], ['anaya ke upar chair gir gayi', 'injury', 'Anaya'], ['the bat hit rehan', 'injury', 'Rehan'], ['someone fell off the bench', 'injury', null], ['careful zoya is bleeding', 'injury', 'Zoya'], ['zoya fell off the chair', 'injury', 'Zoya'],
  ['mira has a fever', 'injury', 'Mira'], ['kabir fainted', 'injury', 'Kabir'], ['mira is scared of the beam', 'upset', 'Mira'], ['koi ro raha hai', 'upset', null], ['there is water on the floor', 'safety', null], ['zameen pe juice gir gaya', 'safety', null], ['dard nahi ja raha', 'injury', null], ['koi nahi hai yahan kabir gir gaya', 'injury', 'Kabir'],
];
describe('harm is an important moment, and never a line for the child', () => {
  it.each(HARM)('%s', async (say, important, child) => { const w = heard(say), s = await summarise(info(), w, 'rules', noGate.gate); expect(moments(s), JSON.stringify(s)).toEqual([[important, child]]); expect(childless(s)).toEqual([]); expect(unsourced(w, s.lines)).toEqual([]); if (child) expect(s.nothingHeard).not.toContain(child); });
  it.each(['nobody fell', 'koi nahi gira', 'kisi ko chot nahi lagi', 'kabir is not hurt', 'the ball fell down', 'kabir ki bottle gir gayi', 'the chair fell down', 'cut the paper', 'kabir ko accha laga', 'hit the ball with your bat', 'dont forget to breathe', 'किसी को चोट नहीं लगी', 'mira ne pencil gira di'])('no harm: %s', async say => { expect(moments(await run(say))).toEqual([]); });
});
describe('no passage with harm goes to an AI', () => {
  const extra = ['mira did not fall very good balance', 'kabir was not scared very good roll', 'mira cut the paper very well', 'rehan is not sad good jump', 'anaya no tears very good balance', 'मीरा नहीं रोई बहुत अच्छा'];
  it.each([...HARM.map(h => h[0]), ...extra])('%s', async say => { const w = gateWith({ ok: false, code: 'FULL' }); await summarise(info(), heard(say, 'very good priya straight legs'), 'groq-feedback', w.gate); expect(w.seen[0].passages.map(p => p.text)).toEqual(['very good Child F straight legs']); });
});

describe('a first success, told as done', () => {
  it.each(['zoya did it for the first time', 'zoya did it by herself', 'zoya did it on her own', 'zoya did this without help', 'zoya managed to do it by herself', 'zoya did it finally', 'zoya ne akele kar liya', 'ज़ोया ने खुद से किया', 'ज़ोया ने पहली बार किया', 'okay zoya did that all by herself'])('%s', async say => { expect(moments(await run(say))).toEqual([['first-success', 'Zoya']]); });
  it.each(['zoya did you do it by yourself', 'did zoya do it for the first time', 'zoya will you do it by yourself', 'zoya kya tumne khud kiya', 'zoya can you do it on your own', 'zoya try to do it by yourself'])('only asked: %s', async say => { expect(moments(await run(say))).toEqual([]); });
});

describe('heard, or not', () => {
  it.each(['zoya vomited', 'zoya is dizzy', 'zoya did good', 'zoya sneezed', 'zoya is limping', 'zoya looking good', 'ज़ोया को बुखार है', 'zoya was good', 'zoya has a headache'])('heard: %s', async say => { expect((await run(say)).nothingHeard).not.toContain('Zoya'); });
  it.each(['zoya', 'is zoya here', 'zoya present', 'good morning zoya', 'zoya aarav kabir', 'zoya yes', 'ज़ोया आई है'])('only called: %s', async say => { expect((await run(say)).nothingHeard).toContain('Zoya'); });
});

describe('whose praise it is', () => {
  it.each(['mira wait very good jump', 'mira ruko bahut accha jump', 'wait mira very good jump', 'mira come here very good jump', 'mira sit down well done', 'मीरा रुको बहुत अच्छा', 'mira stop good job'])('to nobody: %s', async say => { expect(childless(await run(say))).toEqual([]); });
  // Hers most likely, but something is left over behind the praise or before it: the closed order gives no line (decision 22), and the words are listed.
  it.each(['very good mira sit down', 'mira very good come here', 'mira stand straight very good'])('no line since decision 22, and listed: %s', async say => { const s = await run(say); expect(childless(s)).toEqual([]); expect(s.dropped.map(d => d.text)).toEqual([say]); });
  it.each(['very good mira', 'mira very good', 'mira straight legs'])('still hers: %s', async say => { expect(childless(await run(say)).map(l => l.child)).toEqual(['Mira']); });
  it.each(['mira if you do it well i will be happy', 'mira i want you to do it well', 'mira agar accha kiya to maza aayega', 'mira you will do it well', 'mira i wish you worked hard', 'मीरा अगर अच्छा किया तो ताली'])('a wish or a condition is no fact: %s', async say => { expect(childless(await run(say))).toEqual([]); });
  it('a child called Raha is not every "raha"', async () => { const s = await summarise(info({ children: ['Raha', 'Mira'] }), heard('accha kar raha hai', 'bahut accha kar raha', 'अच्छा कर रहा है', 'very good raha'), 'rules', noGate.gate); expect(childless(s).filter(l => l.part === 'child').map(l => [l.child, l.quote])).toEqual([['Raha', 'very good raha']]); });
});
