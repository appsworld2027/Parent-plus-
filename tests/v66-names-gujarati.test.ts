// A child on no list, in a Gujarati line, reaches no other parent (P426, 29 Dec 2026; P415 counted 588 of 588). All names are invented.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { toParent } from '../src/v6/memory/rules';
import { kindOf, sortWords, type DraftLine } from '../src/v6/review/sort';

const kids = (...names: string[]) => names.map(name => ({ id: name.split(' ')[0], name }));
const K = kids('Rehan Shah', 'Mira Sen', 'Tanvi Iyer'), offered = (body: string, own = 'Rehan', list = K) => toParent([{ body, safety: null } as never], list, own).length > 0;
const sort = (words: string, list = K): DraftLine[] => sortWords(words, { children: list, everyone: [], activities: [], skills: [], way: 'said' } as never);

describe('a child on no list is somebody, wherever Gujarati puts the name', () => {
  const NAMES = 'ઝુબિન લયા જયા ઓવી ઈશિર નાયરા ગીત ધ્યાન લય સાગર ખુશી ચાંદની પ્રગતિ'.split(' ');
  const FRAMES = ['N સાથે રમ્યો', 'Nને બોલ આપ્યો', 'N પાસેથી શીખ્યો', 'Nની મદદ કરી', 'N પછી રમ્યો', 'N કરતાં ઝડપી દોડ્યો', 'અને N સાથે રમ્યા', 'Nની ટીમમાં રમ્યો', 'N માટે રોકાયો', 'N જેવું કર્યું', 'Nથી ઝડપી દોડ્યો', 'Nનું કામ જોયું', 'Nવાળું આસન કર્યું', 'રેહાન કરતાં N આજે વહેલો થાકી ગયો', 'સરસ રમ્યો અને N હસી', 'બોલ ફેંક્યો, N દોડી'];
  it.each(FRAMES)('%s', f => expect(NAMES.filter(n => offered(f.replace('N', n)))).toEqual([]));
  it('also when the review made the line', () => { for (const n of NAMES) for (const l of sort(`રેહાન ${n} સાથે રમ્યો.`)) if (l.student) expect(offered(l.text, l.student), l.text).toBe(false); });
  it('also a name in Latin letters, and with a sign nobody sees in it', () => { expect(offered('zubin સાથે રમ્યો')).toBe(false); expect(offered('ઝુ\u200dબિન સાથે રમ્યો')).toBe(false); });
  it('a longer name that begins like this child: Rajni on the page of Raj', () => expect(offered('રાજ રાજની સાથે રમ્યો', 'Raj', kids('Raj Rao'))).toBe(false));
});
describe('a harmless line still goes', () => {
  it.each(['સરસ રમ્યો', 'રેહાને સરસ ગીત ગાયું', 'ધ્યાનથી સાંભળ્યું', 'મિત્રો સાથે રમ્યો', 'ટીમને મદદ કરી', 'બોલ સારી રીતે પકડ્યો', 'રમ્યા પછી સાધનો ગોઠવ્યાં', 'રેહાનની મહેનત દેખાઈ', 'નવા સ્ટેપ્સ ઝડપથી શીખ્યો', 'તાલમાં નાચ્યો'])('%s', l => expect(offered(l)).toBe(true));
});
describe('a child who is in the class, without a needless question', () => {
  const own = (words: string, name: string, more = 'Zubeda') => sort(words, kids(name, more)).some(l => l.student === name), asks = (words: string, name: string, more = 'Zubeda') => sort(words, kids(name, more)).some(l => kindOf(l) === 'ask');
  it.each([['રેહાનની મહેનત દેખાઈ.', 'Rehan'], ['મીરાની ગતિ ઘણી સારી છે.', 'Mira'], ['કબીરના શોટ સારા હતા.', 'Kabir'], ['રાજના પગ સીધા હતા.', 'Raj'], ['તન્વીને ઇનામ મળ્યું.', 'Tanvi'], ['રાજને ખૂબ મજા આવી.', 'Raj'], ['રેહાને સરસ કર્યું.', 'Rehan'], ['રેહાને આજે ખૂબ સરસ ચિત્ર દોર્યું.', 'Rehan'], ['રેહાને આખી પ્રેક્ટિસ કરી.', 'Rehan']])('%s', (w, n) => expect(own(w, n)).toBe(true));
  // Rajni, Bhavna, Rajan and Rehana may be meant: nothing in the sentence decides.
  it.each([['રાજની સરસ રમી.', 'Raj'], ['રાજની બેગ લાવી.', 'Raj'], ['રાજની કેપ્ટન છે.', 'Raj'], ['રાજની બોલ લાવી.', 'Raj'], ['રાજને બોલ આપ્યો.', 'Raj'], ['રાજને કહ્યું મજા આવી.', 'Raj'], ['રાજના સરસ રમી.', 'Raj'], ['રેહાને મદદ કરી.', 'Rehan'], ['રેહાને કોચે ચિત્ર દોર્યું.', 'Rehan'], ['મીરાને ઘરે જમવાનું મળતું નથી.', 'Mira'], ['રાજની મહેનત કરતી હતી.', 'Raj']])('asks: %s', (w, n) => { expect(own(w, n)).toBe(false); expect(asks(w, n)).toBe(true); });
  it.each([['મનીષા ઝડપથી દોડ્યો.'], ['मनीषा तेज़ दौड़ी।'], ['Manisha ran fast.'], ['મનીષાને ઇનામ મળ્યું.']])('Manish Shah is not Manisha: %s', w => { const l = sort(w, kids('Manish Shah', 'Zubeda')); expect(l.some(x => x.student === 'Manish')).toBe(false); expect(l.some(x => kindOf(x) === 'ask')).toBe(true); });
  it('both in the class: the longer name is the child only where the sentence says so', () => expect(sort('રાજની સરસ રમી.', kids('Raj', 'Rajni')).some(l => l.student === 'Raj')).toBe(false));
});
/** Lines written by somebody who had not seen the rules (tests/v66-names-heldout.json). The numbers may only get better. */
describe('lines nobody tuned the rules on', () => {
  const H = JSON.parse(readFileSync('tests/v66-names-heldout.json', 'utf8')) as Record<'unlisted' | 'harmless', Record<string, string[]>> & { names: { gu: string }[] };
  const put = (f: string, n: string) => f.replace(/\{N\}એ/g, /[\u0ABE-\u0ACC]$/.test(n) ? `${n}એ` : `${n}ે`).replace(/\{N\}/g, n);
  it('2,400 lines with a child on no list: none reaches the parent of Rehan', () => expect(H.unlisted.gu.flatMap(f => H.names.map(n => put(f, n.gu))).filter(l => offered(l))).toEqual([]), 60_000);
  it('150 harmless lines: the price is known', () => expect(H.harmless.gu.filter(l => !offered(l)).length).toBeLessThanOrEqual(59));
});
