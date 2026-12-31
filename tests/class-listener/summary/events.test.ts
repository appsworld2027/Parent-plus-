// One event, not one sentence; most serious first, and nothing silent (CONTRACT.md, decision 23b and 23c). Invented children and classes.
import { describe, expect, it } from 'vitest';
import { summarise } from '../../../listener/summary';
import type { Summary } from '../../../listener/core/types';
import { heard, info, KIDS, noGate, unsourced } from './support';

type Say = Parameters<typeof heard>[number];
const run = async (say: Say[], more: Parameters<typeof info>[0] = {}) => { const words = heard(...say), s = await summarise(info(more), words, 'rules', noGate.gate); expect(unsourced(words, s.lines)).toEqual([]); return s; };
const alarms = (s: Summary) => s.lines.filter(l => l.part === 'important' && l.important !== 'first-success'), named = (s: Summary) => alarms(s).filter(l => l.important !== 'look'), more = (s: Summary) => s.dropped.filter(d => d.why === 'more to look at');

describe('neighbouring stretches are one event', () => {
  it('a call, the danger and the order are one moment with all its quotes', async () => {
    const s = await run(['stop stop', 'the mirror has a crack in it', 'everybody back to the other wall']);
    expect(named(s)).toHaveLength(1); const [l] = named(s);
    expect(l).toMatchObject({ important: 'safety', child: null, utterances: ['u1', 'u2', 'u3'] }); expect(l.text).toBe('stop stop … the mirror has a crack in it … everybody back to the other wall'); expect(l.quote).toBe('the mirror has a crack in it');
  });
  it.each([
    ['a knee and ice', ['kya hua', 'ghutna dikhao mujhe', 'barf lao koi jaldi'], 'injury'],
    ['the same in Indian letters', ['क्या हुआ', 'घुटना दिखाओ मुझे', 'बर्फ लाओ कोई जल्दी'], 'injury'],
    ['a stranger at the gate', ['who is that man at the gate', 'do you know him', 'nobody goes out till i say'], 'safety'],
    ['somebody is looked for', ['where is zoya', 'she was right here', 'check the washroom'], 'safety'],
    ['a quarrel', ['what is going on here', 'say sorry to him', 'both of you sit down'], 'upset'],
    ['a child in a corner', ['kone mein kyun baithe ho', 'kuch bolo', 'mere paas aao'], 'upset'],
    ['a dog on the ground', ['ruko sab', 'kutta andar aa gaya hai', 'koi uske paas nahi jayega'], 'safety'],
    ['the heat', ['sit in the shade', 'your face is very red', 'take small sips'], 'injury'],
  ])('%s', async (_n, say, important) => { const s = await run(say as string[]); expect(named(s).map(l => l.important)).toEqual([important]); expect(named(s)[0].utterances).toHaveLength(3); });
  it('one plain stretch between is no end, two are, and so are twelve seconds', async () => {
    expect(named(await run(['stop stop', 'aaj somvar hai', 'the mirror has a crack in it']))[0].utterances).toEqual(['u1', 'u3']);
    expect(named(await run(['the glass is broken', 'aaj somvar hai', 'kal mangalvar tha', 'kabir is bleeding']))).toHaveLength(2);
    expect(named(await run(['the glass is broken', { say: 'kabir is bleeding', soon: 13 }]))).toHaveLength(2);
  });
  it('two names with a harm each stay two events', async () => { const s = await run(['kabir is bleeding', 'mira is crying']); expect(named(s).map(l => l.child)).toEqual(['Kabir', 'Mira']); });
  it('a child is named only when nobody else is in the whole event', async () => {
    expect(named(await run(['kabir is bleeding', 'bring the plaster']))[0].child).toBe('Kabir');
    expect(named(await run(['kabir is bleeding', 'zoya bring the plaster']))[0].child).toBeNull();
    // Called beside the danger is not hurt by it.
    expect(named(await run(['mira get the ice', 'show me your elbow', 'are you okay']))[0].child).toBeNull();
  });
});

