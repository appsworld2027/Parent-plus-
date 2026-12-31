// A sign that something may be wrong wins over a first success (docs/product/class-listener/CONTRACT.md, decision 27e): the sentence is judged for worry as if it were not praised. Invented names and sentences.
import { describe, expect, it } from 'vitest';
import { summarise } from '../../../listener/summary';
import { heard, info, noGate } from './support';

const run = (...said: Parameters<typeof heard>) => summarise(info(), heard(...said), 'rules', noGate.gate);
describe('on top under "Please look", and no first success', () => {
  it.each([
    'rehan ka haath fas gaya pehli baar', 'anaya ka haath machine mein atak gaya pehli baar', 'मीरा का हाथ फँस गया पहली बार', 'zoya ka chehra peela pad gaya pehli baar', 'zoya ki ungli neeli pad gayi pehli baar', 'rehan ke haath pe daane ho gaye pehli baar',
    'rehan pehli baar akela reh gaya', 'mira you trapped your finger for the first time', 'mira you locked yourself in for the first time', 'mira you refused water for the first time', 'zoya ne pehli baar susu kar diya',
    // True successes, and the known cost of 27e: "stopped" and "without" may also be a sign of trouble.
    'kabir stopped the ball for the first time', 'mira first time without support',
    'shabash mira, mira ka haath fas gaya pehli baar', 'very good rehan pehli baar haath atak gaya',
  ])('%s', async say => {
    const { lines } = await run(say); expect(lines.filter(l => l.part === 'important').map(l => [l.important, l.quote])).toEqual([['look', say]]); expect(lines.filter(l => l.part === 'child' || l.part === 'parent')).toEqual([]);
  });
});
it('it takes praise right before it back, as it did before the rule of the first time', async () => {
  const { lines } = await run('very good mira', { say: 'mira ka haath fas gaya pehli baar', soon: 1 }); expect(lines.filter(l => l.part === 'child')).toEqual([]);
});
it('a first time without any such sign stays a first success', async () => {
  const { lines } = await run('rehan you floated for the first time'); expect(lines.map(l => l.important)).toContain('first-success'); expect(lines.map(l => l.important)).not.toContain('look');
});
it('by himself, without the words "first time", stands where it stood before', async () => {
  const { lines } = await run('zoya ne akele kar liya'); expect(lines.filter(l => l.part === 'important').map(l => l.important)).toEqual(['first-success']);
});
it('a sure name beside a near name in one "first time" sentence gives no child a line', async () => {
  for (const say of ['mira ne kabeer ke saath pehli baar poora gaana gaaya', 'kabeer mira ne pehli baar poora gaana gaaya']) { const { lines } = await run(say); expect(lines.filter(l => l.child !== null || l.important === 'first-success'), say).toEqual([]); }
});
