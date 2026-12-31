// Words that are also names, and phone numbers: in doubt they stay on the phone and nobody gets the praise (docs/product/class-listener/CONTRACT.md, decision 7).
import { describe, expect, it, vi } from 'vitest';
// The AI step stays in the code but is off (decision 19a); here it is tested as on.
vi.mock('../../../listener/summary/switch', () => ({ AI_OFF: null, DRAFTS_OFF: null }));
import { summarise } from '../../../listener/summary';
import { hiding, mayLeave } from '../../../listener/summary/guard';
import { gateWith, heard, info, noGate } from './support';

const TOO = 'diya sundar himmat aaya aya mini das raha rahi tez kamaal bahadur samay suni rakhi naya abhi kiya lana jana dhyan star will happy deep pyar har shant kahani दिया तेज सुंदर हिम्मत आया कमाल समय रही रहा अभी किया'.split(' ');
const g = hiding(info()), leaves = (t: string) => mayLeave(t, g.names, g.known)?.sent ?? null;
describe('a word that is also a name', () => {
  it.each(TOO)('%s: stays wherever a person stands', n => { expect([`very good ${n} mira bend your knees`, `very good ${n}`, `${n} bend your knees`, `good job ${n} straight legs`, `mira and ${n} very good balance`, `well done ${n} keep going`, `thank you ${n}`, `${n} very good jump`, `come here ${n}`].filter(t => leaves(t) !== null)).toEqual([]); });
  it.each(TOO)('%s: its praise lands on no other child', async n => { const s = await summarise(info(), heard(`very good ${n} mira bend your knees`), 'rules', noGate.gate); expect(s.lines.filter(l => l.part === 'child' && /good/.test(l.quote))).toEqual([]); });
  it.each(['mira ne accha kar diya', 'bahut sundar balance mira', 'mira bahut himmat ki', 'maza aaya', 'das baar karo', 'mira accha kar rahi hai', 'mira aur accha kiya', 'we will play mini games', 'take a deep breath mira', 'मीरा बहुत तेज', 'मीरा अच्छा कर रही है', 'i am very happy with mira'])('beside safe neighbours it is the word: %s', t => { expect(leaves(t)).not.toBeNull(); });
  it('never in the plan, the skills or the name of the class', async () => {
    const w = gateWith({ ok: false, code: 'FULL' }); await summarise(info({ name: 'Himmat', plan: 'help diya with roll, sundar needs time, mini game with das, kar diya roll, balance beam', skills: ['Diya roll', 'Tez kick', 'दिया रोल', 'cartwheel'] }), heard('very good mira straight legs'), 'groq-feedback', w.gate);
    expect(w.seen[0]).toMatchObject({ subject: '', plan: 'balance beam', skills: ['cartwheel'] });
  });
});
describe('a phone number', () => {
  it.each(['call mira on 98 76 54 32 10', 'nine eight seven six five four three two one zero', 'mira 987 654 321', 'nau aath saat chhe paanch char', 'number is double nine eight seven six', '९८ ७६ ५४ mira good'])('stays: %s', t => { expect(leaves(t)).toBeNull(); });
  it.each(['mira ten jumps very good', 'five six seven eight', 'mira 20 jumps very good'])('is none: %s', t => { expect(leaves(t)).not.toBeNull(); });
});