describe('never alone', () => {
  it.each([['a blow of the sport', ['zor se maaro', 'phir se maaro', 'ab punch maaro das baar']], ['a turn of the dance', ['ek chakkar phir taali', 'chakkar ke baad ruko']], ['an arm that comes down', ['mira tumhari kohni gir rahi hai']], ['a halt of a game', ['stop', 'go', 'stop']], ['before and now', ['pehle tum bahut girte the ab ekdum steady']]])('%s', async (_n, say) => { expect(named(await run(say as string[], { skills: ['chakkar', 'punch'] }))).toEqual([]); });
  it('a song that was announced, but not blood in it', async () => {
    expect(named(await run(['ab gaana gaate hain', 'teri bansi ne ghayal kar diya', 'gagri toot gayi radha roti hai']))).toEqual([]);
    expect(named(await run(['ab gaana gaate hain', 'kabir ke naak se khoon aa raha hai']))).toHaveLength(1);
  });
  it('a story of long ago', async () => { expect(named(await run(['ek baar ek ladka tha woh beam se gira']))).toEqual([]); });
  it('dizzy is still dizzy, and a blow at somebody still a blow', async () => {
    expect(named(await run(['mujhe chakkar aa raha hai'], { skills: ['chakkar'] }))).toHaveLength(1);
    expect(named(await run(['kabir ne mira ko maara']))).toHaveLength(1); expect(named(await run(['usko mat maaro']))).toHaveLength(1);
  });
});

describe('ranked and limited', () => {
  const far = (t: string): Say => ({ say: t, soon: 20 }), limb = ['arms', 'legs', 'hands', 'feet', 'knees', 'elbows', 'fingers', 'shoulders'];
  const looks = limb.flatMap(l => ['stiff', 'cold', 'heavy', 'tight', 'weak'].map(w => far(`his ${l} are ${w}`)));
  it('about thirty an hour, the rest counted with its moment', async () => {
    const s = await run(looks), minutes = looks.length * 21 / 60, limit = Math.max(10, Math.ceil(minutes / 2)); expect(alarms(s).length).toBeLessThanOrEqual(limit); expect(alarms(s).length + more(s).length).toBe(looks.length);
    for (const d of more(s)) expect(d.to).toBeGreaterThan(d.from!);
  });
  it('a serious moment comes before a look, wherever it stands', async () => { const s = await run([...looks, far('kabir is bleeding')]); expect(alarms(s).some(l => l.child === 'Kabir')).toBe(true); });
  it.each([['breath', 'mira ki saans phool rahi hai'], ['no breath', 'rehan cant breathe'], ['a child missing', 'i cannot find anaya anywhere'], ['a child missing, in Hindi', 'ek bachcha kam hai anaya gayab hai'], ['a child leaving', 'zoya left with that uncle'], ['a struck head', 'kabir hit his head on the beam'], ['a struck head, in Hindi', 'kabir ka sar deewar se takraya'], ['a broken object', 'the bench is broken'], ['a broken object, in Hindi', 'kursi toot gayi hai'], ['broken glass', 'yahan kaanch toota hai']])('never behind the limit: %s', async (_n, say) => {
    const s = await run([...Array.from({ length: 22 }, (_, i) => far(`${KIDS[i % 5].toLowerCase()} is bleeding from the ${['nose', 'knee', 'elbow'][i % 3]}`)), ...looks, far(say)]); expect(named(s).map(l => l.text)).toContain(say); expect(named(s)).toHaveLength(23);
  });
  it('serious moments are all shown, however many', async () => { const s = await run(Array.from({ length: 24 }, (_, i) => far(`${['kabir', 'mira', 'zoya'][i % 3]} is bleeding from the ${['nose', 'knee', 'elbow', 'chin', 'lip', 'toe', 'ear', 'thumb'][i % 8]}`))); expect(named(s)).toHaveLength(24); expect(more(s)).toEqual([]); });
  it('no stretch is lost', async () => { const say = [...looks, far('zor se maaro'), far('ek baar ek ladka tha woh beam se gira')], s = await run(say), all = [...s.lines.map(l => l.text), ...s.dropped.map(d => d.text)].join(' | '); for (const x of say) expect(all).toContain((x as { say: string }).say); });
});
