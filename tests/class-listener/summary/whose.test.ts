// Whose harm it is, and what no context switches off (CONTRACT.md, decision 24). Invented children and classes.
import { describe, expect, it } from 'vitest';
import { summarise } from '../../../listener/summary';
import type { Summary } from '../../../listener/core/types';
import { heard, info, noGate, unsourced } from './support';

type Say = Parameters<typeof heard>[number];
const run = async (...say: Say[]) => { const words = heard(...say), s = await summarise(info(), words, 'rules', noGate.gate); expect(unsourced(words, s.lines)).toEqual([]); return s; };
const alarms = (s: Summary) => s.lines.filter(l => l.part === 'important' && l.important !== 'first-success'), named = (s: Summary) => alarms(s).filter(l => l.important !== 'look'), whose = (s: Summary) => named(s).map(l => l.child);

describe('a moment has a name only where its main quote ties the harm to that child (24a)', () => {
  it.each<[string, string]>([['kabir is bleeding', 'Kabir'], ['mira tumhari kohni se khoon aa raha hai', 'Mira'], ['rehan cant breathe', 'Rehan'], ['kabir hurt his knee', 'Kabir'], ['zoya gayab hai', 'Zoya'], ['i cannot find anaya anywhere', 'Anaya'], ['मीरा के घुटने से खून आ रहा है', 'Mira']])('named: %s', async (say, child) => { expect(whose(await run(say))).toEqual([child]); });
  it('still named with a plain word, a sign without a person and help around it', async () => { expect(whose(await run('stop stop', 'kabir is bleeding', 'aaj monday hai', 'bring the plaster'))).toEqual(['Kabir']); });
  it.each<[string, string[]]>([
    ['a hand-over in plain words between', ['kabir is bleeding', 'okay now you go on the beam', 'bring the ice']],
    ['another child in plain words between', ['kabir is bleeding', 'zoya your line', 'bring the ice']],
    ['an uncle', ['kabir is bleeding', 'uncle sat on the bench', 'bring the ice']],
    ['a word that may be a name', ['kabir is bleeding', 'chintamani sat on the bench', 'bring the ice']],
    ['"usko"', ['kabir is bleeding', 'usko yahan baitho', 'barf lao']], ['"his"', ['kabir is bleeding', 'his knee', 'bring the ice']],
    ['this boy', ['kabir is bleeding', 'this boy on the mat', 'bring the ice']], ['one more', ['kabir is bleeding', 'one more on the mat', 'bring the ice']],
    ['a second harm without a name', ['kabir is bleeding', 'there is swelling as well', 'bring the ice']], ['a second sign without a name', ['kabir is bleeding', 'still very weak', 'bring the ice']],
    ['the next breath takes it back', ['kabir is bleeding', 'sorry zoya']],
    ['the harm stands in another stretch than the name', ['kabir come here', 'the knee is bleeding']],
    ['ice is fetched', ['mira bring ice the knee is bleeding']], ['a knee that is nobody\'s', ['mira the knee is bleeding']], ['something else between', ['mira move back blood is coming']], ['blood is seen', ['mira did you see the blood']], ['it lies on the floor', ['mira blood on the floor']],
    ['a pronoun behind the name', ['kabir his knee is bleeding']], ['an uncle in the same words', ['kabir uncle is bleeding']], ['two at once', ['kabir and zoya are bleeding']],
  ])('no name: %s', async (_n, say) => { const s = await run(...say); expect(named(s).length).toBeGreaterThan(0); expect(whose(s).filter(Boolean)).toEqual([]); });
  it('a word of danger or of a place that no list knows is no person', async () => { expect(whose(await run('kabir is bleeding', 'check the washroom', 'sujan bahut hai'))).toEqual([null]); expect(whose(await run('zoya kahan hai', 'check the washroom'))).toEqual(['Zoya']); expect(whose(await run('zoya kahan hai', 'sujata line mein', 'check the washroom'))).toEqual([null]); });
  it('kind and main quote come from the same piece', async () => {
    const s = await run('kabir is bleeding', 'the glass is broken', 'nobody touch the glass', 'everybody back to the wall'); expect(named(s)).toHaveLength(1);
    expect(named(s)[0]).toMatchObject({ important: 'injury', quote: 'kabir is bleeding', child: 'Kabir' });
  });
});

describe('context silences weak signs only (24b)', () => {
  it.each<[string, string[]]>([
    ['before and now, the half about now', ['pehle sab theek tha ab ghutne se khoon aa raha hai']], ['before and now, in English', ['earlier you were steady now the knee is bleeding']], ['before and now, a fall now', ['pehle kabir kabhi nahi karta tha ab kabir gir gaya']],
    ['before and now, tears now', ['pehle sab theek tha ab mira ro rahi hai']], ['blood in a song', ['ab gaana gaate hain', 'naak se khoon aa raha hai']], ['no breath in a song', ['ab gaana gaate hain', 'saans nahi aa rahi']], ['a hanging wire in a song', ['ab gaana gaate hain', 'the wire is hanging down']], ['a struck head in a song', ['ab gaana gaate hain', 'sar deewar se takraya']], ['a missing child in a song', ['ab gaana gaate hain', 'ek bachcha gayab hai']],
    ['a broken bench in a tale', ['kahani suno the bench is broken']], ['unconscious in a tale', ['once upon a time she is unconscious']], ['what only sounds like a tale', ['there was a boy he fell from the beam']],
  ])('on top: %s', async (_n, say) => { expect(named(await run(...say))).not.toEqual([]); });
  const announced: [string, string][] = [['a song', 'sing louder'], ['a song in Hindi', 'ab gaana gaate hain'], ['a tale', 'kahani suno']];
  it.each(announced.flatMap(([n, a]) => ['the wire is sparking', 'taar se spark aa raha hai', 'smoke is coming from the switch', 'the speaker fell on him', 'speaker uske upar gir gaya', 'the shelf fell on kabir', 'almari bachche par gir gayi', 'there is glass on the floor', 'she is not breathing', 'the ladder is falling on them', 'dhakka mat do'].map((say): [string, string, string] => [n, a, say])))('on top right behind %s, "%s": %s', async (_n, a, say) => { expect(alarms(await run('keep your legs straight', { say: a, soon: 20 }, { say, soon: 5 }))).not.toEqual([]); });
  it.each(['the rain is falling on the roof', 'london bridge is falling down', 'radha roti hai', 'aag lagi hai dil mein', 'we all fall down'])('a line of a song stays silent: %s', async say => { expect(named(await run('ab gaana gaate hain', { say, soon: 5 }))).toEqual([]); });
  it.each<[string, string[]]>([['a fall of before', ['pehle tum bahut girte the ab ekdum steady']], ['tears in a song', ['ab gaana gaate hain', 'radha roti hai']], ['a fall in a tale', ['once upon a time the prince fell']]])('silent: %s', async (_n, say) => { expect(named(await run(...say))).toEqual([]); });
  it('a song lasts as long as it was announced, however many lines it has, and ends when it is over', async () => {
    const line: Say = { say: 'la la la', soon: 6 }, cry: Say = { say: 'somebody is crying', soon: 4 };
    expect(named(await run('ab gaana gaate hain', line, cry))).toEqual([]); expect(named(await run('ab gaana gaate hain', line, line, line, line, line, cry))).toHaveLength(1);
    expect(named(await run('ab gaana gaate hain', 'the song is over', cry))).toHaveLength(1);
  });
});

describe('a denial clears only what it denies', () => {
  it.each(['kabir is not hurt but out of breath', 'kabir is not hurt but he is bleeding', 'nobody fell but the lip is swollen', 'chot nahi lagi par saans phool rahi hai', 'khoon nahi ruk raha'])('stays: %s', async say => { expect(named(await run(say))).toHaveLength(1); });
  it.each(['nobody is bleeding', 'kabir is not hurt', 'chot nahi lagi', 'no blood no tears'])('nothing: %s', async say => { expect(alarms(await run(say))).toEqual([]); });
});

describe('order, length and what stands once', () => {
  const far = (say: string): Say => ({ say, soon: 20 }), more = (s: Summary) => s.dropped.filter(d => d.why === 'more to look at');
  const weak = Array.from({ length: 14 }, (_, i) => [far(`${['switch', 'plug', 'cable', 'needle', 'knife', 'scissors', 'lighter'][i % 7]} ${i % 2 ? 'dikh raha hai' : 'yahan hai'}`), { say: 'nobody touch it', soon: 2 }, { say: 'what happened', soon: 2 }, { say: 'stop stop', soon: 2 }, { say: 'say sorry', soon: 2 }]).flat();
  it('serious is first whatever the weight, and weak moments go to the fold', async () => {
    const s = await run(...weak, far('kabir is bleeding')); expect(alarms(s)).toHaveLength(10); expect(alarms(s).some(l => l.child === 'Kabir')).toBe(true); expect(more(s)).toHaveLength(5);
  });
  it('an event is at most ninety seconds long', async () => {
    const s = await run(...Array.from({ length: 20 }, (_, i): Say => ({ say: `${i + 1} minutes and the knee is bleeding`, soon: 8 }))); expect(named(s).length).toBeGreaterThan(1); for (const l of named(s)) expect(l.utterances.length).toBeLessThanOrEqual(12);
  });
  it('the pieces of a moment are no line about a child or the class', async () => {
    const s = await run('stop stop', 'mira not answering keep your legs straight', 'aaj humne cartwheel kiya'), inside = new Set(named(s).flatMap(l => l.utterances)); expect(inside.has('u1') && inside.has('u2')).toBe(true);
    for (const l of s.lines.filter(x => x.part !== 'important')) expect(l.utterances.some(u => inside.has(u))).toBe(false);
  });
});
